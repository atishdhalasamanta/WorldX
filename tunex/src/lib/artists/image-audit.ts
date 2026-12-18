import crypto from "node:crypto";
import zlib from "node:zlib";
import {
  getCanonicalImageAssetKey,
  isValidImageCandidateUrl,
} from "./enrichment-validators";

export type ImageSlot = "photo_url" | "banner_url" | "cover_image_url";

export interface ImageDimensions {
  width: number;
  height: number;
  format: string;
}

export interface HttpImageProbe {
  url: string;
  ok: boolean;
  statusCode: number | null;
  mimeType: string | null;
  bytes: number;
  width: number | null;
  height: number | null;
  aspectRatio: number | null;
  sha256: string | null;
  dhash: string | null;
  error?: string;
}

const AI_OR_STOCK_BLOCKED_HOSTS = [
  "thispersondoesnotexist.com",
  "generated.photos",
  "midjourney.com",
  "lexica.art",
  "civitai.com",
  "shutterstock.com",
  "gettyimages.com",
  "istockphoto.com",
  "alamy.com",
  "123rf.com",
  "dreamstime.com",
  "depositphotos.com",
  "vecteezy.com",
  "freepik.com",
];

export function isBlockedImageSourceUrl(rawUrl: string): boolean {
  if (!isValidImageCandidateUrl(rawUrl)) return true;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();
    if (pathLower.includes("/_next/image")) return true;
    if (AI_OR_STOCK_BLOCKED_HOSTS.some((b) => host === b || host.endsWith(`.${b}`))) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

export function parseImageDimensionsFromBuffer(
  buf: Buffer,
): ImageDimensions | null {
  if (!buf || buf.length < 16) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf.length >= 24
  ) {
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
      format: "png",
    };
  }

  // GIF: GIF87a / GIF89a
  if (buf.subarray(0, 3).toString("ascii") === "GIF" && buf.length >= 10) {
    return {
      width: buf.readUInt16LE(6),
      height: buf.readUInt16LE(8),
      format: "gif",
    };
  }

  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP" &&
    buf.length >= 30
  ) {
    const chunk = buf.subarray(12, 16).toString("ascii");
    if (chunk === "VP8X" && buf.length >= 30) {
      const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { width: w, height: h, format: "webp" };
    }
    if (chunk === "VP8 " && buf.length >= 30) {
      const w = buf.readUInt16LE(26) & 0x3fff;
      const h = buf.readUInt16LE(28) & 0x3fff;
      return { width: w, height: h, format: "webp" };
    }
    if (chunk === "VP8L" && buf.length >= 25) {
      const b0 = buf[21];
      const b1 = buf[22];
      const b2 = buf[23];
      const b3 = buf[24];
      const w = 1 + (((b1 & 0x3f) << 8) | b0);
      const h = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
      return { width: w, height: h, format: "webp" };
    }
  }

  // JPEG: FF D8
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buf[offset + 1];
      // Standalone markers
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      if (offset + 4 >= buf.length) break;
      const segLen = buf.readUInt16BE(offset + 2);
      if (segLen < 2) break;
      // SOF0, SOF1, SOF2, SOF3, SOF5, SOF6, SOF7, SOF9, SOF10, SOF11
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        if (offset + 9 <= buf.length) {
          return {
            height: buf.readUInt16BE(offset + 5),
            width: buf.readUInt16BE(offset + 7),
            format: "jpeg",
          };
        }
      }
      offset += 2 + segLen;
    }
  }

  return null;
}

/**
 * Extracts grayscale luminance values from an uncompressed/filtered PNG buffer,
 * returning both a 64-bit difference perceptual hash (dHash) and flatness check.
 */
