import { THEME_LAYERS, isTuneXTheme, type TuneXTheme } from "./types";
import type { AdvancedColor } from "@/lib/color-types";

const SAFE_FALLBACK: TuneXTheme = {
  version: 2,
  mode: "smart",
  primary: "#6366f1",
  secondary: "#a855f7",
  accent: "#06B6D4",
  background: "#050510",
  surface: "#111A32",
  card: "#0f0520",
  text: "#f8fafc",
  mutedText: "#94a3b8",
  border: "rgba(139, 92, 246, 0.25)",
  glow: "rgba(99, 102, 241, 0.15)",
  button: "#6366f1",
  buttonText: "#ffffff",
  hover: "rgba(99, 102, 241, 0.15)",
  active: "rgba(6, 214, 223, 0.2)",
  progress: "#6366f1",
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{3,8}$/.test(clean)) return null;
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (clean.length === 6) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  if (clean.length === 8) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  return null;
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  h /= 360; s /= 100; l /= 100;
  let r: number, g: number, b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

function rgbToHex(r: number, g: number, b: number): string {
  return "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export function shiftHue(hex: string, degrees: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const newH = (h + degrees) % 360;
  const newRgb = hslToRgb(newH < 0 ? newH + 360 : newH, s, l);
  return rgbToHex(newRgb.r, newRgb.g, newRgb.b);
}

export function adjustLightness(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const newL = clamp(l + amount, 0, 100);
  const newRgb = hslToRgb(h, s, newL);
  return rgbToHex(newRgb.r, newRgb.g, newRgb.b);
}

export function withAlpha(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const a = clamp(alpha, 0, 1);
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`;
}

export function generateSmartMix(primary: string): TuneXTheme {
  const rgb = hexToRgb(primary);
  if (!rgb) return { ...SAFE_FALLBACK, primary };

  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const secondaryRgb = hslToRgb((h + 40) % 360, s, l);
  const secondary = rgbToHex(secondaryRgb.r, secondaryRgb.g, secondaryRgb.b);
  const accentRgb = hslToRgb((h + 180) % 360, clamp(s - 10, 0, 100), clamp(l + 15, 0, 100));
  const accent = rgbToHex(accentRgb.r, accentRgb.g, accentRgb.b);
  const backgroundRgb = hslToRgb(h, s * 0.3, clamp(l * 0.08, 0, 15));
  const background = rgbToHex(backgroundRgb.r, backgroundRgb.g, backgroundRgb.b);
  const surfaceRgb = hslToRgb(h, s * 0.4, clamp(l * 0.12, 0, 18));
  const surface = rgbToHex(surfaceRgb.r, surfaceRgb.g, surfaceRgb.b);
  const cardRgb = hslToRgb(h, s * 0.5, clamp(l * 0.16, 0, 22));
  const card = rgbToHex(cardRgb.r, cardRgb.g, cardRgb.b);
  const text = "#f8fafc";
  const mutedText = "#94a3b8";
  const border = withAlpha(primary, 0.25);
  const glow = withAlpha(primary, 0.15);
  const button = primary;
  const buttonText = "#ffffff";
  const hover = withAlpha(primary, 0.15);
  const active = withAlpha(accent, 0.2);
  const progress = primary;

  return {
    version: 2,
    mode: "smart",
    primary,
    secondary,
    accent,
    background,
    surface,
    card,
    text,
    mutedText,
    border,
    glow,
    button,
    buttonText,
    hover,
    active,
    progress,
  };
}

export function applyPreset(theme: TuneXTheme, preset: Partial<TuneXTheme>): TuneXTheme {
  return { ...theme, ...preset, version: 2 };
}

export function themeToCssVariables(theme: TuneXTheme): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const layer of THEME_LAYERS) {
    const value = theme[layer.key];
    if (typeof value === "string") {
      vars[layer.cssVar] = value;
    }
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
  return vars;
}

export function resolveTuneXTheme(input: unknown): TuneXTheme {
  if (isTuneXTheme(input)) {
    return input;
  }

  if (input && typeof input === "object" && "mode" in input && "value" in (input as Record<string, unknown>)) {
    const advanced = input as AdvancedColor;
    if (advanced.mode === "solid" && typeof advanced.value === "string") {
      const theme = generateSmartMix(advanced.value);
      theme.mode = "solid";
      theme.primary = advanced.value;
      theme.button = advanced.value;
      theme.progress = advanced.value;
      if (typeof advanced.opacity === "number") {
        theme.glow = withAlpha(advanced.value, advanced.opacity / 100);
        theme.border = withAlpha(advanced.value, advanced.opacity / 100);
      }
      return theme;
    }
    if (advanced.mode === "gradient" && advanced.gradient) {
      const g = advanced.gradient;
      const firstColor = g.stops[0]?.color || "#6366f1";
      const theme = generateSmartMix(firstColor);
      theme.mode = "gradient";
      theme.gradient = {
        type: g.type,
        angle: g.angle,
        stops: g.stops.map((s) => ({
          id: s.id,
          color: s.color,
          position: s.position,
          opacity: s.opacity,
        })),
      };
      return theme;
    }
    if (advanced.mode === "css" && typeof advanced.css === "string") {
      const theme = generateSmartMix("#6366f1");
      theme.mode = "solid";
      theme.primary = advanced.css;
      return theme;
    }
  }

  if (typeof input === "string") {
    const trimmed = input.trim().toLowerCase();
    const namedColorMap: Record<string, string> = {
      red: "#ef4444",
      rose: "#f43f5e",
      pink: "#ec4899",
      purple: "#a855f7",
      violet: "#8b5cf6",
      indigo: "#6366f1",
      blue: "#3b82f6",
      sky: "#0ea5e9",
      cyan: "#06b6d4",
      teal: "#14b8a6",
      emerald: "#10b981",
      green: "#22c55e",
      lime: "#84cc16",
      yellow: "#eab308",
      amber: "#f59e0b",
      orange: "#f97316",
      slate: "#64748b",
      gray: "#6b7280",
      zinc: "#71717a",
      neutral: "#737373",
      stone: "#78716c",
      black: "#000000",
      white: "#ffffff",
    };
    const mapped = namedColorMap[trimmed];
    if (mapped) {
      const theme = generateSmartMix(mapped);
      theme.mode = "solid";
      theme.primary = mapped;
      theme.button = mapped;
      theme.progress = mapped;
      return theme;
    }
    const rgb = hexToRgb(trimmed);
    if (rgb) {
      return generateSmartMix(trimmed);
    }
  }

  if (input && typeof input === "object" && "theme_color" in (input as Record<string, unknown>)) {
    return resolveTuneXTheme((input as Record<string, unknown>).theme_color);
  }

  return JSON.parse(JSON.stringify(SAFE_FALLBACK));
}

export function normalizeTuneXTheme(theme: unknown): TuneXTheme {
  return resolveTuneXTheme(theme);
}
