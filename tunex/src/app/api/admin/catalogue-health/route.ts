import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { adminUnauthorized, validateAdminSession } from "@/lib/server/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RawSongHealthRow {
  id: string;
  title: string | null;
  artist: string | null;
  album: string | null;
  genre: string | null;
  mood: string | null;
  language: string | null;
  duration: number | null;
  audio_url: string | null;
  cover_url: string | null;
  video_url: string | null;
  has_video: boolean | null;
  lyrics: string | null;
  lyrics_type: string | null;
  published: boolean | null;
  metadata?: Record<string, unknown> | null;
}

interface RawArtistHealthRow {
  id: string;
  name: string | null;
  photo_url: string | null;
  country: string | null;
  genres: string[] | null;
  is_verified: boolean | null;
}

function isValidMediaUrl(url: string | null | undefined): boolean {
  if (!url || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function normKey(val: string | null | undefined): string {
  return (val ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export async function GET(request: NextRequest) {
  const admin = await validateAdminSession(request);
  if (!admin) {
    return adminUnauthorized();
  }

  try {
    const [songsRes, artistsRes] = await Promise.all([
      supabaseAdmin
        .from("songs")
        .select(
          "id,title,artist,album,genre,mood,language,duration,audio_url,cover_url,video_url,has_video,lyrics,lyrics_type,published,metadata"
        )
        .is("deleted_at", null)
        .limit(2000),
      supabaseAdmin
        .from("artists")
        .select("id,name,photo_url,country,genres,is_verified")
        .is("deleted_at", null)
        .limit(2000),
    ]);

    if (songsRes.error) {
      return NextResponse.json(
        { success: false, error: songsRes.error.message },
        { status: 500 }
      );
    }

    const songs = (songsRes.data ?? []) as RawSongHealthRow[];
    const artists = (artistsRes.data ?? []) as RawArtistHealthRow[];

    const metrics = {
      totalSongs: songs.length,
      publishedSongs: 0,
      unpublishedSongs: 0,
      validAudioCount: 0,
      brokenAudioCount: 0,
      videoEnabledCount: 0,
      videoClaimedWithoutUrlCount: 0,
      lrcLyricsCount: 0,
      plainLyricsCount: 0,
      missingLyricsCount: 0,
      missingCoverCount: 0,
      missingGenreCount: 0,
      missingMoodCount: 0,
      missingLanguageCount: 0,
      missingDurationCount: 0,
      downloadRestrictedCount: 0,
      totalArtists: artists.length,
      verifiedArtistsCount: 0,
      artistsMissingPhotoCount: 0,
      duplicateSongGroupsCount: 0,
      duplicateArtistGroupsCount: 0,
    };

    const issues: Array<{
      id: string;
      title: string;
      artist: string;
      published: boolean;
      problems: string[];
      severity: "critical" | "warning" | "info";
    }> = [];

    const songDupBuckets = new Map<string, Array<{ id: string; title: string; artist: string }>>();

    for (const s of songs) {
      if (s.published) metrics.publishedSongs++;
      else metrics.unpublishedSongs++;

      const problems: string[] = [];
      let severity: "critical" | "warning" | "info" = "info";

      if (isValidMediaUrl(s.audio_url)) {
        metrics.validAudioCount++;
      } else {
        metrics.brokenAudioCount++;
        problems.push("Missing or invalid audio URL");
        severity = "critical";
      }

      if (s.has_video && isValidMediaUrl(s.video_url)) {
        metrics.videoEnabledCount++;
      } else if (s.has_video && !isValidMediaUrl(s.video_url)) {
        metrics.videoClaimedWithoutUrlCount++;
        problems.push("has_video=true but missing valid video URL");
        if (severity !== "critical") severity = "warning";
      }

      const rawLyrics = (s.lyrics ?? "").trim();
      const hasTimedTags = /\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/.test(rawLyrics);
      if (!rawLyrics) {
        metrics.missingLyricsCount++;
        problems.push("No lyrics");
      } else if (s.lyrics_type === "lrc" || hasTimedTags) {
        metrics.lrcLyricsCount++;
      } else {
        metrics.plainLyricsCount++;
      }

      if (!isValidMediaUrl(s.cover_url)) {
        metrics.missingCoverCount++;
        problems.push("Missing cover image");
        if (severity !== "critical") severity = "warning";
      }
      if (!s.genre?.trim()) {
        metrics.missingGenreCount++;
        problems.push("Missing genre");
      }
      if (!s.mood?.trim()) {
        metrics.missingMoodCount++;
        problems.push("Missing mood");
      }
      if (!s.language?.trim()) {
        metrics.missingLanguageCount++;
        problems.push("Missing language");
      }
      if (!s.duration || s.duration <= 0) {
        metrics.missingDurationCount++;
        problems.push("Missing duration");
      }

      const meta = s.metadata ?? {};
      if (meta && meta.download_disabled === true) {
        metrics.downloadRestrictedCount++;
      }

      const dupKey = `${normKey(s.title)}::${normKey(s.artist)}`;
      if (dupKey !== "::") {
        const list = songDupBuckets.get(dupKey) ?? [];
        list.push({
          id: s.id,
          title: s.title || "Untitled",
          artist: s.artist || "Unknown",
        });
        songDupBuckets.set(dupKey, list);
      }

      if (problems.length > 0) {
        issues.push({
          id: s.id,
          title: s.title || "Untitled",
          artist: s.artist || "Unknown",
          published: Boolean(s.published),
          problems,
          severity,
        });
      }
    }

    const duplicateSongs = Array.from(songDupBuckets.values())
      .filter((group) => group.length > 1)
      .slice(0, 30);
    metrics.duplicateSongGroupsCount = duplicateSongs.length;

    const artistDupBuckets = new Map<string, Array<{ id: string; name: string }>>();
    for (const a of artists) {
      if (a.is_verified) metrics.verifiedArtistsCount++;
      if (!isValidMediaUrl(a.photo_url)) metrics.artistsMissingPhotoCount++;

      const key = normKey(a.name);
      if (key) {
        const list = artistDupBuckets.get(key) ?? [];
        list.push({ id: a.id, name: a.name || "Unknown" });
        artistDupBuckets.set(key, list);
      }
    }

    const duplicateArtists = Array.from(artistDupBuckets.values())
      .filter((group) => group.length > 1)
      .slice(0, 30);
    metrics.duplicateArtistGroupsCount = duplicateArtists.length;

    const severityRank = { critical: 0, warning: 1, info: 2 };
    issues.sort((a, b) => {
      const rankDiff = severityRank[a.severity] - severityRank[b.severity];
      if (rankDiff !== 0) return rankDiff;
      return b.problems.length - a.problems.length;
    });

    const healthScore =
      metrics.totalSongs === 0
        ? 100
        : Math.max(
            0,
            Math.round(
              100 -
                (metrics.brokenAudioCount / metrics.totalSongs) * 40 -
                (metrics.missingCoverCount / metrics.totalSongs) * 15 -
                (metrics.missingGenreCount / metrics.totalSongs) * 10 -
                (metrics.missingMoodCount / metrics.totalSongs) * 10 -
                (metrics.missingLyricsCount / metrics.totalSongs) * 10 -
                (metrics.videoClaimedWithoutUrlCount / metrics.totalSongs) * 15
            )
          );

    return NextResponse.json({
      success: true,
      healthScore,
      metrics,
      issues: issues.slice(0, 100),
      duplicateSongs,
      duplicateArtists,
      scannedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[api/admin/catalogue-health] Error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to compute catalogue health" },
      { status: 500 }
    );
  }
}
