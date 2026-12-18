import "server-only";

import { uploadToCloudinary, deleteFromCloudinary } from "@/lib/cloudinary/upload";
import { parseBuffer } from "music-metadata";
import { randomUUID } from "crypto";

export type SongUploadResult = {
  url: string | null;
  publicId: string | null;
  path: string | null;
  error: string | null;
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof (error as { message?: unknown }).message === "string") {
    return (error as { message: string }).message;
  }
  return fallback;
}

export async function uploadAudioFile(
  file: File,
  songId: string
): Promise<SongUploadResult> {
  try {
    const result = await uploadToCloudinary({
      file,
      folder: `tunex/songs/audio`,
      publicId: `tunex/songs/audio/${songId}-${randomUUID()}`,
      resourceType: "video",
    });

    return {
      url: result.url,
      publicId: result.publicId,
      path: null,
      error: null,
    };
  } catch (error) {
    console.error("[songs/storage.server] uploadAudioFile error:", error);
    return {
      url: null,
      publicId: null,
      path: null,
      error: getErrorMessage(error, "Audio upload failed"),
    };
  }
}

export async function uploadCoverFile(
  file: File,
  songId: string
): Promise<SongUploadResult> {
  try {
    const result = await uploadToCloudinary({
      file,
      folder: `tunex/songs/covers`,
      publicId: `tunex/songs/covers/${songId}-${randomUUID()}`,
      resourceType: "image",
    });

    return {
      url: result.url,
      publicId: result.publicId,
      path: null,
      error: null,
    };
  } catch (error) {
    console.error("[songs/storage.server] uploadCoverFile error:", error);
    return {
      url: null,
      publicId: null,
      path: null,
      error: getErrorMessage(error, "Cover upload failed"),
    };
  }
}

export async function uploadVideoFile(
  file: File,
  songId: string
): Promise<SongUploadResult> {
  try {
    const result = await uploadToCloudinary({
      file,
      folder: `tunex/songs/video`,
      publicId: `tunex/songs/video/${songId}-${randomUUID()}`,
      resourceType: "video",
    });

    return {
      url: result.url,
      publicId: result.publicId,
      path: null,
      error: null,
    };
  } catch (error) {
    console.error("[songs/storage.server] uploadVideoFile error:", error);
    return {
      url: null,
      publicId: null,
      path: null,
      error: getErrorMessage(error, "Video upload failed"),
    };
  }
}

export async function uploadVideoThumbnailFile(
  file: File,
  songId: string
): Promise<SongUploadResult> {
  try {
    const result = await uploadToCloudinary({
      file,
      folder: `tunex/songs/covers`,
      publicId: `tunex/songs/covers/${songId}-video-thumb-${randomUUID()}`,
      resourceType: "image",
    });

    return {
      url: result.url,
      publicId: result.publicId,
      path: null,
      error: null,
    };
  } catch (error) {
    console.error("[songs/storage.server] uploadVideoThumbnailFile error:", error);
    return {
      url: null,
      publicId: null,
      path: null,
      error: getErrorMessage(error, "Video thumbnail upload failed"),
    };
  }
}

export async function deleteFile(bucket: string, path: string | null): Promise<{ error: string | null }> {
  if (!path || !path.trim()) return { error: null };

  const trimmed = path.trim();

  if (trimmed.startsWith("tunex/")) {
    const result = await deleteFromCloudinary(trimmed);
    return { error: result.success ? null : "Failed to delete Cloudinary asset" };
  }

  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const { error } = await supabaseAdmin.storage.from(bucket).remove([trimmed]);
  return { error: error?.message ?? null };
}

export async function getVideoDuration(file: File): Promise<number | null> {
  try {
    const metadata = await parseBuffer(Buffer.from(await file.arrayBuffer()), file.type || undefined);
    const duration = metadata.format.duration;
    return duration && Number.isFinite(duration) ? Math.round(duration) : null;
  } catch (error) {
    console.error("[songs/storage.server] getVideoDuration error:", error);
    return null;
  }
}

export async function getAudioDuration(file: File): Promise<number | null> {
  try {
    const metadata = await parseBuffer(Buffer.from(await file.arrayBuffer()), file.type || undefined);
    const duration = metadata.format.duration;
    return duration && Number.isFinite(duration) ? Math.round(duration) : null;
  } catch (error) {
    console.error("[songs/storage.server] getAudioDuration error:", error);
    return null;
  }
}
