import {
  AudioLabPreset,
  AudioLabPresetKey,
  MIN_EQ_GAIN,
  MAX_EQ_GAIN,
  MIN_PREAMP_GAIN,
  MAX_PREAMP_GAIN,
} from "@/types/audio-lab";

export const AUDIO_LAB_PRESETS: Record<AudioLabPresetKey, AudioLabPreset> = {
  balanced: {
    key: "balanced",
    name: "Balanced",
    description: "Neutral reference frequency curve across all 10 bands with zero acoustic coloration.",
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    preamp: 0,
  },
  bass_boost: {
    key: "bass_boost",
    name: "Bass Boost",
    description: "Emphasizes sub-bass and low frequencies with calibrated preamp attenuation to prevent clipping.",
    bands: [5.5, 5.0, 4.0, 2.0, 0, 0, 0, 1.0, 2.0, 2.5],
    preamp: -2.0,
  },
  vocal_clarity: {
    key: "vocal_clarity",
    name: "Vocal Clarity",
    description: "Accentuates mid-range speech and vocal presence for articulated lyric intelligibility.",
    bands: [-2.0, -1.5, 0, 1.5, 3.5, 4.0, 3.0, 1.5, 0.5, 0],
    preamp: -1.0,
  },
  acoustic: {
    key: "acoustic",
    name: "Acoustic",
    description: "Warm body and detailed upper-harmonic presence tailored for acoustic instrumentation.",
    bands: [1.5, 2.0, 1.0, 0, 1.0, 2.0, 3.0, 3.5, 2.5, 1.5],
    preamp: -1.0,
  },
  electronic: {
    key: "electronic",
    name: "Electronic",
    description: "Deep low-end punch combined with crisp treble response for electronic music arrangements.",
    bands: [5.0, 4.5, 2.0, 0, -1.0, 1.5, 2.0, 3.5, 4.5, 4.0],
    preamp: -2.5,
  },
  classical: {
    key: "classical",
    name: "Classical",
    description: "Smooth orchestral balance with natural warmth and delicate concert-hall high frequencies.",
    bands: [2.5, 2.0, 1.5, 0, 0, 0, 1.0, 2.0, 2.5, 3.0],
    preamp: -1.0,
  },
  custom: {
    key: "custom",
    name: "Custom",
    description: "Tailored multi-band frequency gains and preamp configured by the user.",
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    preamp: 0,
  },
};

export function clampGain(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round(value * 10) / 10;
  return Math.min(MAX_EQ_GAIN, Math.max(MIN_EQ_GAIN, rounded));
}

export function clampPreamp(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round(value * 10) / 10;
  return Math.min(MAX_PREAMP_GAIN, Math.max(MIN_PREAMP_GAIN, rounded));
}

export function areBandsMatchingPreset(
  bands: number[],
  preamp: number,
  presetKey: AudioLabPresetKey
): boolean {
  if (presetKey === "custom") return false;
  const preset = AUDIO_LAB_PRESETS[presetKey];
  if (!preset) return false;
  if (Math.abs(preamp - preset.preamp) > 0.05) return false;
  if (bands.length !== 10) return false;
  for (let i = 0; i < 10; i++) {
    if (Math.abs(bands[i] - preset.bands[i]) > 0.05) {
      return false;
    }
  }
  return true;
}

export function detectMatchingPreset(
  bands: number[],
  preamp: number
): AudioLabPresetKey {
  const keys: AudioLabPresetKey[] = [
    "balanced",
    "bass_boost",
    "vocal_clarity",
    "acoustic",
    "electronic",
    "classical",
  ];
  for (const key of keys) {
    if (areBandsMatchingPreset(bands, preamp, key)) {
      return key;
    }
  }
  return "custom";
}

export function calculateSafeHeadroomPreamp(bands: number[]): number {
  if (!Array.isArray(bands) || bands.length === 0) return 0;
  const maxPositive = Math.max(0, ...bands);
  if (maxPositive <= 0) return 0;
  // Attenuate preamp proportional to highest positive gain to protect from clipping
  const recommendedAttenuation = -Math.min(6, maxPositive * 0.4);
  return clampPreamp(recommendedAttenuation);
}

