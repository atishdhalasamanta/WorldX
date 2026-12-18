import "server-only";

import dns from "node:dns/promises";
import net from "node:net";
import { cloudinary, ensureConfigured } from "./server";
import { isCloudinaryUrl, extractCloudinaryPublicId } from "@/lib/cloudinary-utils";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type CloudinaryImageResult = {
  url: string;
  publicId: string;
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
};

/**
 * Normalizes an image string value:
 * Cleans whitespace, converts literal strings "null", "undefined", empty strings to null.
 */
export function normalizeImageValue(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  if (
    trimmed === "" ||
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
 * Validates an external URL to ensure:
 * 1. Protocol is http: or https:
 * 2. Hostname does not resolve to private, loopback, link-local, or cloud metadata IPs (SSRF protection).
 */
export async function validateSafeImageUrl(urlStr: string): Promise<{
  valid: boolean;
  error?: string;
  url?: URL;
}> {
  const normalized = normalizeImageValue(urlStr);
  if (!normalized) {
    return { valid: false, error: "Image URL cannot be empty" };
  }

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { valid: false, error: "Only HTTP and HTTPS image URLs are supported" };
  }

  const hostname = parsed.hostname.toLowerCase();

  // Check forbidden hostnames
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname === "169.254.169.254" || // AWS, GCP, Azure, DigitalOcean metadata
    hostname === "metadata.google.internal" ||
    hostname === "instance-data"
  ) {
    return {
      valid: false,
      error: "Access to local or internal metadata addresses is forbidden (SSRF protection)",
    };
  }

  // Check if hostname is an IP literal
  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      return {
        valid: false,
        error: "Access to private or loopback IP addresses is forbidden (SSRF protection)",
      };
    }
  } else {
    // Resolve DNS to verify IP
    try {
      const records = await dns.lookup(hostname, { all: true });
      if (!records || records.length === 0) {
        return { valid: false, error: `Could not resolve hostname: ${hostname}` };
      }
      for (const rec of records) {
        if (isPrivateOrReservedIp(rec.address)) {
          return {
            valid: false,
            error: `Host resolves to private IP (${rec.address}) which is forbidden (SSRF protection)`,
          };
        }
      }
    } catch {
      return { valid: false, error: `Failed to resolve host: ${hostname}` };
    }
  }

  return { valid: true, url: parsed };
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (ip === "127.0.0.1" || ip === "0.0.0.0" || ip === "::1" || ip === "::") {
    return true;
  }

  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    // 10.0.0.0/8
    if (parts[0] === 10) return true;
    // 172.16.0.0/12
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    // 192.168.0.0/16
    if (parts[0] === 192 && parts[1] === 168) return true;
    // 169.254.0.0/16 (link-local, cloud metadata)
    if (parts[0] === 169 && parts[1] === 254) return true;
    // 127.0.0.0/8 (loopback)
    if (parts[0] === 127) return true;
    // 100.64.0.0/10 (carrier-grade NAT)
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    // 0.0.0.0/8
    if (parts[0] === 0) return true;
  }

  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (
      lower.startsWith("fe80:") ||
      lower.startsWith("fc") ||
      lower.startsWith("fd")
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Uploads a File or Buffer to Cloudinary using either the upload preset (works reliably in all envs)
 * or the Cloudinary SDK upload_stream.
 */
export async function uploadImageBufferToCloudinary({
  buffer,
  folder,
  publicId,
  mimeType = "image/jpeg",
}: {
  buffer: Buffer;
  folder: string;
  publicId?: string;
  mimeType?: string;
}): Promise<CloudinaryImageResult> {
  const cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ||
    process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();

  if (!cloudName) {
    throw new Error("Cloudinary cloud name is not configured.");
  }

  // Use upload preset if available
  if (uploadPreset) {
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    const fd = new FormData();
    fd.append("file", blob, "image.jpg");
    fd.append("upload_preset", uploadPreset);
    if (folder) fd.append("folder", folder);
    if (publicId) fd.append("public_id", publicId);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: fd,
      }
    );

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.secure_url) {
      const msg =
        data?.error?.message ||
        data?.message ||
        `Cloudinary upload failed with status ${res.status}`;
      throw new Error(msg);
    }

    return {
      url: data.secure_url,
      publicId: data.public_id,
      format: data.format,
      bytes: data.bytes || buffer.length,
      width: data.width,
      height: data.height,
    };
  }

  // Fallback to Cloudinary SDK stream
  ensureConfigured();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: "image",
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Cloudinary upload failed"));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          bytes: result.bytes,
          width: result.width,
          height: result.height,
        });
      }
    );
    stream.end(buffer);
  });
}

/**
 * Imports an external image URL into Cloudinary.
 * Validates the URL, checks SSRF, verifies the image content-type and size,
 * uploads to Cloudinary in the specified folder, and returns the resulting secure_url and public_id.
 */
