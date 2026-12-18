"use client";

export interface PersonalizationConfig {
  accentPreset: "cyber-indigo" | "neon-violet" | "aqua-pulse" | "hyper-sky" | "emerald-cyber";
  playerTheme: "midnight-glass" | "cyber-neon" | "minimal-matte" | "aurora-dynamic";
  miniPlayerStyle: "docked" | "floating-pill" | "compact";
  lyricsTheme: "karaoke-glow" | "studio-minimal" | "cyber-contrast" | "album-blur";
  layoutDensity: "comfortable" | "compact";
  dynamicAlbumBg: boolean;
  animatedBackgrounds: boolean;
  reducedMotion: boolean;
}

export const DEFAULT_PERSONALIZATION: PersonalizationConfig = {
  accentPreset: "cyber-indigo",
  playerTheme: "midnight-glass",
  miniPlayerStyle: "docked",
  lyricsTheme: "karaoke-glow",
  layoutDensity: "comfortable",
  dynamicAlbumBg: true,
  animatedBackgrounds: true,
  reducedMotion: false,
};

export const PERSONALIZATION_STORAGE_KEY = "tunex-personalization-v1";

export const ACCENT_PRESETS: Record<
  PersonalizationConfig["accentPreset"],
  { label: string; primary: string; secondary: string; glow: string }
> = {
  "cyber-indigo": {
    label: "Electric Indigo & Cyber Cyan (Default)",
    primary: "#6366f1",
    secondary: "#06b6d4",
    glow: "rgba(6, 182, 212, 0.25)",
  },
  "neon-violet": {
    label: "Neon Violet & Ice Cyan",
    primary: "#8b5cf6",
    secondary: "#22d3ee",
    glow: "rgba(139, 92, 246, 0.28)",
  },
  "aqua-pulse": {
    label: "Aqua Pulse & Deep Cobalt",
    primary: "#06b6d4",
    secondary: "#3b82f6",
    glow: "rgba(6, 182, 212, 0.28)",
  },
  "hyper-sky": {
    label: "Hyper Sky & Indigo",
    primary: "#38bdf8",
    secondary: "#6366f1",
    glow: "rgba(56, 189, 248, 0.25)",
  },
  "emerald-cyber": {
    label: "Cyber Teal & Emerald",
    primary: "#14b8a6",
    secondary: "#06b6d4",
    glow: "rgba(20, 184, 166, 0.25)",
  },
};

export function loadPersonalizationConfig(): PersonalizationConfig {
  if (typeof window === "undefined") return DEFAULT_PERSONALIZATION;
  try {
    const raw = window.localStorage.getItem(PERSONALIZATION_STORAGE_KEY);
    if (!raw) return DEFAULT_PERSONALIZATION;
    return { ...DEFAULT_PERSONALIZATION, ...(JSON.parse(raw) as Partial<PersonalizationConfig>) };
  } catch {
    return DEFAULT_PERSONALIZATION;
  }
}

export function applyPersonalizationToDocument(config: PersonalizationConfig): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const preset = ACCENT_PRESETS[config.accentPreset] || ACCENT_PRESETS["cyber-indigo"];

  root.style.setProperty("--primary", preset.primary);
  root.style.setProperty("--color-primary", preset.primary);
  root.style.setProperty("--secondary", preset.secondary);
  root.style.setProperty("--accent", preset.secondary);
  root.style.setProperty("--color-accent", preset.secondary);
  root.style.setProperty("--tx-gradient-primary", `linear-gradient(135deg, ${preset.primary}, ${preset.secondary})`);
  root.dataset.playerTheme = config.playerTheme;
  root.dataset.miniPlayerStyle = config.miniPlayerStyle;
  root.dataset.lyricsTheme = config.lyricsTheme;
  root.dataset.layoutDensity = config.layoutDensity;
  root.dataset.reducedMotion = config.reducedMotion ? "true" : "false";
  root.dataset.dynamicAlbumBg = config.dynamicAlbumBg ? "true" : "false";
  root.dataset.animatedBackgrounds = config.animatedBackgrounds ? "true" : "false";
}

export function savePersonalizationConfig(config: PersonalizationConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PERSONALIZATION_STORAGE_KEY, JSON.stringify(config));
    applyPersonalizationToDocument(config);
    window.dispatchEvent(new CustomEvent("tunex:personalization-updated", { detail: config }));
  } catch {}
}
