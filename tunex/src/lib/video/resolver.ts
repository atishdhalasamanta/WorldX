import type { Song, SongVideoSource } from "@/lib/playerStore";
import { buildCloudinaryDeliveryUrl, isCloudinaryUrl } from "@/lib/cloudinary-utils";
import { getYouTubeId, getYouTubeEmbedUrl, isYouTubeUrl } from "@/lib/video/youtube";

export interface ResolvedSongVideo {
  hasVideo: boolean;
  videoUrl: string;
  isYouTube: boolean;
  youtubeId: string | null;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  sources: SongVideoSource[];
  activeQuality: string;
}

function sanitizeVideoCandidate(val: unknown): string | null {
  if (!val || typeof val !== "string") return null;
  const trimmed = val.trim();
  if (
    !trimmed ||
    trimmed.toLowerCase() === "null" ||
    trimmed.toLowerCase() === "undefined" ||
    trimmed.toLowerCase() === "none" ||
    trimmed.toLowerCase() === "n/a"
  ) {
    return null;
  }
  return trimmed;
}

/**
 * Resolves a raw video URL, storage path, or Cloudinary public_id into a playable URL.
 */
export function resolveVideoDeliveryUrl(
  rawUrlOrPublicId: string | null | undefined,
  options?: { isPublicId?: boolean; quality?: string | number }
): string | null {
  const candidate = sanitizeVideoCandidate(rawUrlOrPublicId);
  if (!candidate) return null;

  if (isYouTubeUrl(candidate)) {
    return candidate;
  }

  if (/^https?:\/\//i.test(candidate) || candidate.startsWith("/")) {
    return candidate;
  }

  if (options?.isPublicId || candidate.startsWith("tunex/")) {
    const built = buildCloudinaryDeliveryUrl(candidate, {
      resourceType: "video",
      quality: options?.quality ?? "auto",
      format: /\.[a-z0-9]{2,5}$/i.test(candidate) ? undefined : "auto",
    });
    return /^https?:\/\//i.test(built) ? built : null;
  }

  const supabaseBase = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (supabaseBase) {
    const normalizedBase = supabaseBase.replace(/\/+$/, "");
    const cleanPath = candidate.replace(/^\/+/, "");
    return `${normalizedBase}/storage/v1/object/public/songs/${cleanPath}`;
  }

  return null;
}

/**
 * Resolves the authoritative video playback metadata for a song, reusing
 * Supabase video URLs, song_video_sources, Cloudinary video_public_id, and YouTube IDs.
 */
export function resolveSongVideoInfo(
  song: Partial<Song> & Record<string, unknown> | null | undefined,
  videoSources: SongVideoSource[] = [],
  selectedQuality = "auto"
): ResolvedSongVideo {
  if (!song) {
    return {
      hasVideo: false,
      videoUrl: "",
      isYouTube: false,
      youtubeId: null,
      embedUrl: null,
      thumbnailUrl: null,
      sources: [],
      activeQuality: selectedQuality,
    };
  }

  const songId = song.id !== undefined && song.id !== null ? String(song.id) : "";
  const matchingSources = Array.isArray(videoSources)
    ? videoSources.filter((src) => src && String(src.song_id) === songId)
    : [];

  let chosenSource: SongVideoSource | undefined;
  if (matchingSources.length > 0) {
    if (selectedQuality && selectedQuality !== "auto") {
      chosenSource = matchingSources.find((s) => s.quality === selectedQuality);
    }
    if (!chosenSource) {
      chosenSource = matchingSources.find((s) => s.is_default) || matchingSources[0];
    }
  }

  const rawVideoUrl = sanitizeVideoCandidate(song.videoUrl ?? song.video_url);
  const rawPublicId = sanitizeVideoCandidate(song.videoPublicId ?? song.video_public_id);
  const rawStoragePath = sanitizeVideoCandidate(song.videoUrlStoragePath ?? song.video_storage_path);
  const rawYoutubeId = sanitizeVideoCandidate(song.youtube_video_id);

  const candidates: Array<string | null> = [
    chosenSource
      ? resolveVideoDeliveryUrl(chosenSource.video_url) ||
        resolveVideoDeliveryUrl(chosenSource.cloudinary_public_id, { isPublicId: true })
      : null,
    resolveVideoDeliveryUrl(rawVideoUrl),
    resolveVideoDeliveryUrl(rawPublicId, { isPublicId: true }),
    resolveVideoDeliveryUrl(rawStoragePath),
    rawYoutubeId ? `https://www.youtube.com/watch?v=${rawYoutubeId}` : null,
  ];

  const resolvedUrl = candidates.find((c): c is string => Boolean(c && c.trim() !== "")) || "";

  const detectedYoutubeId =
    rawYoutubeId || (resolvedUrl && isYouTubeUrl(resolvedUrl) ? getYouTubeId(resolvedUrl) : null);
  const isYouTube = Boolean(
    detectedYoutubeId &&
      (song.video_source_type === "youtube" ||
        isYouTubeUrl(resolvedUrl) ||
        (!rawVideoUrl && !rawPublicId && !chosenSource && Boolean(rawYoutubeId)))
  );

  const embedUrl =
    isYouTube && detectedYoutubeId
      ? getYouTubeEmbedUrl(`https://www.youtube.com/watch?v=${detectedYoutubeId}`)
      : null;

  const thumbnailUrl =
    sanitizeVideoCandidate(song.videoThumbnail ?? song.video_thumbnail) ||
    sanitizeVideoCandidate(song.image ?? song.cover_url) ||
    null;

  return {
    hasVideo: Boolean(resolvedUrl || (isYouTube && embedUrl)),
    videoUrl: resolvedUrl,
    isYouTube,
    youtubeId: isYouTube ? detectedYoutubeId : null,
    embedUrl,
    thumbnailUrl,
    sources: matchingSources,
    activeQuality: chosenSource?.quality || selectedQuality,
  };
}

export function isCloudinaryVideoUrl(url: string | null | undefined): boolean {
  return Boolean(url && isCloudinaryUrl(url));
}

