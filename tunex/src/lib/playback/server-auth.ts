import "server-only";

import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { mapDbSongToPlayer, type DbSong } from "@/lib/player/mapSongToPlayer";
import type { Song as PlayerSong, SongVideoSource } from "@/lib/playerStore";
import { resolveVideoDeliveryUrl } from "@/lib/video/resolver";
import {
  createConnectStreamToken,
  createPlaybackToken,
  isValidSongIdFormat,
  redactSongMediaForGuest,
  verifyConnectStreamToken,
  verifyPlaybackToken,
} from "@/lib/playback/token";

export {
  createConnectStreamToken,
  createPlaybackToken,
  isValidSongIdFormat,
  redactSongMediaForGuest,
  verifyConnectStreamToken,
  verifyPlaybackToken,
};

const LOCAL_SONG_REGEX = /^local-([1-9]|10)$/;

/**
 * Verifies the active Clerk user session on the server.
 * Never trusts client-supplied user IDs or unsigned tokens.
 */
export async function getAuthenticatedPlaybackUserId(): Promise<string | null> {
  try {
    const { userId } = await auth();
    return userId || null;
  } catch (err) {
    console.error("[playback/server-auth] Failed to resolve Clerk auth:", err);
    return null;
  }
}

export interface ValidatedSongRecord {
  playerSong: PlayerSong;
  rawAudioUrl: string;
  rawVideoUrl: string | null;
  videoSources: SongVideoSource[];
}

export async function verifyActiveConnectStreamAuthorization(
  token: string,
  songId: string
): Promise<{ authorized: true; userId: string } | { authorized: false }> {
  const claims = verifyConnectStreamToken(token, songId);
  if (!claims.valid) return { authorized: false };

  try {
    const { data: sessionRow, error } = await supabaseAdmin
      .from("connect_playback_sessions")
      .select("id, clerk_user_id, status, expires_at, active_device_id")
      .eq("id", claims.connectSessionId)
      .maybeSingle();

    if (error || !sessionRow) return { authorized: false };
    if (sessionRow.clerk_user_id !== claims.userId) return { authorized: false };
    if (!["active", "paused", "transferred"].includes(String(sessionRow.status))) {
      return { authorized: false };
    }
    if (!sessionRow.expires_at || new Date(sessionRow.expires_at).getTime() <= Date.now()) {
      return { authorized: false };
    }

    if (sessionRow.active_device_id) {
      const { data: deviceRow } = await supabaseAdmin
        .from("connect_devices")
        .select("status")
        .eq("id", sessionRow.active_device_id)
        .maybeSingle();

      if (!deviceRow || ["disconnected", "revoked", "offline"].includes(String(deviceRow.status))) {
        return { authorized: false };
      }
    }

    return { authorized: true, userId: claims.userId };
  } catch (err) {
    console.error("[playback/server-auth] Connect token DB check failed:", err);
    return { authorized: false };
  }
}

function buildProtectedStreamUrl(songId: string, userId: string): string {
  const { token } = createPlaybackToken(userId, songId);
  return `/api/playback/stream/${encodeURIComponent(songId)}?pt=${encodeURIComponent(token)}`;
}

/**
 * Validates that a requested song ID exists, is published, is not soft-deleted,
 * and has playable media. Returns the mapped PlayerSong with protected stream URLs.
 */
export async function validateAndAuthorizeSongForUser(
  songId: string,
  userId: string
): Promise<ValidatedSongRecord | null> {
  if (!isValidSongIdFormat(songId) || !userId) return null;

  const normalizedId = songId.trim();

  // Support local demo tracks if used in Allsongs
  const localMatch = LOCAL_SONG_REGEX.exec(normalizedId);
  if (localMatch) {
    const idx = localMatch[1];
    const rawAudioUrl = `/music/Music${idx}.wav`;
    const protectedUrl = buildProtectedStreamUrl(normalizedId, userId);
    return {
      rawAudioUrl,
      rawVideoUrl: null,
      videoSources: [],
      playerSong: {
        id: normalizedId,
        title: `Demo Song ${idx}`,
        artist: "TuneX Local",
        image: `/covers/Cover${idx}.png`,
        audio: protectedUrl,
        audio_url: protectedUrl,
        hasVideo: false,
        hasLyrics: false,
        isVerified: false,
        plays: 0,
      },
    };
  }

  const { data: songRow, error } = await supabaseAdmin
    .from("songs")
    .select("*")
    .eq("id", normalizedId)
    .eq("published", true)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !songRow) {
    return null;
  }

  const rawAudioUrl = typeof songRow.audio_url === "string" ? songRow.audio_url.trim() : "";
  const rawVideoUrl =
    (typeof songRow.video_url === "string" && songRow.video_url.trim()) ||
    resolveVideoDeliveryUrl(songRow.video_public_id as string | null | undefined, { isPublicId: true }) ||
    resolveVideoDeliveryUrl(songRow.video_storage_path as string | null | undefined) ||
    (typeof songRow.youtube_video_id === "string" && songRow.youtube_video_id.trim()
      ? `https://www.youtube.com/watch?v=${songRow.youtube_video_id.trim()}`
      : null);

  if (!rawAudioUrl && !rawVideoUrl) {
    return null;
  }

  let videoSources: SongVideoSource[] = [];
  try {
    const { data: sourceRows } = await supabaseAdmin
      .from("song_video_sources")
      .select("*")
      .eq("song_id", normalizedId);
    if (Array.isArray(sourceRows)) {
      videoSources = (sourceRows as SongVideoSource[]).map((src) => ({
        ...src,
        video_url:
          resolveVideoDeliveryUrl(src.video_url) ||
          resolveVideoDeliveryUrl(src.cloudinary_public_id, { isPublicId: true }) ||
          src.video_url,
      }));
    }
  } catch {
    videoSources = [];
  }

  // Enrich artist associations
  const { data: assocRows } = await supabaseAdmin
    .from("song_artists")
    .select(
      `
      position,
      artists (
        id,
        name,
        slug,
        photo_url
      )
    `
    )
    .eq("song_id", normalizedId)
    .order("position", { ascending: true });

  const artists: Array<{ id: string; name: string; slug: string; photo_url?: string }> = [];
  if (assocRows) {
    for (const row of assocRows) {
      const rawArtist = Array.isArray(row.artists) ? row.artists[0] : row.artists;
      if (rawArtist && rawArtist.id && rawArtist.name) {
        if (!artists.some((a) => a.id === rawArtist.id)) {
          artists.push({
            id: rawArtist.id,
            name: rawArtist.name,
            slug: rawArtist.slug || rawArtist.id,
            photo_url: rawArtist.photo_url || undefined,
          });
        }
      }
    }
  }

  const formattedArtist =
    artists.length > 0
      ? artists.map((a) => a.name).join(", ")
      : (songRow.artist as string) || "Unknown Artist";

  const mapped = mapDbSongToPlayer({
    ...(songRow as DbSong),
    video_url: rawVideoUrl || (songRow.video_url as string | null | undefined),
    artist: formattedArtist,
    artists,
    artist_ids: artists.map((a) => a.id),
  });

  const protectedAudioUrl = rawAudioUrl ? buildProtectedStreamUrl(normalizedId, userId) : "";

  return {
    rawAudioUrl,
    rawVideoUrl,
    videoSources,
    playerSong: {
      ...mapped,
      audio: protectedAudioUrl,
      audio_url: protectedAudioUrl || undefined,
      hasVideo: Boolean(mapped.hasVideo || videoSources.length > 0),
    },
  };
}