export function analyzePngDHashAndVariance(pngBuf: Buffer): {
  dhash: string;
  isFlatBlank: boolean;
} | null {
  try {
    if (pngBuf.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
      return null;
    }
    let offset = 8;
    let width = 0;
    let height = 0;
    let colorType = 0;
    const idatChunks: Buffer[] = [];
    while (offset + 8 <= pngBuf.length) {
      const len = pngBuf.readUInt32BE(offset);
      const type = pngBuf.subarray(offset + 4, offset + 8).toString("ascii");
      const data = pngBuf.subarray(offset + 8, offset + 8 + len);
      if (type === "IHDR" && data.length >= 10) {
        width = data.readUInt32BE(0);
        height = data.readUInt32BE(4);
        colorType = data[9];
      } else if (type === "IDAT") {
        idatChunks.push(data);
      } else if (type === "IEND") {
        break;
      }
      offset += 12 + len;
    }

    if (width < 9 || height < 8 || idatChunks.length === 0) return null;
    const raw = zlib.inflateSync(Buffer.concat(idatChunks));
    const bpp =
      colorType === 0 ? 1 : colorType === 4 ? 2 : colorType === 2 ? 3 : colorType === 6 ? 4 : 1;
    const stride = width * bpp;
    if (raw.length < height * (stride + 1)) return null;

    const pixels = Buffer.alloc(height * stride);
    for (let y = 0; y < height; y++) {
      const filter = raw[y * (stride + 1)];
      const rowStart = y * (stride + 1) + 1;
      const outStart = y * stride;
      for (let x = 0; x < stride; x++) {
        const val = raw[rowStart + x];
        const a = x >= bpp ? pixels[outStart + x - bpp] : 0;
        const b = y > 0 ? pixels[outStart - stride + x] : 0;
        const c = x >= bpp && y > 0 ? pixels[outStart - stride + x - bpp] : 0;
        let recon = val;
        if (filter === 1) recon = (val + a) & 0xff;
        else if (filter === 2) recon = (val + b) & 0xff;
        else if (filter === 3) recon = (val + Math.floor((a + b) / 2)) & 0xff;
        else if (filter === 4) {
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          recon = (val + pr) & 0xff;
        }
        pixels[outStart + x] = recon;
      }
    }

    const lum = (x: number, y: number) => {
      const idx = (y * width + x) * bpp;
      if (bpp <= 2) return pixels[idx];
      return 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
    };

    let minL = 255;
    let maxL = 0;
    let bits = BigInt(0);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 9; x++) {
        const l = lum(x, y);
        if (l < minL) minL = l;
        if (l > maxL) maxL = l;
      }
      for (let x = 0; x < 8; x++) {
        bits = (bits << BigInt(1)) | (lum(x, y) > lum(x + 1, y) ? BigInt(1) : BigInt(0));
      }
    }
    return {
      dhash: bits.toString(16).padStart(16, "0"),
      isFlatBlank: maxL - minL < 10,
    };
  } catch {
    return null;
  }
}

/**
 * Computes a 64-bit difference perceptual hash (dHash) from an uncompressed/filtered 9x8 PNG buffer.
 */
export function computeDHashFromPngBuffer(pngBuf: Buffer): string | null {
  return analyzePngDHashAndVariance(pngBuf)?.dhash ?? null;
}

export function dHashHammingDistance(hashA: string, hashB: string): number {
  if (!hashA || !hashB || hashA.length !== 16 || hashB.length !== 16) return 64;
  try {
    let xor = BigInt(`0x${hashA}`) ^ BigInt(`0x${hashB}`);
    let dist = 0;
    while (xor > BigInt(0)) {
      dist += Number(xor & BigInt(1));
      xor >>= BigInt(1);
    }
    return dist;
  } catch {
    return 64;
  }
}

