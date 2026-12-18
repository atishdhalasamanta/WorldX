export type SonicCanvasMode =
  | "neon-pulse"
  | "aurora"
  | "cosmic-waves"
  | "spectrum-ring"
  | "minimal-motion";

export type GlowIntensity = "subtle" | "balanced" | "vibrant";

export type MotionSpeed = "relaxed" | "normal" | "energetic";

export interface SonicCanvasSettings {
  mode: SonicCanvasMode;
  sensitivity: number; // 0.5 to 2.0 (default 1.0)
  glowIntensity: GlowIntensity; // 'subtle' | 'balanced' | 'vibrant'
  particlesEnabled: boolean;
  motionSpeed: MotionSpeed;
  reduceMotion: boolean;
  accentColor: string; // Hex color for custom tint
}

export interface SonicCanvasAudioMetrics {
  frequencyData: Uint8Array;
  timeDomainData: Uint8Array;
  bassEnergy: number; // 0 to 1
  midEnergy: number; // 0 to 1
  trebleEnergy: number; // 0 to 1
  overallEnergy: number; // 0 to 1
  isRealAudio: boolean; // True if audio context FFT has non-zero data
  isFallback: boolean; // True if synthetic fallback rhythm is driving visuals
}

export const DEFAULT_SONIC_CANVAS_SETTINGS: SonicCanvasSettings = {
  mode: "neon-pulse",
  sensitivity: 1.0,
  glowIntensity: "balanced",
  particlesEnabled: true,
  motionSpeed: "normal",
  reduceMotion: false,
  accentColor: "#06b6d4",
};

export interface SonicCanvasPreset {
  id: string;
  name: string;
  description: string;
  badge: string;
  settings: Partial<SonicCanvasSettings>;
}

export const SONIC_CANVAS_PRESETS: SonicCanvasPreset[] = [
  {
    id: "cyberpunk-neon",
    name: "Cyberpunk Neon",
    description: "High-octane equalizer bars with electric cyan and magenta bloom.",
    badge: "NEON",
    settings: {
      mode: "neon-pulse",
      sensitivity: 1.25,
      glowIntensity: "vibrant",
      particlesEnabled: true,
      motionSpeed: "energetic",
      accentColor: "#06b6d4",
    },
  },
  {
    id: "northern-lights",
    name: "Northern Lights",
    description: "Silky flowing aurora ribbons that undulate with vocal and synth harmonics.",
    badge: "AURORA",
    settings: {
      mode: "aurora",
      sensitivity: 1.0,
      glowIntensity: "vibrant",
      particlesEnabled: true,
      motionSpeed: "normal",
      accentColor: "#8b5cf6",
    },
  },
  {
    id: "cosmic-voyage",
    name: "Cosmic Voyage",
    description: "Pulsing gravity ripples with an orbiting particle starfield.",
    badge: "COSMIC",
    settings: {
      mode: "cosmic-waves",
      sensitivity: 1.2,
      glowIntensity: "balanced",
      particlesEnabled: true,
      motionSpeed: "normal",
      accentColor: "#d946ef",
    },
  },
  {
    id: "solar-halo",
    name: "Solar Halo",
    description: "Radial circular frequency crown framing the centerpiece artwork.",
    badge: "RING",
    settings: {
      mode: "spectrum-ring",
      sensitivity: 1.1,
      glowIntensity: "vibrant",
      particlesEnabled: false,
      motionSpeed: "normal",
      accentColor: "#3b82f6",
    },
  },
  {
    id: "zen-minimal",
    name: "Zen Minimal",
    description: "Understated breathing Lissajous geometry for distraction-free listening.",
    badge: "ZEN",
    settings: {
      mode: "minimal-motion",
      sensitivity: 0.8,
      glowIntensity: "subtle",
      particlesEnabled: false,
      motionSpeed: "relaxed",
      accentColor: "#a855f7",
    },
  },
];

export const DEFAULT_SETTINGS = DEFAULT_SONIC_CANVAS_SETTINGS;
export const PRESETS = SONIC_CANVAS_PRESETS;

export function getGlowMultiplier(glow: GlowIntensity): number {
  switch (glow) {
    case "subtle":
      return 0.35;
    case "balanced":
      return 0.7;
    case "vibrant":
      return 1.0;
    default:
      return 0.7;
  }
}

export function getMotionMultiplier(speed: MotionSpeed): number {
  switch (speed) {
    case "relaxed":
      return 0.6;
    case "normal":
      return 1.0;
    case "energetic":
      return 1.5;
    default:
      return 1.0;
  }
}

