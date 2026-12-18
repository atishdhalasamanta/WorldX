import "server-only";

import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getProfileIdForClerkUser } from "@/lib/auth/device-session";
import {
  createConnectStreamToken,
  isValidSongIdFormat,
  validateAndAuthorizeSongForUser,
} from "@/lib/playback/server-auth";
import type {
  ConnectDeviceDTO,
  ConnectDeviceStatus,
  ConnectDeviceType,
  ConnectPlaybackSessionDTO,
  ConnectReceiverKind,
  ConnectSessionStatus,
  ConnectSongDTO,
} from "@/lib/connect/types";
import type { RepeatMode } from "@/lib/playerStore";

const PAIRING_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excludes ambiguous 0/O, 1/I/L
const PAIRING_CODE_LENGTH = 8;
export const PAIRING_TTL_SECONDS = 5 * 60; // 5 minutes single-use expiry

export interface ConnectDeviceRow {
  id: string;
  profile_id: string;
  clerk_user_id: string;
  device_name: string;
  device_type: ConnectDeviceType;
  receiver_kind: ConnectReceiverKind;
  client_device_id: string | null;
  platform: string | null;
  browser: string | null;
  capabilities: Record<string, unknown> | null;
  status: ConnectDeviceStatus;
  receiver_secret_hash: string | null;
  last_active_at: string;
  created_at: string;
  updated_at: string;
}

export interface ConnectPlaybackSessionRow {
  id: string;
  profile_id: string;
  clerk_user_id: string;
  active_device_id: string | null;
  controller_device_id: string | null;
  status: ConnectSessionStatus;
  current_song_id: string | null;
  queue_song_ids: unknown;
  playback_position: number | string;
  is_playing: boolean;
  volume: number;
  is_muted: boolean;
  is_shuffle: boolean;
  repeat_mode: RepeatMode;
  playback_mode: "audio" | "video";
  state_version: number;
  last_command: Record<string, unknown> | null;
  last_activity_at: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export function hashSecret(secret: string): string {
  return crypto.createHash("sha256").update(secret).digest("hex");
}

export function timingSafeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

export function generatePairingCode(): { raw: string; formatted: string } {
  const bytes = crypto.randomBytes(PAIRING_CODE_LENGTH);
  let raw = "";
  for (let i = 0; i < PAIRING_CODE_LENGTH; i++) {
    raw += PAIRING_CODE_ALPHABET[bytes[i] % PAIRING_CODE_ALPHABET.length];
  }
  return {
    raw,
    formatted: `${raw.slice(0, 4)}-${raw.slice(4)}`,
  };
}

export function normalizePairingCode(input: unknown): string {
  if (typeof input !== "string") return "";
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
}

export function generateEphemeralSecret(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export async function runConnectCleanup(): Promise<void> {
  try {
    await supabaseAdmin.rpc("cleanup_expired_connect_sessions");
  } catch {
    // Non-fatal cleanup
  }
}

export async function ensureConnectProfileId(clerkUserId: string): Promise<string | null> {
  return getProfileIdForClerkUser(clerkUserId);
}

export function mapDeviceRowToDTO(
  row: ConnectDeviceRow,
  activeSession?: ConnectPlaybackSessionRow | null,
  activeSongSummary?: { id: string; title: string; artist: string; image?: string | null } | null,
  currentClientDeviceId?: string | null
): ConnectDeviceDTO {
  const available = row.status === "available" || row.status === "connected" || row.status === "connecting";
  const isThisActive = Boolean(activeSession && activeSession.active_device_id === row.id);

  return {
    id: row.id,
    deviceName: row.device_name,
    deviceType: row.device_type,
    receiverKind: row.receiver_kind,
    clientDeviceId: row.client_device_id,
    platform: row.platform,
    browser: row.browser,
    status: row.status,
    available,
    isCurrentBrowser: Boolean(currentClientDeviceId && row.client_device_id === currentClientDeviceId),
    currentlyPlaying:
      isThisActive && activeSongSummary
        ? {
            songId: activeSongSummary.id,
            title: activeSongSummary.title,
            artist: activeSongSummary.artist,
            image: activeSongSummary.image ?? null,
            isPlaying: Boolean(activeSession?.is_playing),
          }
        : null,
    lastActiveAt: row.last_active_at,
    capabilities: row.capabilities ?? {},
  };
}

export async function verifyTvReceiverAuth(
  deviceId: string | null | undefined,
  receiverSecret: string | null | undefined
): Promise<ConnectDeviceRow | null> {
  if (!deviceId || !receiverSecret) return null;
  const cleanId = deviceId.trim();
  const cleanSecret = receiverSecret.trim();
  if (!cleanId || !cleanSecret) return null;

  const { data: device, error } = await supabaseAdmin
    .from("connect_devices")
    .select("*")
    .eq("id", cleanId)
    .maybeSingle();

  if (error || !device) return null;
  const row = device as ConnectDeviceRow;

  if (!row.receiver_secret_hash) return null;
  if (["revoked", "disconnected"].includes(row.status)) return null;

  const incomingHash = hashSecret(cleanSecret);
  if (!timingSafeHexEqual(incomingHash, row.receiver_secret_hash)) {
    return null;
  }

  return row;
}

export async function buildConnectSongDTO(
  songId: string,
  clerkUserId: string,
  connectSessionId: string,
  includeStreamToken: boolean
): Promise<ConnectSongDTO | null> {
  if (!isValidSongIdFormat(songId)) return null;

  const validated = await validateAndAuthorizeSongForUser(songId, clerkUserId);
  if (!validated) return null;

  const song = validated.playerSong;
  let streamUrl: string | null = null;
  let streamExpiresAt: number | null = null;

  if (includeStreamToken && validated.rawAudioUrl) {
    const { token, expiresAt } = createConnectStreamToken(
      clerkUserId,
      song.id,
      connectSessionId
    );
    streamUrl = `/api/playback/stream/${encodeURIComponent(song.id)}?ct=${encodeURIComponent(token)}`;
    streamExpiresAt = expiresAt;
  }

  return {
    id: song.id,
    title: song.title,
    artist: song.artist,
    album: song.album ?? null,
    image: song.image,
    duration: song.duration ?? null,
    lyrics: song.lyrics ?? null,
    lyricsType: song.lyricsType ?? null,
    hasLyrics: Boolean(song.hasLyrics || song.lyrics),
    romanizedLyrics: song.romanizedLyrics ?? null,
    videoUrl: validated.rawVideoUrl ? song.videoUrl ?? null : null,
    hasVideo: Boolean(song.hasVideo),
    streamUrl,
    streamExpiresAt,
  };
}

export function sanitizeQueueSongIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === "string" && isValidSongIdFormat(item)) {
      const clean = item.trim();
      if (!seen.has(clean)) {
        seen.add(clean);
        out.push(clean);
        if (out.length >= 100) break;
      }
    }
  }
  return out;
}

