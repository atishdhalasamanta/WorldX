import type { TuneXTheme } from "./types";
import { createDefaultTuneXTheme } from "./types";
import { generateSmartMix } from "./resolver";
import { generateRandomTheme, isValidColor, mixColors } from "./color-generator";

export interface MixColorThemeInput {
  mode: "solid" | "gradient" | "mix";
  primary?: string;
  secondary?: string;
  accent?: string;
  background?: string;
  surface?: string;
  card?: string;
  text?: string;
  mutedText?: string;
  border?: string;
  glow?: string;
  button?: string;
  buttonText?: string;
  hover?: string;
  active?: string;
  progress?: string;
  gradientType?: "linear" | "radial" | "conic";
  gradientAngle?: number;
  gradientColors?: string[];
  presetId?: string | null;
}

export function createDefaultTheme(): TuneXTheme {
  return createDefaultTuneXTheme();
}

export function normalizeTheme(input: unknown): TuneXTheme {
  if (!input || typeof input !== "object") {
    return createDefaultTheme();
  }

  const raw = input as Record<string, unknown>;

  if (raw.version !== 2 || typeof raw.mode !== "string") {
    const fallback = createDefaultTheme();
    if (typeof raw.primary === "string" && isValidColor(raw.primary)) {
      return generateSmartMix(raw.primary);
    }
    return fallback;
  }

  const base = createDefaultTheme();

  const theme: TuneXTheme = {
    ...base,
    version: 2,
    mode: raw.mode as TuneXTheme["mode"],
    primary: typeof raw.primary === "string" && isValidColor(raw.primary) ? raw.primary : base.primary,
    secondary: typeof raw.secondary === "string" && isValidColor(raw.secondary) ? raw.secondary : base.secondary,
    accent: typeof raw.accent === "string" && isValidColor(raw.accent) ? raw.accent : base.accent,
    background: typeof raw.background === "string" && isValidColor(raw.background) ? raw.background : base.background,
    surface: typeof raw.surface === "string" && isValidColor(raw.surface) ? raw.surface : base.surface,
    card: typeof raw.card === "string" && isValidColor(raw.card) ? raw.card : base.card,
    text: typeof raw.text === "string" && isValidColor(raw.text) ? raw.text : base.text,
    mutedText: typeof raw.mutedText === "string" && isValidColor(raw.mutedText) ? raw.mutedText : base.mutedText,
    border: typeof raw.border === "string" && isValidColor(raw.border) ? raw.border : base.border,
    glow: typeof raw.glow === "string" && isValidColor(raw.glow) ? raw.glow : base.glow,
    button: typeof raw.button === "string" && isValidColor(raw.button) ? raw.button : base.button,
    buttonText: typeof raw.buttonText === "string" && isValidColor(raw.buttonText) ? raw.buttonText : base.buttonText,
    hover: typeof raw.hover === "string" && isValidColor(raw.hover) ? raw.hover : base.hover,
    active: typeof raw.active === "string" && isValidColor(raw.active) ? raw.active : base.active,
    progress: typeof raw.progress === "string" && isValidColor(raw.progress) ? raw.progress : base.progress,
    gradient: raw.gradient && typeof raw.gradient === "object" ? (raw.gradient as TuneXTheme["gradient"]) : undefined,
  };

  return theme;
}

export function validateTheme(theme: unknown): boolean {
  if (!theme || typeof theme !== "object") return false;
  const t = theme as Record<string, unknown>;
  if (t.version !== 2) return false;
  const requiredFields = [
    "primary",
    "secondary",
    "accent",
    "background",
    "surface",
    "card",
    "text",
    "mutedText",
    "border",
    "glow",
    "button",
    "buttonText",
    "hover",
    "active",
    "progress",
  ];
  for (const field of requiredFields) {
    if (typeof t[field] !== "string") return false;
  }
  return true;
}

export function getThemeCSS(theme: TuneXTheme): string {
  const vars: Record<string, string> = {};
  const varsList = [
    ["--tunex-primary", theme.primary],
    ["--tunex-secondary", theme.secondary],
    ["--tunex-accent", theme.accent],
    ["--tunex-background", theme.background],
    ["--tunex-surface", theme.surface],
    ["--tunex-card", theme.card],
    ["--tunex-text", theme.text],
    ["--tunex-muted-text", theme.mutedText],
    ["--tunex-border", theme.border],
    ["--tunex-glow", theme.glow],
    ["--tunex-button", theme.button],
    ["--tunex-button-text", theme.buttonText],
    ["--tunex-hover", theme.hover],
    ["--tunex-active", theme.active],
    ["--tunex-progress", theme.progress],
  ];

  for (const [key, value] of varsList) {
    vars[key] = value;
  }

  if (theme.gradient) {
    const g = theme.gradient;
    if (g.type === "linear") {
      const stops = g.stops.map((s) => `${s.color} ${s.position}%`).join(", ");
      vars["--tunex-gradient"] = `linear-gradient(${g.angle ?? 135}deg, ${stops})`;
    } else if (g.type === "radial") {
      const stops = g.stops.map((s) => `${s.color} ${s.position}%`).join(", ");
      vars["--tunex-gradient"] = `radial-gradient(circle, ${stops})`;
    } else if (g.type === "conic") {
      const stops = g.stops.map((s) => `${s.color} ${s.position}%`).join(", ");
      vars["--tunex-gradient"] = `conic-gradient(from ${g.angle ?? 0}deg, ${stops})`;
    }
  }

  return Object.entries(vars)
    .map(([key, value]) => `${key}: ${value};`)
    .join("\n");
}

