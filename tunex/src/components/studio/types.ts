export interface ColorTokens {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  card: string;
  text: string;
  textSecondary: string;
  muted: string;
  border: string;
  button: string;
  buttonText: string;
  hover: string;
  active: string;
  selected: string;
  focus: string;
  glow: string;
  progress: string;
  visualizer: string;
  divider: string;
  icon: string;
  overlay?: string;
  success?: string;
  warning?: string;
  error?: string;
  info?: string;
  inverseText?: string;
}

export interface GradientStop {
  id?: string;
  color: string;
  position: number;
  opacity?: number;
  alpha?: number;
}

export interface GradientDefinition {
  type: "linear" | "radial" | "conic";
  angle?: number;
  center?: { x: number; y: number };
  stops: GradientStop[];
  interpolation: "rgb" | "hsl" | "hsv" | "lab" | "lch" | "oklab" | "oklch";
}

export interface BlendSettings {
  mode: "normal" | "multiply" | "screen" | "overlay" | "soft-light" | "hard-light" | "difference" | "exclusion" | "darken" | "lighten";
  opacity: number;
}

export interface HarmonyResult {
  name: string;
  colors: string[];
}

export interface AppearanceDraft {
  tokens: ColorTokens;
  gradient: GradientDefinition | null;
  blend: BlendSettings;
  harmony: HarmonyResult | null;
  snapshotName?: string;
}

export const DEFAULT_COLOR_TOKENS: ColorTokens = {
  primary: "#8b5cf6",
  secondary: "#06B6D4",
  accent: "#d946ef",
  background: "#050510",
  surface: "#0f0f23",
  surfaceElevated: "#17213B",
  card: "#17213B",
  text: "#e9d5ff",
  textSecondary: "#8B5CF6",
  muted: "#8291AA",
  border: "#6366F1",
  button: "#d946ef",
  buttonText: "#050510",
  hover: "#1e1e3a",
  active: "#263451",
  selected: "#6366F1",
  focus: "#06B6D4",
  glow: "#d946ef",
  progress: "#06B6D4",
  visualizer: "#06B6D4",
  divider: "#6366F1",
  icon: "#8B5CF6",
  overlay: "rgba(0,0,0,0.6)",
  success: "#10b981",
  warning: "#f59e0b",
  error: "#ef4444",
  info: "#3b82f6",
  inverseText: "#050510",
};

export const DEFAULT_APPEARANCE_DRAFT: AppearanceDraft = {
  tokens: DEFAULT_COLOR_TOKENS,
  gradient: null,
  blend: { mode: "normal", opacity: 1 },
  harmony: null,
};

export function appearanceDraftToTuneXTheme(draft: AppearanceDraft): Record<string, unknown> {
  const tokens = draft.tokens;
  const theme: Record<string, unknown> = {
    version: 2,
    mode: draft.gradient ? "gradient" : "smart",
    primary: tokens.primary,
    secondary: tokens.secondary,
    accent: tokens.accent,
    background: tokens.background,
    surface: tokens.surface,
    card: tokens.card,
    text: tokens.text,
    mutedText: tokens.muted,
    border: tokens.border,
    glow: tokens.glow,
    button: tokens.button,
    buttonText: tokens.buttonText,
    hover: tokens.hover,
    active: tokens.active,
    progress: tokens.progress,
  };

  if (draft.gradient) {
    theme.gradient = {
      type: draft.gradient.type,
      angle: draft.gradient.angle,
      stops: draft.gradient.stops.map((s, idx) => ({
        id: `stop-${idx}`,
        color: s.color,
        position: s.position,
        opacity: s.alpha ?? 1,
      })),
    };
  }

  return theme;
}