export function buildCloudinaryDHashUrl(cloudinaryUrl: string): string | null {
  try {
    const parsed = new URL(cloudinaryUrl.trim());
    if (!parsed.hostname.toLowerCase().includes("res.cloudinary.com")) return null;
    if (!parsed.pathname.includes("/image/upload/")) return null;
    const canonical = getCanonicalImageAssetKey(cloudinaryUrl);
    if (!canonical.startsWith("cloudinary:")) return null;
    const publicId = canonical.replace(/^cloudinary:/, "");
    const parts = parsed.pathname.split("/image/upload/");
    const prefix = parts[0]; // /<cloud>
    return `${parsed.origin}${prefix}/image/upload/w_9,h_8,c_fill,e_grayscale,f_png/${publicId}.png`;
  } catch {
    return null;
  }
}

export async function fetchCloudinaryDHashStats(cloudinaryUrl: string): Promise<{
  dhash: string;
  isFlatBlank: boolean;
} | null> {
  const thumbUrl = buildCloudinaryDHashUrl(cloudinaryUrl);
  if (!thumbUrl) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(thumbUrl, { signal: controller.signal, cache: "no-store" });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return analyzePngDHashAndVariance(buf);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchCloudinaryDHash(cloudinaryUrl: string): Promise<string | null> {
  const stats = await fetchCloudinaryDHashStats(cloudinaryUrl);
  return stats?.dhash ?? null;
}

export function buildCloudinaryResponsiveImageUrl(
  cloudName: string,
  publicId: string,
  format: string,
  slot: ImageSlot,
): string {
  const ext = format ? `.${format.replace(/^\./, "")}` : ".jpg";
  if (slot === "banner_url" || slot === "cover_image_url") {
    return `https://res.cloudinary.com/${cloudName}/image/upload/c_fill,g_auto:faces,w_1600,h_900,q_auto,f_auto/${publicId}${ext}`;
  }
  return `https://res.cloudinary.com/${cloudName}/image/upload/c_fill,g_face,w_900,h_900,q_auto,f_auto/${publicId}${ext}`;
}

export async function fetchAndProbeImage(
  url: string,
  options: { timeoutMs?: number; includeDHash?: boolean } = {},
): Promise<HttpImageProbe> {
  const timeoutMs = options.timeoutMs ?? 8000;
  if (isBlockedImageSourceUrl(url)) {
    return {
      url,
      ok: false,
      statusCode: null,
      mimeType: null,
      bytes: 0,
      width: null,
      height: null,
      aspectRatio: null,
      sha256: null,
      dhash: null,
      error: "Blocked or invalid image URL",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": "TuneXMusicPlatform/2.0 (https://tunex.app; admin@tunex.app)",
        Accept: "image/jpeg,image/png,image/webp,image/avif,image/*;q=0.8",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        url,
        ok: false,
        statusCode: res.status,
        mimeType: res.headers.get("content-type"),
        bytes: 0,
        width: null,
        height: null,
        aspectRatio: null,
        sha256: null,
        dhash: null,
        error: `HTTP ${res.status}`,
      };
    }

    const mimeType = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!mimeType.startsWith("image/") || mimeType.includes("svg")) {
      return {
        url,
        ok: false,
        statusCode: res.status,
        mimeType,
        bytes: 0,
        width: null,
        height: null,
        aspectRatio: null,
        sha256: null,
        dhash: null,
        error: `Invalid MIME type: ${mimeType || "unknown"}`,
      };
    }

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 3072) {
      return {
        url,
        ok: false,
        statusCode: res.status,
        mimeType,
        bytes: buf.length,
        width: null,
        height: null,
        aspectRatio: null,
        sha256: null,
        dhash: null,
        error: `Image too small (${buf.length} bytes)`,
      };
    }

    const dims = parseImageDimensionsFromBuffer(buf);
    const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
    const width = dims?.width ?? null;
    const height = dims?.height ?? null;
    const aspectRatio = width && height && height > 0 ? Number((width / height).toFixed(3)) : null;

    let dhash: string | null = null;
    if (options.includeDHash) {
      if (url.includes("res.cloudinary.com")) {
        dhash = await fetchCloudinaryDHash(url);
      } else if (dims?.format === "png") {
        dhash = computeDHashFromPngBuffer(buf);
      }
    }

    return {
      url,
      ok: true,
      statusCode: res.status,
      mimeType,
      bytes: buf.length,
      width,
      height,
      aspectRatio,
      sha256,
      dhash,
    };
  } catch (err) {
    return {
      url,
      ok: false,
      statusCode: null,
      mimeType: null,
      bytes: 0,
      width: null,
      height: null,
      aspectRatio: null,
      sha256: null,
      dhash: null,
      error: err instanceof Error ? err.message : "Network error",
    };
  } finally {
    clearTimeout(timer);
  }
}

