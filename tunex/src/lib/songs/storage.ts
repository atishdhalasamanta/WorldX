import { parseBuffer } from "music-metadata";

const ALLOWED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/flac",
  "audio/ogg",
  "audio/aac",
  "audio/mp4",
  "audio/x-m4a",
]);

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/ogg",
  "video/quicktime",
]);

const MAX_AUDIO_SIZE = 50 * 1024 * 1024; // 50 MB
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_SIZE = 500 * 1024 * 1024; // 500 MB

export function validateAudioFile(file: File): string | null {
  if (!ALLOWED_AUDIO_TYPES.has(file.type)) {
    return `Invalid audio format: ${file.type}. Allowed: MP3, WAV, FLAC, OGG, AAC`;
  }
  if (file.size > MAX_AUDIO_SIZE) {
    return `Audio file too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: 50MB`;
  }
  if (file.size === 0) {
    return "Audio file is empty";
  }
  return null;
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return `Invalid image format: ${file.type}. Allowed: JPG, PNG, WEBP, GIF`;
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return `Image file too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: 10MB`;
  }
  if (file.size === 0) {
    return "Image file is empty";
  }
  return null;
}

export function validateVideoFile(file: File): string | null {
  if (!ALLOWED_VIDEO_TYPES.has(file.type)) {
    return `Invalid video format: ${file.type}. Allowed: MP4, WEBM, OGG`;
  }
  if (file.size > MAX_VIDEO_SIZE) {
    return `Video file too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: 500MB`;
  }
  if (file.size === 0) {
    return "Video file is empty";
  }
  return null;
}

export type SongUploadResult = {
  url: string | null;
  publicId: string | null;
  path: string | null;
  error: string | null;
};

export function getPublicUrl(bucket: string, path: string): string {
  const trimmed = path.trim();

  if (trimmed.startsWith("tunex/")) {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME;
    if (cloudName) {
      let resourceType = "image";
      if (trimmed.includes("/audio/") || trimmed.includes("/songs/audio/")) {
        resourceType = "video";
      } else if (trimmed.includes("/video/") || trimmed.includes("/songs/video/")) {
        resourceType = "video";
      }
      return `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${trimmed}`;
    }
  }

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  return `${baseUrl}/storage/v1/object/public/${bucket}/${trimmed}`;
}

export async function getVideoDuration(file: File): Promise<number | null> {
  try {
    const metadata = await parseBuffer(Buffer.from(await file.arrayBuffer()), file.type || undefined);
    const duration = metadata.format.duration;
    return duration && Number.isFinite(duration) ? Math.round(duration) : null;
  } catch (error) {
    console.error("[songs/storage] getVideoDuration error:", error);
    return null;
  }
}

export async function getAudioDuration(file: File): Promise<number | null> {
  try {
    const metadata = await parseBuffer(Buffer.from(await file.arrayBuffer()), file.type || undefined);
    const duration = metadata.format.duration;
    return duration && Number.isFinite(duration) ? Math.round(duration) : null;
  } catch (error) {
    console.error("[songs/storage] getAudioDuration error:", error);
    return null;
  }
}
