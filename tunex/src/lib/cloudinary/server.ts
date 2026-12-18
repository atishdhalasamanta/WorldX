import "server-only";

import { v2 as cloudinary } from "cloudinary";

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME?.trim();
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY?.trim();
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET?.trim();

let configured = false;

if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  configured = true;
}

function ensureConfigured(): void {
  if (!configured) {
    throw new Error(
      "Cloudinary is not configured. Missing environment variables: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET"
    );
  }
}

export { cloudinary, ensureConfigured };

export async function verifyCloudinaryAsset(publicId: string): Promise<{
  exists: boolean;
  resourceType?: string;
  format?: string;
  bytes?: number;
  error?: string;
}> {
  ensureConfigured();
  try {
    const result = await cloudinary.api.resource(publicId, {
      resource_type: getCloudinaryResourceType(publicId),
    });

    return {
      exists: true,
      resourceType: result.resource_type,
      format: result.format,
      bytes: result.bytes,
    };
  } catch (error) {
    return {
      exists: false,
      error: error instanceof Error ? error.message : "Failed to verify asset",
    };
  }
}

function getCloudinaryResourceType(publicId: string): string {
  if (publicId.includes("/audio/") || publicId.includes("/songs/audio/")) {
    return "video";
  }
  if (publicId.includes("/video/") || publicId.includes("/songs/video/")) {
    return "video";
  }
  if (
    publicId.includes("/images/") ||
    publicId.includes("/artists/") ||
    publicId.includes("/banners/") ||
    publicId.includes("/songs/covers/") ||
    publicId.includes("/songs/images/") ||
    publicId.includes("/albums/") ||
    publicId.includes("/movies/") ||
    publicId.includes("/playlists/")
  ) {
    return "image";
  }
  return "auto";
}