export function doesImageFitSlot(
  slot: ImageSlot,
  width: number | null,
  height: number | null,
): { valid: boolean; reason?: string } {
  if (!width || !height || width <= 0 || height <= 0) {
    return { valid: true }; // If dimensions couldn't be parsed (e.g. AVIF), rely on Cloudinary response dimensions
  }

  const ratio = width / height;
  if (slot === "photo_url") {
    if (width < 250 || height < 250) {
      return { valid: false, reason: `Profile image too low-res (${width}x${height})` };
    }
    if (ratio < 0.5 || ratio > 1.75) {
      return { valid: false, reason: `Profile aspect ratio ${ratio.toFixed(2)} unsuitable for portrait/square` };
    }
    return { valid: true };
  }

  if (slot === "banner_url" || slot === "cover_image_url") {
    const label = slot === "banner_url" ? "Banner" : "Cover";
    if (width < 1150 || height < 600) {
      return {
        valid: false,
        reason: `${label} image below 1150x600 minimum (${width}x${height})`,
      };
    }
    if (ratio < 1.3 || ratio > 2.6) {
      return {
        valid: false,
        reason: `${label} aspect ratio ${ratio.toFixed(2)} is not landscape 16:9-compatible (${width}x${height})`,
      };
    }
    return { valid: true };
  }

  return { valid: true };
}

async function fetchImageBufferWithRetry(
  url: string,
  timeoutMs = 20000,
  retries = 2,
): Promise<
  | { ok: true; buf: Buffer; mimeType: string; statusCode: number }
  | { ok: false; error: string; statusCode: number | null }
> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: {
          "User-Agent": "TuneXMusicPlatform/2.0 (https://tunex.app; admin@tunex.app)",
          Accept: "image/jpeg,image/png,image/webp,image/*;q=0.8",
        },
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timer);

      if (res.ok) {
        const mimeType = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
        if (!mimeType.startsWith("image/") || mimeType.includes("svg")) {
          return {
            ok: false,
            statusCode: res.status,
            error: `Invalid MIME type: ${mimeType || "unknown"}`,
          };
        }
        const buf = Buffer.from(await res.arrayBuffer());
        return { ok: true, buf, mimeType, statusCode: res.status };
      }

      const transient = res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504;
      if (transient && attempt < retries) {
        const ra = Number(res.headers.get("retry-after") || "0");
        const delayMs =
          Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 6000) : 1500 * (attempt + 1);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      return { ok: false, statusCode: res.status, error: `HTTP ${res.status}` };
    } catch (err) {
      clearTimeout(timer);
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
        continue;
      }
      return {
        ok: false,
        statusCode: null,
        error: err instanceof Error ? err.message : "Network error",
      };
    }
  }
  return { ok: false, statusCode: null, error: "Exhausted retries" };
}