export async function importUrlToCloudinary({
  url,
  folder,
  publicId,
}: {
  url: string;
  folder: string;
  publicId?: string;
}): Promise<CloudinaryImageResult> {
  const normalized = normalizeImageValue(url);
  if (!normalized) {
    throw new Error("Image URL is required.");
  }

  const cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ||
    process.env.CLOUDINARY_CLOUD_NAME?.trim();

  // If already in our Cloudinary cloud, reuse it
  if (
    cloudName &&
    isCloudinaryUrl(normalized) &&
    normalized.includes(`/${cloudName}/`)
  ) {
    const extractedId = extractCloudinaryPublicId(normalized);
    return {
      url: normalized,
      publicId: extractedId || normalized,
      format: "jpg",
      bytes: 0,
    };
  }

  // Validate URL and SSRF
  const validation = await validateSafeImageUrl(normalized);
  if (!validation.valid || !validation.url) {
    throw new Error(validation.error || "Invalid image URL.");
  }

  // Fetch the remote image with timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  let response: Response;
  try {
    response = await fetch(validation.url.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent": "TuneX-Media-Importer/1.0",
        Accept: "image/jpeg,image/png,image/webp,image/gif,image/*;q=0.8",
      },
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Image download timed out (exceeded 15s).");
    }
    throw new Error(
      `Failed to download image from URL: ${
        err instanceof Error ? err.message : "Network error"
      }`
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw new Error(
      `Image host responded with HTTP ${response.status} (${response.statusText}).`
    );
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const validImageTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
  ];
  const isImage =
    validImageTypes.some((t) => contentType.includes(t)) ||
    contentType.includes("octet-stream") ||
    validation.url.pathname.match(/\.(jpg|jpeg|png|webp|gif)$/i);

  if (!isImage) {
    throw new Error(
      `The URL did not return a valid image (Content-Type: "${contentType}"). Allowed: JPG, PNG, WEBP, GIF.`
    );
  }

  const contentLength = Number(response.headers.get("content-length"));
  const maxBytes = 10 * 1024 * 1024; // 10MB
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new Error(
      `Image file too large: ${(contentLength / 1024 / 1024).toFixed(1)}MB. Max: 10MB.`
    );
  }

  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength > maxBytes) {
    throw new Error("Image file exceeds 10MB limit.");
  }
  if (arrayBuffer.byteLength === 0) {
    throw new Error("Image file is empty (0 bytes).");
  }

  const buffer = Buffer.from(arrayBuffer);

  return await uploadImageBufferToCloudinary({
    buffer,
    folder,
    publicId,
    mimeType: contentType || "image/jpeg",
  });
}

/**
 * Checks whether a Cloudinary asset is referenced by another record across
 * songs, artists, albums, playlists, or movies.
 * This prevents deleting shared assets when one record updates or deletes its cover.
 */
export async function isCloudinaryAssetShared(
  publicId: string,
  excludeRecord?: { table: string; id: string }
): Promise<boolean> {
  if (!publicId || !publicId.trim()) return false;
  const idToSearch = publicId.trim();

  try {
    // 1. Check songs
    let songsQuery = supabaseAdmin
      .from("songs")
      .select("id", { count: "exact", head: true })
      .or(`cover_public_id.eq.${idToSearch},cover_storage_path.eq.${idToSearch},cover_url.ilike.%${idToSearch}%`);
    if (excludeRecord?.table === "songs") {
      songsQuery = songsQuery.neq("id", excludeRecord.id);
    }
    const { count: songsCount } = await songsQuery;
    if (songsCount && songsCount > 0) return true;

    // 2. Check artists
    let artistsQuery = supabaseAdmin
      .from("artists")
      .select("id", { count: "exact", head: true })
      .or(
        `cover_image_public_id.eq.${idToSearch},photo_public_id.eq.${idToSearch},banner_public_id.eq.${idToSearch},cover_image_url.ilike.%${idToSearch}%`
      );
    if (excludeRecord?.table === "artists") {
      artistsQuery = artistsQuery.neq("id", excludeRecord.id);
    }
    const { count: artistsCount } = await artistsQuery;
    if (artistsCount && artistsCount > 0) return true;

    // 3. Check albums
    let albumsQuery = supabaseAdmin
      .from("albums")
      .select("id", { count: "exact", head: true })
      .or(`cover_public_id.eq.${idToSearch},cover_url.ilike.%${idToSearch}%`);
    if (excludeRecord?.table === "albums") {
      albumsQuery = albumsQuery.neq("id", excludeRecord.id);
    }
    const { count: albumsCount } = await albumsQuery;
    if (albumsCount && albumsCount > 0) return true;

    // 4. Check playlists
    let playlistsQuery = supabaseAdmin
      .from("playlists")
      .select("id", { count: "exact", head: true })
      .or(`cover_public_id.eq.${idToSearch},cover_storage_path.eq.${idToSearch},cover_url.ilike.%${idToSearch}%`);
    if (excludeRecord?.table === "playlists") {
      playlistsQuery = playlistsQuery.neq("id", excludeRecord.id);
    }
    const { count: playlistsCount } = await playlistsQuery;
    if (playlistsCount && playlistsCount > 0) return true;

    // 5. Check movies
    let moviesQuery = supabaseAdmin
      .from("movies")
      .select("id", { count: "exact", head: true })
      .or(
        `poster_public_id.eq.${idToSearch},backdrop_public_id.eq.${idToSearch},banner_public_id.eq.${idToSearch},poster_url.ilike.%${idToSearch}%`
      );
    if (excludeRecord?.table === "movies") {
      moviesQuery = moviesQuery.neq("id", excludeRecord.id);
    }
    const { count: moviesCount } = await moviesQuery;
    if (moviesCount && moviesCount > 0) return true;

    return false;
  } catch (err) {
    console.error("[image-service.server] isCloudinaryAssetShared error:", err);
    // If check fails, fail safe: do NOT delete
    return true;
  }
}

