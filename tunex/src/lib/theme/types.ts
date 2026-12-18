export type ThemeMode = "solid" | "gradient" | "mix" | "smart";

export interface ThemeGradientStop {
  id: string;
  color: string;
  position: number;
  opacity: number;
}

export interface ThemeGradient {
  type: "linear" | "radial" | "conic";
  angle?: number;
  stops: ThemeGradientStop[];
}

export interface TuneXTheme {
  version: 2;
  mode: ThemeMode;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  card: string;
  text: string;
  mutedText: string;
  border: string;
  glow: string;
  button: string;
  buttonText: string;
  hover: string;
  active: string;
  progress: string;
  gradient?: ThemeGradient;
}

export interface ThemeLayer {
  key: keyof TuneXTheme;
  label: string;
  cssVar: string;
}

export const THEME_LAYERS: ThemeLayer[] = [
  { key: "primary", label: "Primary", cssVar: "--tunex-primary" },
  { key: "secondary", label: "Secondary", cssVar: "--tunex-secondary" },
  { key: "accent", label: "Accent", cssVar: "--tunex-accent" },
  { key: "background", label: "Background", cssVar: "--tunex-background" },
  { key: "surface", label: "Surface", cssVar: "--tunex-surface" },
  { key: "card", label: "Card", cssVar: "--tunex-card" },
  { key: "text", label: "Text", cssVar: "--tunex-text" },
  { key: "mutedText", label: "Muted Text", cssVar: "--tunex-muted-text" },
  { key: "border", label: "Border", cssVar: "--tunex-border" },
  { key: "glow", label: "Glow", cssVar: "--tunex-glow" },
  { key: "button", label: "Button", cssVar: "--tunex-button" },
  { key: "buttonText", label: "Button Text", cssVar: "--tunex-button-text" },
  { key: "hover", label: "Hover", cssVar: "--tunex-hover" },
  { key: "active", label: "Active", cssVar: "--tunex-active" },
  { key: "progress", label: "Progress", cssVar: "--tunex-progress" },
];

export const DEFAULT_TUNE_X_THEME: TuneXTheme = {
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

export function createDefaultTuneXTheme(): TuneXTheme {
  return JSON.parse(JSON.stringify(DEFAULT_TUNE_X_THEME));
}

export function isTuneXTheme(value: unknown): value is TuneXTheme {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  if (obj.version !== 2) return false;
  if (obj.mode !== "solid" && obj.mode !== "gradient" && obj.mode !== "mix" && obj.mode !== "smart") return false;
  const requiredKeys: Array<keyof TuneXTheme> = [
    "primary", "secondary", "accent", "background", "surface", "card",
    "text", "mutedText", "border", "glow", "button", "buttonText",
    "hover", "active", "progress",
  ];
  for (const key of requiredKeys) {
    if (typeof obj[key] !== "string") return false;
  }
  if (obj.gradient !== undefined) {
    const g = obj.gradient as Record<string, unknown> | undefined;
    if (!g || typeof g !== "object") return false;
    if (g.type !== "linear" && g.type !== "radial" && g.type !== "conic") return false;
    if (!Array.isArray(g.stops)) return false;
    if ((g.stops as unknown[]).length < 2) return false;
    for (const stop of g.stops as unknown[]) {
      if (!stop || typeof stop !== "object") return false;
      const s = stop as Record<string, unknown>;
      if (typeof s.color !== "string") return false;
      if (typeof s.position !== "number") return false;
      if (typeof s.opacity !== "number") return false;
    }
  }
  return true;
}