export async function uploadImageUrlToCloudinaryUnsigned(options: {
  sourceUrl: string;
  folder: string;
  slot: ImageSlot;
}): Promise<{
  success: boolean;
  secureUrl?: string;
  rawSecureUrl?: string;
  publicId?: string;
  width?: number;
  height?: number;
  sourceWidth?: number;
  sourceHeight?: number;
  bytes?: number;
  format?: string;
  sha256?: string;
  dhash?: string | null;
  error?: string;
}> {
  const cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ||
    process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();

  if (!cloudName || !uploadPreset) {
    return { success: false, error: "Cloudinary cloud_name or upload_preset missing" };
  }

  if (isBlockedImageSourceUrl(options.sourceUrl)) {
    return { success: false, error: "Blocked or invalid image URL" };
  }

  const dl = await fetchImageBufferWithRetry(options.sourceUrl, 20000, 2);
  if (!dl.ok) {
    return { success: false, error: dl.error };
  }

  const minBytes = options.slot === "photo_url" ? 3072 : 15360;
  if (dl.buf.length < minBytes) {
    return {
      success: false,
      error: `Image too small or blank placeholder (${dl.buf.length} bytes)`,
    };
  }
  if (dl.buf.length > 9_800_000) {
    return {
      success: false,
      error: `File size exceeds 10MB Cloudinary limit (${dl.buf.length} bytes)`,
    };
  }

  const dims = parseImageDimensionsFromBuffer(dl.buf);
  const sha256 = crypto.createHash("sha256").update(dl.buf).digest("hex");
  const fit = doesImageFitSlot(options.slot, dims?.width ?? null, dims?.height ?? null);
  if (!fit.valid) {
    return { success: false, error: fit.reason };
  }

  const mime = dl.mimeType || "image/jpeg";
  const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
  const blob = new Blob([new Uint8Array(dl.buf)], { type: mime });
  const fd = new FormData();
  fd.append("file", blob, `${options.slot}.${ext}`);
  fd.append("upload_preset", uploadPreset);
  fd.append("folder", options.folder);

  const upRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: fd,
  });
  const data = (await upRes.json().catch(() => null)) as
    | {
        secure_url?: string;
        public_id?: string;
        width?: number;
        height?: number;
        bytes?: number;
        format?: string;
        error?: { message?: string };
      }
    | null;

  if (!upRes.ok || !data?.secure_url || !data?.public_id) {
    return {
      success: false,
      error: data?.error?.message || `Cloudinary upload HTTP ${upRes.status}`,
    };
  }

  const sourceWidth = data.width ?? dims?.width;
  const sourceHeight = data.height ?? dims?.height;
  const cldFit = doesImageFitSlot(options.slot, sourceWidth ?? null, sourceHeight ?? null);
  if (!cldFit.valid) {
    return { success: false, error: cldFit.reason };
  }

  const deliveryUrl = buildCloudinaryResponsiveImageUrl(
    cloudName,
    data.public_id,
    data.format || ext,
    options.slot,
  );

  // Verify raw Cloudinary asset exists AND transformed 16:9 delivery URL loads cleanly + compute dHash & blank variance
  const [rawHead, deliveryProbe, dhashStats] = await Promise.all([
    fetch(data.secure_url, { method: "HEAD", cache: "no-store" })
      .then((r) => r.ok)
      .catch(() => false),
    fetchAndProbeImage(deliveryUrl, { timeoutMs: 10000 }),
    fetchCloudinaryDHashStats(deliveryUrl),
  ]);

  if (!rawHead) {
    return { success: false, error: "Uploaded Cloudinary asset failed HTTP existence verification" };
  }
  if (!deliveryProbe.ok) {
    return {
      success: false,
      error: `Transformed Cloudinary URL failed verification: ${deliveryProbe.error || "unknown"}`,
    };
  }
  if (dhashStats?.isFlatBlank) {
    return {
      success: false,
      error: "Rejected flat/solid-color blank placeholder image",
    };
  }

  return {
    success: true,
    secureUrl: deliveryUrl,
    rawSecureUrl: data.secure_url,
    publicId: data.public_id,
    width: deliveryProbe.width ?? (options.slot === "photo_url" ? 900 : 1600),
    height: deliveryProbe.height ?? (options.slot === "photo_url" ? 900 : 900),
    sourceWidth,
    sourceHeight,
    bytes: deliveryProbe.bytes || data.bytes,
    format: data.format || ext,
    sha256,
    dhash: dhashStats?.dhash ?? null,
  };
}