/**
 * Safely deletes a Cloudinary asset only if:
 * 1. It is a valid Cloudinary public ID.
 * 2. It is NOT referenced by another record.
 * Logs failures without throwing to prevent breaking database transactions.
 */
export async function safeDeleteCloudinaryAsset(
  publicIdOrPath: string | null | undefined,
  currentRecord?: { table: string; id: string }
): Promise<{ deleted: boolean; reason?: string }> {
  if (!publicIdOrPath || !publicIdOrPath.trim()) {
    return { deleted: false, reason: "No public ID provided" };
  }

  const publicId = publicIdOrPath.trim();

  // If not a Cloudinary asset (e.g. Supabase storage path or external URL), check prefix
  if (!publicId.startsWith("tunex/")) {
    return { deleted: false, reason: "Not a Cloudinary asset" };
  }

  try {
    const isShared = await isCloudinaryAssetShared(publicId, currentRecord);
    if (isShared) {
      console.log(
        `[image-service.server] Asset ${publicId} is shared with other records. Preserving.`
      );
      return { deleted: false, reason: "Asset is shared with other records" };
    }

    ensureConfigured();
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });

    console.log(`[image-service.server] Destroyed asset ${publicId}:`, result);
    return { deleted: result.result === "ok" || result.result === "not found" };
  } catch (error) {
    console.warn(
      `[image-service.server] Could not delete Cloudinary asset ${publicId}:`,
      error instanceof Error ? error.message : error
    );
    return {
      deleted: false,
      reason: error instanceof Error ? error.message : "Deletion failed",
    };
  }
}

/**
 * Processes an image upload or external URL import during record creation.
 */
export async function resolveEntityImageCreate({
  file,
  rawUrl,
  folder,
}: {
  file?: File | null;
  rawUrl?: string | null;
  folder: string;
}): Promise<{ url: string | null; publicId: string | null }> {
  if (file && file.size > 0) {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const res = await uploadImageBufferToCloudinary({
      buffer,
      folder,
      mimeType: file.type || "image/jpeg",
    });
    return { url: res.url, publicId: res.publicId };
  }

  const normalized = normalizeImageValue(rawUrl);
  if (normalized) {
    const res = await importUrlToCloudinary({ url: normalized, folder });
    return { url: res.url, publicId: res.publicId };
  }

  return { url: null, publicId: null };
}

/**
 * Processes an image replacement, removal, or update for an existing record.
 * Returns the new url, new publicId, and any old publicId that should be deleted
 * *after* the database update succeeds.
 */
export async function resolveEntityImageUpdate({
  existingUrl,
  existingPublicId,
  file,
  rawUrl,
  remove,
  folder,
}: {
  existingUrl?: string | null;
  existingPublicId?: string | null;
  file?: File | null;
  rawUrl?: string | null;
  remove?: boolean;
  folder: string;
}): Promise<{
  url: string | null;
  publicId: string | null;
  oldPublicIdToCleanup: string | null;
}> {
  if (remove) {
    return {
      url: null,
      publicId: null,
      oldPublicIdToCleanup: existingPublicId || null,
    };
  }

  if (file && file.size > 0) {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const res = await uploadImageBufferToCloudinary({
      buffer,
      folder,
      mimeType: file.type || "image/jpeg",
    });
    return {
      url: res.url,
      publicId: res.publicId,
      oldPublicIdToCleanup: existingPublicId || null,
    };
  }

  if (rawUrl !== undefined) {
    const normalized = normalizeImageValue(rawUrl);
    if (!normalized) {
      // User explicitly cleared the URL string
      return {
        url: null,
        publicId: null,
        oldPublicIdToCleanup: existingPublicId || null,
      };
    }

    if (existingUrl && normalized === existingUrl) {
      // URL has not changed
      return {
        url: existingUrl,
        publicId: existingPublicId || null,
        oldPublicIdToCleanup: null,
      };
    }

    // New external URL provided - import into Cloudinary
    const res = await importUrlToCloudinary({ url: normalized, folder });
    return {
      url: res.url,
      publicId: res.publicId,
      oldPublicIdToCleanup: existingPublicId || null,
    };
  }

  // No change requested
  return {
    url: existingUrl ?? null,
    publicId: existingPublicId ?? null,
    oldPublicIdToCleanup: null,
  };
}
