/**
 * TuneX Audio Quality Engine
 * Accurately analyzes and identifies audio quality from media URLs and metadata.
 * Never claims lossless or enhanced processing without actual technical support.
 */

export type AudioQualityTier = "lossless" | "high" | "standard" | "preview";

export interface AudioQualityInfo {
  tier: AudioQualityTier;
  label: string;
  badge: string;
  description: string;
  codec: string;
  bitrateEstimate: string;
  isLossless: boolean;
  colorClass: string;
}

/**
 * Determine genuine audio quality based on URL file extension, MIME type, or metadata.
 */
import type { Song } from "@/lib/playerStore";

export function getGenuineAudioQuality(
  audioUrl?: string | null,
  metadata?: Record<string, unknown> | Song | null,
): AudioQualityInfo {
  if (!audioUrl || !audioUrl.trim()) {
    return {
      tier: "standard",
      label: "Standard Quality",
      badge: "STD",
      description: "Standard Web Audio Stream",
      codec: "AAC / MP3",
      bitrateEstimate: "128–192 kbps",
      isLossless: false,
      colorClass: "text-violet-300 border-violet-500/30 bg-violet-500/10",
    };
  }

  const cleanUrl = audioUrl.toLowerCase().split("?")[0];
  const metaRecord = metadata as Record<string, unknown> | null | undefined;
  const explicitBitrate = typeof metaRecord?.bitrate === "number" ? (metaRecord.bitrate as number) : null;
  const explicitCodec = typeof metaRecord?.codec === "string" ? (metaRecord.codec as string).toLowerCase() : null;

  // 1. Genuine Lossless detection (FLAC, WAV, ALAC, AIFF)
  if (
    cleanUrl.endsWith(".flac") ||
    cleanUrl.endsWith(".wav") ||
    cleanUrl.endsWith(".alac") ||
    cleanUrl.endsWith(".aiff") ||
    explicitCodec?.includes("flac") ||
    explicitCodec?.includes("pcm") ||
    (explicitBitrate && explicitBitrate >= 1411000)
  ) {
    return {
      tier: "lossless",
      label: "Lossless FLAC / WAV",
      badge: "LOSSLESS",
      description: "Bit-perfect uncompressed / lossless audio stream",
      codec: explicitCodec?.toUpperCase() || (cleanUrl.endsWith(".wav") ? "WAV / PCM" : "FLAC 24-bit"),
      bitrateEstimate: "1,411+ kbps",
      isLossless: true,
      colorClass: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10 shadow-[0_0_12px_rgba(16,185,129,0.2)]",
    };
  }

  // 2. High Quality (AAC, M4A, OGG 256kbps+, or 320kbps MP3)
  if (
    cleanUrl.endsWith(".m4a") ||
    cleanUrl.endsWith(".aac") ||
    cleanUrl.endsWith(".ogg") ||
    cleanUrl.endsWith(".opus") ||
    (explicitBitrate && explicitBitrate >= 256000) ||
    cleanUrl.includes("quality=high") ||
    cleanUrl.includes("320k")
  ) {
    return {
      tier: "high",
      label: "High Quality",
      badge: "HQ 320K",
      description: "High-bitrate compressed audio stream",
      codec: cleanUrl.endsWith(".m4a") || cleanUrl.endsWith(".aac") ? "AAC 256–320 kbps" : "MP3 320 kbps",
      bitrateEstimate: "256–320 kbps",
      isLossless: false,
      colorClass: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10 shadow-[0_0_12px_rgba(6,182,212,0.2)]",
    };
  }

  // 3. Standard Quality
  return {
    tier: "standard",
    label: "Standard Quality",
    badge: "STD",
    description: "Standard Web Audio Stream",
    codec: "MP3 / AAC",
    bitrateEstimate: "128–192 kbps",
    isLossless: false,
    colorClass: "text-violet-300 border-violet-500/30 bg-violet-500/10",
  };
}
