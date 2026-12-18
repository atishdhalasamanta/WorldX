import "server-only";

import { cloudinary, ensureConfigured } from "./server";

export type CloudinaryUploadResult = {
  url: string;
  publicId: string;
  resourceType: string;
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  duration?: number;
};

export type CloudinaryDeleteResult = {
  success: boolean;
  publicId?: string;
};

export type UploadProgressCallback = (progress: number) => void;

export async function uploadToCloudinary({
  file,
  folder,
  publicId,
  resourceType = "auto",
  onProgress,
}: {
  file: File;
  folder: string;
  publicId?: string;
  resourceType?: "image" | "video" | "auto" | "raw";
  onProgress?: UploadProgressCallback;
}): Promise<CloudinaryUploadResult> {
  ensureConfigured();
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const totalBytes = buffer.length;

  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();

  const uploadPromise = new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const handleResult = (
      error: unknown,
      result:
        | {
            secure_url: string;
            public_id: string;
            resource_type: string;
            format: string;
            width?: number;
            height?: number;
            bytes: number;
            duration?: number;
          }
        | undefined
    ) => {
      if (error || !result) {
        const errorObj = error as { message?: string } | undefined;
        const msg =
          errorObj?.message ||
          (error instanceof Error ? error.message : "Cloudinary upload failed");
        reject(new Error(msg));
        return;
      }

      resolve({
        url: result.secure_url,
        publicId: result.public_id,
        resourceType: result.resource_type,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        duration: result.duration !== undefined ? Math.round(Number(result.duration)) : undefined,
      });
    };

    // If an unsigned upload preset is configured, use unsigned_upload_stream to avoid 403 API key permission errors
    const uploadStream = uploadPreset
      ? cloudinary.uploader.unsigned_upload_stream(
          uploadPreset,
          {
            folder,
            resource_type: resourceType,
          },
          handleResult
        )
      : cloudinary.uploader.upload_stream(
          {
            folder,
            public_id: publicId,
            resource_type: resourceType,
            overwrite: false,
          },
          handleResult
        );

    if (onProgress && totalBytes > 0) {
      let uploadedBytes = 0;
      const chunkSize = Math.max(1, Math.floor(totalBytes / 100));
      const interval = setInterval(() => {
        uploadedBytes = Math.min(uploadedBytes + chunkSize, totalBytes);
        const progress = Math.round((uploadedBytes / totalBytes) * 100);
        onProgress(progress);
        if (uploadedBytes >= totalBytes) {
          clearInterval(interval);
        }
      }, 50);
      uploadStream.on("end", () => clearInterval(interval));
      uploadStream.on("error", () => clearInterval(interval));
    }

    uploadStream.end(buffer);
  });

  return uploadPromise;
}

export async function deleteFromCloudinary(publicId: string): Promise<CloudinaryDeleteResult> {
  ensureConfigured();
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "auto",
      invalidate: true,
    });

    return {
      success: result.result === "ok" || result.result === "not found",
      publicId,
    };
  } catch (error) {
    console.warn("[cloudinary] delete warning:", error);
    return {
      success: false,
      publicId,
    };
  }
}
