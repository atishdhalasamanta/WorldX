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

export function validateMovieImage(file: File): string | null {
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

export async function uploadMoviePoster(
  file: File,
  movieId: string
): Promise<{ publicId: string | null; url: string | null; error: string | null }> {
  const validationError = validateMovieImage(file);
  if (validationError) {
    return { publicId: null, url: null, error: validationError };
  }

  try {
    const result = await uploadToCloudinary({
      file,
      folder: "tunex/movies/posters",
      publicId: `tunex/movies/posters/${movieId}`,
      resourceType: "image",
    });

    return { publicId: result.publicId, url: result.url, error: null };
  } catch (error) {
    console.error("[movies/storage] poster upload error:", error);
    return { publicId: null, url: null, error: error instanceof Error ? error.message : "Upload failed" };
  }
}

export async function uploadMovieBackdrop(
  file: File,
  movieId: string
): Promise<{ publicId: string | null; url: string | null; error: string | null }> {
  const validationError = validateMovieImage(file);
  if (validationError) {
    return { publicId: null, url: null, error: validationError };
  }

  try {
    const result = await uploadToCloudinary({
      file,
      folder: "tunex/movies/backdrops",
      publicId: `tunex/movies/backdrops/${movieId}`,
      resourceType: "image",
    });

    return { publicId: result.publicId, url: result.url, error: null };
  } catch (error) {
    console.error("[movies/storage] backdrop upload error:", error);
    return { publicId: null, url: null, error: error instanceof Error ? error.message : "Upload failed" };
  }
}

export async function deleteMovieImage(
  publicIdOrPath: string | null
): Promise<{ success: boolean; error?: string }> {
  if (!publicIdOrPath) return { success: true };

  const trimmed = publicIdOrPath.trim();

  if (trimmed.startsWith("tunex/")) {
    const result = await deleteFromCloudinary(trimmed);
    return { success: result.success };
  }

  try {
    const { supabaseAdmin } = await import("@/lib/supabase/admin");
    const { error } = await supabaseAdmin.storage.from("movie-posters").remove([trimmed]);
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (error) {
    console.error("[movies/storage] delete error:", error);
    return { success: false, error: error instanceof Error ? error.message : "Delete failed" };
  }
}
