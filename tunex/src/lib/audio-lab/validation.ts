import {
  AudioLabProfile,
  TenBandArray,
} from "@/types/audio-lab";
import { clampGain, clampPreamp } from "./presets";

export interface ValidationResult<T> {
  isValid: boolean;
  errors: string[];
  sanitized?: T;
}

export function validateProfileName(name: unknown): { isValid: boolean; sanitized: string; error?: string } {
  if (typeof name !== "string") {
    return { isValid: false, sanitized: "Custom Profile", error: "Name must be a string." };
  }
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return { isValid: false, sanitized: "Custom Profile", error: "Profile name cannot be empty." };
  }
  if (trimmed.length > 40) {
    return { isValid: false, sanitized: trimmed.slice(0, 40), error: "Profile name cannot exceed 40 characters." };
  }
  return { isValid: true, sanitized: trimmed };
}

export function validateBands(bands: unknown): {
  isValid: boolean;
  sanitized: TenBandArray;
  errors: string[];
} {
  const errors: string[] = [];
  const defaultBands: TenBandArray = [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ];

  if (!Array.isArray(bands)) {
    return { isValid: false, sanitized: defaultBands, errors: ["Bands must be an array."] };
  }

  if (bands.length !== 10) {
    errors.push(`Expected 10 frequency bands, received ${bands.length}.`);
  }

  const sanitized = defaultBands.slice() as TenBandArray;

  for (let i = 0; i < 10; i++) {
    const rawVal = bands[i];
    const num = Number(rawVal);
    if (!Number.isFinite(num)) {
      errors.push(`Band ${i} has invalid gain.`);
      sanitized[i] = 0;
    } else {
      sanitized[i] = clampGain(num);
    }
  }

  return {
    isValid: errors.length === 0,
    sanitized,
    errors,
  };
}

export function validatePreamp(preamp: unknown): { isValid: boolean; sanitized: number; error?: string } {
  const num = Number(preamp);
  if (!Number.isFinite(num)) {
    return { isValid: false, sanitized: 0, error: "Preamp must be a valid number." };
  }
  const clamped = clampPreamp(num);
  return { isValid: true, sanitized: clamped };
}

export function validateAudioLabProfile(input: unknown): ValidationResult<AudioLabProfile> {
  const errors: string[] = [];
  if (!input || typeof input !== "object") {
    return { isValid: false, errors: ["Input must be an object."] };
  }

  const raw = input as Record<string, unknown>;
  const nameVal = validateProfileName(raw.name);
  if (!nameVal.isValid && nameVal.error) {
    errors.push(nameVal.error);
  }

  const bandsVal = validateBands(raw.bands);
  if (!bandsVal.isValid) {
    errors.push(...bandsVal.errors);
  }

  const preampVal = validatePreamp(raw.preamp);
  if (!preampVal.isValid && preampVal.error) {
    errors.push(preampVal.error);
  }

  const id =
    typeof raw.id === "string" && raw.id.trim().length > 0
      ? raw.id.trim().slice(0, 64)
      : `profile_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const sanitized: AudioLabProfile = {
    id,
    name: nameVal.sanitized,
    bands: bandsVal.sanitized,
    preamp: preampVal.sanitized,
    isPreset: Boolean(raw.isPreset),
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return {
    isValid: errors.length === 0,
    errors,
    sanitized,
  };
}
