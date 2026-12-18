export const AUDIO_LAB_FREQUENCIES = [
  31,
  62,
  125,
  250,
  500,
  1000,
  2000,
  4000,
  8000,
  16000,
] as const;

export const AUDIO_LAB_20_FREQUENCIES = [
  31,
  44,
  62,
  88,
  125,
  177,
  250,
  355,
  500,
  710,
  1000,
  1400,
  2000,
  2800,
  4000,
  5600,
  8000,
  11200,
  16000,
  19000,
] as const;

export type AudioLabFrequency = (typeof AUDIO_LAB_FREQUENCIES)[number];
export type AudioLab20Frequency = (typeof AUDIO_LAB_20_FREQUENCIES)[number];
export type EqBandMode = "10-band" | "20-band";

export const AUDIO_LAB_BAND_LABELS: Record<AudioLabFrequency, { label: string; tag: string }> = {
  31: { label: "31 Hz", tag: "Sub-Bass" },
  62: { label: "62 Hz", tag: "Bass" },
  125: { label: "125 Hz", tag: "Upper Bass" },
  250: { label: "250 Hz", tag: "Low Mid" },
  500: { label: "500 Hz", tag: "Mid" },
  1000: { label: "1 kHz", tag: "Mid Presence" },
  2000: { label: "2 kHz", tag: "Upper Mid" },
  4000: { label: "4 kHz", tag: "Presence" },
  8000: { label: "8 kHz", tag: "Brilliance" },
  16000: { label: "16 kHz", tag: "Air" },
};

export function formatFrequencyLabel(freq: number): string {
  return freq >= 1000 ? `${Number((freq / 1000).toFixed(1))}k` : `${freq}`;
}

export const MIN_EQ_GAIN = -12;
export const MAX_EQ_GAIN = 12;
export const MIN_PREAMP_GAIN = -12;
export const MAX_PREAMP_GAIN = 12;

export type AudioLabPresetKey =
  | "balanced"
  | "bass_boost"
  | "vocal_clarity"
  | "acoustic"
  | "electronic"
  | "classical"
  | "custom";

export type TenBandArray = [number, number, number, number, number, number, number, number, number, number];
export type TwentyBandArray = number[];

export interface AudioStudioEffects {
  eqMode: EqBandMode;
  bassBoostDb: number;       // 0 .. 12 dB
  trebleBoostDb: number;     // 0 .. 12 dB
  vocalEnhanceDb: number;    // -6 .. 10 dB
  spatial3DEnabled: boolean; // Haas crossfeed spatializer
  stereoPan: number;         // -1 .. 1 (L/R balance)
  volumeNormalization: boolean; // DynamicsCompressor limiter/normalizer
  preferredQuality: "auto" | "high" | "standard";
}

export interface AudioLabPreset {
  key: AudioLabPresetKey;
  name: string;
  description: string;
  bands: TenBandArray;
  preamp: number;
}

export interface AudioLabProfile {
  id: string;
  name: string;
  bands: TenBandArray;
  preamp: number;
  isPreset?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AudioLabEngineStatus {
  available: boolean;
  active: boolean;
  reason?: string;
  contextState?: AudioContextState | "unsupported" | null;
  usingFallback?: boolean;
}