export function getGradientCSS(theme: TuneXTheme): string {
  if (!theme.gradient) {
    return `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`;
  }
  const g = theme.gradient;
  const stops = g.stops.map((s) => `${s.color} ${s.position}%`).join(", ");
  if (g.type === "radial") {
    return `radial-gradient(circle, ${stops})`;
  }
  if (g.type === "conic") {
    return `conic-gradient(from ${g.angle ?? 0}deg, ${stops})`;
  }
  return `linear-gradient(${g.angle ?? 135}deg, ${stops})`;
}

export function getContrastText(theme: TuneXTheme): string {
  const rgb = theme.background.replace("#", "");
  const r = parseInt(rgb.slice(0, 2), 16);
  const g = parseInt(rgb.slice(2, 4), 16);
  const b = parseInt(rgb.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (luminance > 0.5) {
    return "#0f172a";
  }
  return "#f8fafc";
}

export function getHoverColor(theme: TuneXTheme): string {
  return theme.hover || theme.glow || theme.primary;
}

export function getGlowStyle(theme: TuneXTheme): string {
  return `0 0 20px ${theme.glow}, 0 0 40px ${theme.glow}`;
}

export function getBorderStyle(theme: TuneXTheme): string {
  return `1px solid ${theme.border}`;
}

export function getThemeVariables(theme: TuneXTheme): Record<string, string> {
  return {
    "--tunex-primary": theme.primary,
    "--tunex-secondary": theme.secondary,
    "--tunex-accent": theme.accent,
    "--tunex-background": theme.background,
    "--tunex-surface": theme.surface,
    "--tunex-surface-elevated": theme.card,
    "--tunex-card": theme.card,
    "--tunex-text": theme.text,
    "--tunex-text-secondary": theme.mutedText,
    "--tunex-muted-text": theme.mutedText,
    "--tunex-border": theme.border,
    "--tunex-glow": theme.glow,
    "--tunex-button": theme.button,
    "--tunex-button-text": theme.buttonText,
    "--tunex-hover": theme.hover,
    "--tunex-active": theme.active,
    "--tunex-selected": theme.active,
    "--tunex-focus": theme.primary,
    "--tunex-progress": theme.progress,
    "--tunex-secondary-text": theme.mutedText,
    "--tunex-visualizer": theme.primary,
    "--tunex-divider": theme.border,
    "--tunex-icon": theme.text,
    "--tunex-overlay": "rgba(0,0,0,0.6)",
    "--tunex-success": "#10b981",
    "--tunex-warning": "#f59e0b",
    "--tunex-error": "#ef4444",
    "--tunex-info": "#3b82f6",
    "--tunex-inverse-text": theme.background,
    "--tunex-gradient": `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
  };
}

export function applyMixColorTheme(input: MixColorThemeInput): TuneXTheme {
  const base = createDefaultTheme();

  if (input.mode === "mix" && input.gradientColors && input.gradientColors.length >= 2) {
    const mixed = mixColors(input.gradientColors[0], input.gradientColors[1], 0.5);
    const theme = generateSmartMix(mixed);
    theme.mode = "mix";
    theme.gradient = {
      type: input.gradientType || "linear",
      angle: input.gradientAngle || 135,
      stops: input.gradientColors.map((color, index) => ({
        id: `stop-${index}`,
        color,
        position: Math.round((index / (input.gradientColors!.length - 1)) * 100),
        opacity: 100,
      })),
    };
    return theme;
  }

  if (input.mode === "gradient" && input.gradientColors && input.gradientColors.length >= 2) {
    const firstColor = input.gradientColors[0];
    const theme = generateSmartMix(firstColor);
    theme.mode = "gradient";
    theme.gradient = {
      type: input.gradientType || "linear",
      angle: input.gradientAngle || 135,
      stops: input.gradientColors.map((color, index) => ({
        id: `stop-${index}`,
        color,
        position: Math.round((index / (input.gradientColors!.length - 1)) * 100),
        opacity: 100,
      })),
    };
    return theme;
  }

  if (input.mode === "solid" && input.primary) {
    return generateSmartMix(input.primary);
  }

  const random = generateRandomTheme();
  return {
    ...base,
    ...random,
    mode: input.mode || "smart",
  };
}
