export type AdvancedColorMode = "solid" | "gradient" | "mixed" | "css";

export interface AdvancedColorStop {
  id: string;
  color: string;
  position: number;
  opacity: number;
}

export interface AdvancedColorGradient {
  type: "linear" | "radial" | "conic";
  angle?: number;
  stops: AdvancedColorStop[];
}

export interface AdvancedColor {
  mode: AdvancedColorMode;
  value?: string;
  opacity?: number;
  gradient?: AdvancedColorGradient;
  css?: string;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
  a?: number;
}

export const DEFAULT_ADVANCED_COLOR: AdvancedColor = {
  mode: "solid",
  value: "#6366f1",
  opacity: 100,
};

export function createDefaultAdvancedColor(): AdvancedColor {
  return {
    mode: "solid",
    value: "#6366f1",
    opacity: 100,
  };
}

export function isAdvancedColor(value: unknown): value is AdvancedColor {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  if (obj.mode !== "solid" && obj.mode !== "gradient" && obj.mode !== "mixed" && obj.mode !== "css") return false;
  if (obj.mode === "gradient") {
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
