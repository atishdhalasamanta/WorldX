export function isCloudinaryUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== "string") return false;
  return url.includes("res.cloudinary.com") || url.includes("cloudinary.com");
}

export function isValidMediaUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== "string") return false;
  return (
    url.startsWith("https://") ||
    url.startsWith("http://") ||
    url.startsWith("tunex/")
  );
}

export function extractCloudinaryPublicId(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  if (!isCloudinaryUrl(url)) return null;

  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;

    const uploadIndex = pathname.indexOf("/upload/");
    if (uploadIndex === -1) return null;

    const afterUpload = pathname.slice(uploadIndex + "/upload/".length);

    const segments = afterUpload.split("/").filter(Boolean);
    if (segments.length === 0) return null;

    const publicId = segments.join("/");
    return publicId || null;
  } catch {
    return null;
  }
}

export function getCloudinaryResourceType(publicId: string | null | undefined): "image" | "video" | "auto" {
  if (!publicId) return "auto";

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

export function buildCloudinaryDeliveryUrl(
  publicId: string,
  options?: {
    resourceType?: "image" | "video" | "auto";
    format?: string;
    width?: number;
    height?: number;
    quality?: string | number;
  }
): string {
  const trimmed = typeof publicId === "string" ? publicId.trim() : "";
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName) return trimmed;

  const resourceType = options?.resourceType || getCloudinaryResourceType(trimmed);
  const transformations: string[] = [];

  if (options?.quality) {
    transformations.push(`q_${options.quality}`);
  } else if (resourceType === "image" || resourceType === "video") {
    transformations.push("q_auto");
  }

  if (options?.width) transformations.push(`w_${options.width}`);
  if (options?.height) transformations.push(`h_${options.height}`);

  if (options?.format) {
    transformations.push(`f_${options.format}`);
  } else if (resourceType === "image") {
    transformations.push("f_auto");
  }

  const transformStr = transformations.length > 0 ? `${transformations.join(",")}/` : "";

  return `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${transformStr}${trimmed}`;
}
