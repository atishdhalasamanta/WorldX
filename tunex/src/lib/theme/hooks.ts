"use client";

import { useMemo } from "react";
import type { TuneXTheme } from "@/lib/theme/types";
import { resolveTuneXTheme } from "@/lib/theme/resolver";

export function useSongTheme(
  song: {
    custom_theme?: Record<string, unknown> | null;
    theme_color?: string | null;
  } | null | undefined
): TuneXTheme {
  return useMemo(() => {
    if (!song) {
      return resolveTuneXTheme(null);
    }

    if (song.custom_theme && typeof song.custom_theme === "object") {
      const resolved = resolveTuneXTheme(song.custom_theme);
      if (resolved.mode !== "smart" || resolved.primary !== "#6366f1") {
        return resolved;
      }
    }

    if (song.theme_color) {
      return resolveTuneXTheme(song.theme_color);
    }

    return resolveTuneXTheme(null);
  }, [song]);
}

export function themeToCssVariables(theme: TuneXTheme): Record<string, string> {
  const vars: Record<string, string> = {};

  const mapping: Array<{ cssVar: string; themeKey: keyof TuneXTheme }> = [
    { cssVar: "--primary", themeKey: "primary" },
    { cssVar: "--secondary", themeKey: "secondary" },
    { cssVar: "--accent", themeKey: "accent" },
    { cssVar: "--background", themeKey: "background" },
    { cssVar: "--surface", themeKey: "surface" },
    { cssVar: "--card", themeKey: "card" },
    { cssVar: "--foreground", themeKey: "text" },
    { cssVar: "--muted-foreground", themeKey: "mutedText" },
    { cssVar: "--border", themeKey: "border" },
    { cssVar: "--glow", themeKey: "glow" },
    { cssVar: "--primary-foreground", themeKey: "buttonText" },
    { cssVar: "--button", themeKey: "button" },
    { cssVar: "--hover", themeKey: "hover" },
    { cssVar: "--active", themeKey: "active" },
    { cssVar: "--progress", themeKey: "progress" },
  ];

  for (const { cssVar, themeKey } of mapping) {
    const value = theme[themeKey];
    if (typeof value === "string") {
      vars[cssVar] = value;
    }
  }

  // Also set --tunex-* variables for studio/LivePreview components
  const tunexMapping: Array<{ cssVar: string; themeKey: keyof TuneXTheme }> = [
    { cssVar: "--tunex-primary", themeKey: "primary" },
    { cssVar: "--tunex-secondary", themeKey: "secondary" },
    { cssVar: "--tunex-accent", themeKey: "accent" },
    { cssVar: "--tunex-background", themeKey: "background" },
    { cssVar: "--tunex-surface", themeKey: "surface" },
    { cssVar: "--tunex-card", themeKey: "card" },
    { cssVar: "--tunex-text", themeKey: "text" },
    { cssVar: "--tunex-muted-text", themeKey: "mutedText" },
    { cssVar: "--tunex-border", themeKey: "border" },
    { cssVar: "--tunex-glow", themeKey: "glow" },
    { cssVar: "--tunex-button", themeKey: "button" },
    { cssVar: "--tunex-button-text", themeKey: "buttonText" },
    { cssVar: "--tunex-hover", themeKey: "hover" },
    { cssVar: "--tunex-active", themeKey: "active" },
    { cssVar: "--tunex-progress", themeKey: "progress" },
  ];

  for (const { cssVar, themeKey } of tunexMapping) {
    const value = theme[themeKey];
    if (typeof value === "string") {
      vars[cssVar] = value;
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
