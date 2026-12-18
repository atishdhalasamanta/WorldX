import "server-only";

import { uploadToCloudinary, deleteFromCloudinary } from "@/lib/cloudinary/upload";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

export function validateArtistImage(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return `Invalid image format: ${file.type}. Allowed: JPG, PNG, WEBP`;
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return `Image file too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: 5MB`;
  }
  if (file.size === 0) {
    return "Image file is empty";
  }
  return null;
}

async function uploadToSupabaseStorage(
  file: File,
  folder: "profile" | "banner" | "cover"
): Promise<{ publicId: string | null; url: string | null; error: string | null }> {
  try {
    const { supabaseAdmin } = await import("@/lib/supabase/admin");

    // Generate unique filename
    const ext = file.name.split('.').pop() || 'jpg';
    const filename = `${folder}/${crypto.randomUUID()}.${ext}`;

    // Convert File to ArrayBuffer for Supabase
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    console.log("[artists/storage] Uploading to Supabase Storage:", filename, "Size:", file.size, "Type:", file.type);

    const { error } = await supabaseAdmin.storage
      .from("artists")
      .upload(filename, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      console.error("[artists/storage] Supabase upload error:", {
        message: error.message,
        statusCode: error.statusCode,
        name: error.name
      });
      return { publicId: filename, url: null, error: `Supabase Storage error: ${error.message}` };
    }

    // Get public URL
    const { data: { publicUrl } } = supabaseAdmin.storage
      .from("artists")
      .getPublicUrl(filename);

    console.log("[artists/storage] Supabase upload successful:", publicUrl);
    return { publicId: filename, url: publicUrl, error: null };
  } catch (error) {
    console.error("[artists/storage] Supabase upload exception:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return { publicId: null, url: null, error: `Supabase upload failed: ${errorMessage}` };
  }
}

export async function uploadArtistImage(
  file: File,
  folder: "profile" | "banner" | "cover"
): Promise<{ publicId: string | null; url: string | null; error: string | null }> {
  const validationError = validateArtistImage(file);
  if (validationError) {
    console.error("[artists/storage] Validation failed:", validationError);
    return { publicId: null, url: null, error: validationError };
  }

  console.log("[artists/storage] Starting upload for folder:", folder, "File:", file.name, "Size:", file.size);

  // Try Cloudinary first
  try {
    const result = await uploadToCloudinary({
      file,
      folder: `tunex/artists`,
      publicId: `tunex/artists/${folder}-${crypto.randomUUID()}`,
      resourceType: "image",
    });

    console.log("[artists/storage] Cloudinary upload successful:", result.url);
    return { publicId: result.publicId, url: result.url, error: null };
  } catch (cloudinaryError) {
    const cloudinaryErrorMessage = cloudinaryError instanceof Error ? cloudinaryError.message : "Unknown Cloudinary error";
    console.error("[artists/storage] Cloudinary upload failed, falling back to Supabase:", cloudinaryErrorMessage);

    // Fallback to Supabase Storage
    const result = await uploadToSupabaseStorage(file, folder);
    return result;
  }
}

export async function deleteArtistImage(
  publicIdOrPath: string | null
): Promise<{ success: boolean; error?: string }> {
  if (!publicIdOrPath) return { success: true };

  const trimmed = publicIdOrPath.trim();

  // Try Cloudinary first if it looks like a Cloudinary public ID
  if (trimmed.startsWith("tunex/")) {
    try {
      const result = await deleteFromCloudinary(trimmed);
      console.log("[artists/storage] Cloudinary delete result:", result.success);
      return { success: result.success };
    } catch (cloudinaryError) {
      console.error("[artists/storage] Cloudinary delete failed:", cloudinaryError);
      // Continue to Supabase fallback
    }
  }

  // Try Supabase Storage
  try {
    const { supabaseAdmin } = await import("@/lib/supabase/admin");
    const { error } = await supabaseAdmin.storage.from("artists").remove([trimmed]);
    if (error) {
      console.error("[artists/storage] Supabase delete error:", error);
      return { success: false, error: error.message };
    }
    console.log("[artists/storage] Supabase delete successful:", trimmed);
    return { success: true };
  } catch (error) {
    console.error("[artists/storage] Supabase delete exception:", error);
    return { success: false, error: error instanceof Error ? error.message : "Delete failed" };
  }
}
