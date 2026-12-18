import "server-only";

import { uploadToCloudinary, deleteFromCloudinary } from "@/lib/cloudinary/upload";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB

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

export async function uploadCoverFile(
  file: File,
  playlistId: string
): Promise<{ publicId: string | null; url: string | null; error: string | null }> {
  const validationError = validateImageFile(file);
  if (validationError) {
    return { publicId: null, url: null, error: validationError };
  }

  try {
    const result = await uploadToCloudinary({
      file,
      folder: `tunex/playlists/covers`,
      publicId: `tunex/playlists/covers/${playlistId}-${Date.now()}`,
      resourceType: "image",
    });

    return { publicId: result.publicId, url: result.url, error: null };
  } catch (error) {
    console.error("[playlists/storage] upload error:", error);
    return { publicId: null, url: null, error: error instanceof Error ? error.message : "Upload failed" };
  }
}

export async function deleteFile(publicIdOrPath: string | null): Promise<{ error: string | null }> {
  if (!publicIdOrPath) return { error: null };

  const trimmed = publicIdOrPath.trim();

  if (trimmed.startsWith("tunex/")) {
    const result = await deleteFromCloudinary(trimmed);
    return { error: result.success ? null : "Delete failed" };
  }

  try {
    const { supabaseAdmin } = await import("@/lib/supabase/admin");
    const { error } = await supabaseAdmin.storage.from("playlist-covers").remove([trimmed]);
    if (error) {
      return { error: error.message };
    }
    return { error: null };
  } catch (error) {
    console.error("[playlists/storage] delete error:", error);
    return { error: error instanceof Error ? error.message : "Delete failed" };
  }
}

export function getPublicUrl(publicId: string): string {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (cloudName) {
    return `https://res.cloudinary.com/${cloudName}/image/upload/${publicId}`;
  }
  return publicId;
}