export async function hydrateConnectPlaybackSession(
  row: ConnectPlaybackSessionRow,
  includeStreamTokens: boolean
): Promise<ConnectPlaybackSessionDTO> {
  const queueIds = sanitizeQueueSongIds(row.queue_song_ids);
  const allSongIds = Array.from(
    new Set([
      ...(row.current_song_id ? [row.current_song_id] : []),
      ...queueIds.slice(0, 30),
    ])
  );

  const hydratedSongs = await Promise.all(
    allSongIds.map((songId) =>
      buildConnectSongDTO(
        songId,
        row.clerk_user_id,
        row.id,
        includeStreamTokens && (songId === row.current_song_id || queueIds.slice(0, 5).includes(songId))
      )
    )
  );

  const songMap = new Map<string, ConnectSongDTO>();
  for (const song of hydratedSongs) {
    if (song) songMap.set(song.id, song);
  }

  const currentSong = row.current_song_id ? songMap.get(row.current_song_id) ?? null : null;
  const queueSongs = queueIds
    .map((id) => songMap.get(id))
    .filter((s): s is ConnectSongDTO => Boolean(s));

  let activeDevice: ConnectDeviceDTO | null = null;
  if (row.active_device_id) {
    const { data: dev } = await supabaseAdmin
      .from("connect_devices")
      .select("*")
      .eq("id", row.active_device_id)
      .maybeSingle();
    if (dev) {
      activeDevice = mapDeviceRowToDTO(
        dev as ConnectDeviceRow,
        row,
        currentSong
          ? {
              id: currentSong.id,
              title: currentSong.title,
              artist: currentSong.artist,
              image: currentSong.image,
            }
          : null
      );
    }
  }

  let pairedAccount: { displayName: string; avatarUrl?: string | null } | null = null;
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("full_name, username, avatar_url, image_url")
    .eq("id", row.profile_id)
    .maybeSingle();
  if (profile) {
    pairedAccount = {
      displayName:
        (profile.full_name as string | null) ||
        (profile.username as string | null) ||
        "TuneX Listener",
      avatarUrl: (profile.avatar_url as string | null) || (profile.image_url as string | null) || null,
    };
  }

  return {
    id: row.id,
    status: row.status,
    activeDeviceId: row.active_device_id,
    activeDevice,
    controllerDeviceId: row.controller_device_id,
    currentSongId: row.current_song_id,
    currentSong,
    queueSongIds: queueIds,
    queueSongs,
    playbackPosition: Number(row.playback_position) || 0,
    isPlaying: Boolean(row.is_playing),
    volume: typeof row.volume === "number" ? row.volume : 100,
    isMuted: Boolean(row.is_muted),
    isShuffle: Boolean(row.is_shuffle),
    repeatMode: row.repeat_mode || "off",
    playbackMode: row.playback_mode || "audio",
    stateVersion: Number(row.state_version) || 1,
    lastActivityAt: row.last_activity_at,
    expiresAt: row.expires_at,
    pairedAccount,
  };
}
