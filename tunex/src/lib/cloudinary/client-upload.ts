"use client";

export type CloudinaryUploadResult = {
  secureUrl: string;
  publicId: string;
  resourceType: string;
  format?: string;
  bytes?: number;
  duration?: number;
  width?: number;
  height?: number;
};

interface CloudinaryApiResponse {
  error?: {
    message?: string;
  };
  message?: string;
  secure_url?: string;
  public_id?: string;
  resource_type?: string;
  format?: string;
  bytes?: number;
  duration?: number;
  width?: number;
  height?: number;
}

export type UploadProgressCallback = (progress: number) => void;

function validateConfig() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName) {
    throw new Error(
      "Cloudinary cloud name is missing. Check NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME."
    );
  }

  if (!uploadPreset) {
    throw new Error(
      "Cloudinary upload preset is missing. Check NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET."
    );
  }

  return { cloudName, uploadPreset };
}

function validateFile(file: File, allowedTypes: string[], maxSize: number) {
  if (!(file instanceof File)) {
    throw new Error("Invalid cover image file.");
  }

  if (!allowedTypes.includes(file.type)) {
    throw new Error(
      `Invalid file type: ${file.type}. Allowed: ${allowedTypes.join(", ")}`
    );
  }

  if (file.size > maxSize) {
    throw new Error(
      `File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: ${maxSize / 1024 / 1024}MB`
    );
  }
}

export async function uploadToCloudinaryClient(
  file: File,
  options: {
    resourceType: "image" | "video" | "audio" | "auto";
    folder?: string;
    onProgress?: UploadProgressCallback;
    signal?: AbortSignal;
  }
): Promise<CloudinaryUploadResult> {
  const { resourceType, folder, signal } = options;

  console.log("Cloudinary client config:", {
    cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    uploadPreset: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET,
  });

  const { cloudName, uploadPreset } = validateConfig();

  let uploadUrl: string;
  if (resourceType === "image") {
    uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  } else if (resourceType === "video") {
    uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`;
  } else if (resourceType === "audio") {
    uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`;
  } else {
    return Promise.reject(new Error(`Unsupported resource type: ${resourceType}`));
  }

  console.log("Cloudinary upload configuration:", {
    cloudName,
    uploadPreset,
    uploadUrl,
  });

  console.log("Cover upload:", {
    name: file.name,
    type: file.type,
    size: file.size,
  });

  const allowedTypes =
    resourceType === "image"
      ? ["image/jpeg", "image/png", "image/webp", "image/avif"]
      : resourceType === "audio"
        ? [
            "audio/mpeg",
            "audio/mp3",
            "audio/wav",
            "audio/flac",
            "audio/ogg",
            "audio/aac",
            "audio/mp4",
            "audio/x-m4a",
          ]
        : ["video/mp4", "video/webm", "video/ogg", "video/quicktime"];

  const maxSize =
    resourceType === "image"
      ? 10 * 1024 * 1024
      : resourceType === "audio"
        ? 50 * 1024 * 1024
        : 500 * 1024 * 1024;

  validateFile(file, allowedTypes, maxSize);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);
  if (folder) {
    formData.append("folder", folder);
  }

  let response: Response;
  try {
    response = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
      signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Upload cancelled by user");
    }
    throw err;
  }

  const rawText = await response.text();

  let data: CloudinaryApiResponse | null = null;

  try {
    data = rawText ? JSON.parse(rawText) : null;
  } catch {
    data = null;
  }

  console.log("Cloudinary response:", {
    status: response.status,
    statusText: response.statusText,
    data,
  });

  if (!response.ok) {
    const cloudinaryMessage =
      data?.error?.message ||
      data?.message ||
      rawText ||
      `Cloudinary upload failed with HTTP ${response.status}`;

    throw new Error(cloudinaryMessage);
  }

  if (!data?.secure_url) {
    throw new Error(
      "Cloudinary upload succeeded but no secure_url was returned."
    );
  }

  return {
    secureUrl: data.secure_url,
    publicId: data.public_id || "",
    resourceType: data.resource_type || resourceType,
    format: data.format,
    bytes: data.bytes,
    duration: data.duration !== undefined ? Math.round(Number(data.duration)) : undefined,
    width: data.width,
    height: data.height,
  };
}
