import type { AdvancedColor, AdvancedColorGradient } from "./color-types";

export const SOLID_PRESETS: Record<string, string> = {
  // Reds
  red: "#ef4444",
  "red-500": "#ef4444",
  "red-600": "#dc2626",
  "red-700": "#b91c1c",
  "red-900": "#7f1d1d",
  crimson: "#dc143c",
  scarlet: "#ff2400",
  // Oranges
  orange: "#f97316",
  "orange-400": "#fb923c",
  "orange-500": "#f97316",
  "orange-600": "#ea580c",
  amber: "#f59e0b",
  "amber-400": "#fbbf24",
  "amber-500": "#f59e0b",
  // Yellows
  yellow: "#eab308",
  "yellow-400": "#facc15",
  "yellow-500": "#eab308",
  "yellow-600": "#ca8a04",
  lime: "#84cc16",
  "lime-400": "#a3e635",
  "lime-500": "#84cc16",
  // Greens
  green: "#22c55e",
  "green-400": "#4ade80",
  "green-500": "#22c55e",
  "green-600": "#16a34a",
  emerald: "#10b981",
  "emerald-400": "#34d399",
  "emerald-500": "#10b981",
  teal: "#14b8a6",
  "teal-400": "#2dd4bf",
  "teal-500": "#14b8a6",
  // Cyans
  cyan: "#06b6d4",
  "cyan-400": "#22d3ee",
  "cyan-500": "#06b6d4",
  "cyan-600": "#0891b2",
  // Blues
  sky: "#0ea5e9",
  "sky-400": "#38bdf8",
  "sky-500": "#0ea5e9",
  blue: "#3b82f6",
  "blue-500": "#3b82f6",
  "blue-600": "#2563eb",
  "blue-700": "#1d4ed8",
  "blue-900": "#1e3a8a",
  // Indigos
  indigo: "#6366f1",
  "indigo-500": "#6366f1",
  "indigo-600": "#4f46e5",
  "indigo-700": "#4338ca",
  // Purples
  violet: "#8b5cf6",
  "violet-500": "#8b5cf6",
  "violet-600": "#7c3aed",
  purple: "#a855f7",
  "purple-500": "#a855f7",
  "purple-600": "#9333ea",
  // Pinks
  magenta: "#d946ef",
  "magenta-500": "#d946ef",
  pink: "#ec4899",
  "pink-400": "#f472b6",
  "pink-500": "#ec4899",
  "pink-600": "#db2777",
  rose: "#f43f5e",
  "rose-500": "#f43f5e",
  "rose-600": "#e11d48",
  // Browns
  "warm-gray": "#78716c",
  stone: "#928b85",
  "stone-500": "#78716c",
  "stone-600": "#57534e",
  // Neutrals
  "gray-100": "#f3f4f6",
  "gray-200": "#e5e7eb",
  "gray-300": "#d1d5db",
  "gray-400": "#9ca3af",
  "gray-500": "#6b7280",
  "gray-600": "#4b5563",
  "gray-700": "#374151",
  "gray-800": "#1f2937",
  "gray-900": "#111827",
  zinc: "#eaeaea",
  "zinc-100": "#f4f4f5",
  "zinc-800": "#27272a",
  "zinc-900": "#18181b",
  slate: "#708090",
  "slate-500": "#64748b",
  "slate-600": "#475569",
  "slate-700": "#334155",
  "slate-800": "#1e293b",
  "slate-900": "#0f172a",
  // Black/White
  white: "#ffffff",
  black: "#000000",
  "off-white": "#f8fafc",
  "off-black": "#111A32",
};

export const TRANSPARENT_COLORS: Record<string, string> = {
  "transparent": "transparent",
  "rgba(0,0,0,0)": "rgba(0,0,0,0)",
  "rgba(255,255,255,0)": "rgba(255,255,255,0)",
};

export const DARK_COLORS: Record<string, string> = {
  black: "#000000",
  "off-black": "#111A32",
  "zinc-950": "#09090b",
  "slate-950": "#020617",
  "gray-950": "#030712",
  "violet-950": "#2e1065",
  "indigo-950": "#1e1b4b",
  "blue-950": "#172554",
  "cyan-950": "#083344",
  "emerald-950": "#022c22",
};

export const NEON_COLORS: Record<string, string> = {
  "neon-pink": "#ff00ff",
  "neon-cyan": "#00ffff",
  "neon-green": "#39ff14",
  "neon-yellow": "#ffff00",
  "neon-orange": "#ff6600",
  "neon-blue": "#00bfff",
  "neon-purple": "#bf00ff",
  "neon-red": "#ff0033",
};

export const PASTEL_COLORS: Record<string, string> = {
  "pastel-pink": "#ffb6c1",
  "pastel-blue": "#aec6cf",
  "pastel-green": "#77dd77",
  "pastel-yellow": "#fdfd96",
  "pastel-orange": "#ffb347",
  "pastel-purple": "#b39eb5",
  "pastel-red": "#ff6961",
  "pastel-peach": "#ffe5b4",
};

export const VIBRANT_COLORS: Record<string, string> = {
  "vibrant-red": "#ff0000",
  "vibrant-orange": "#ff6600",
  "vibrant-yellow": "#ffff00",
  "vibrant-green": "#00ff00",
  "vibrant-cyan": "#00ffff",
  "vibrant-blue": "#0066ff",
  "vibrant-purple": "#9900ff",
  "vibrant-pink": "#ff00ff",
};

export const GRADIENT_PRESETS: Record<string, AdvancedColorGradient> = {
  sunset: {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#ef4444", position: 0, opacity: 100 },
      { id: "s2", color: "#f97316", position: 100, opacity: 100 },
    ],
  },
  ocean: {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#0066ff", position: 0, opacity: 100 },
      { id: "s2", color: "#00bfff", position: 100, opacity: 100 },
    ],
  },
  aurora: {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#00ff87", position: 0, opacity: 100 },
      { id: "s2", color: "#60efff", position: 50, opacity: 100 },
      { id: "s3", color: "#0066ff", position: 100, opacity: 100 },
    ],
  },
  neon: {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#ff00ff", position: 0, opacity: 100 },
      { id: "s2", color: "#00ffff", position: 100, opacity: 100 },
    ],
  },
  "purple-dream": {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#7c3aed", position: 0, opacity: 100 },
      { id: "s2", color: "#ec4899", position: 100, opacity: 100 },
    ],
  },
  fire: {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#ff0000", position: 0, opacity: 100 },
      { id: "s2", color: "#ff6600", position: 50, opacity: 100 },
      { id: "s3", color: "#ffcc00", position: 100, opacity: 100 },
    ],
  },
  cyber: {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#00ffff", position: 0, opacity: 100 },
      { id: "s2", color: "#ff00ff", position: 100, opacity: 100 },
    ],
  },
  forest: {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#0f4c0f", position: 0, opacity: 100 },
      { id: "s2", color: "#228b22", position: 100, opacity: 100 },
    ],
  },
  candy: {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#ff69b4", position: 0, opacity: 100 },
      { id: "s2", color: "#ff1493", position: 100, opacity: 100 },
    ],
  },
  midnight: {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#0f172a", position: 0, opacity: 100 },
      { id: "s2", color: "#1e293b", position: 100, opacity: 100 },
    ],
  },
  rainbow: {
    type: "linear",
    angle: 90,
    stops: [
      { id: "s1", color: "#ff0000", position: 0, opacity: 100 },
      { id: "s2", color: "#ff9900", position: 16, opacity: 100 },
      { id: "s3", color: "#ffff00", position: 33, opacity: 100 },
      { id: "s4", color: "#00ff00", position: 50, opacity: 100 },
      { id: "s5", color: "#0066ff", position: 66, opacity: 100 },
      { id: "s6", color: "#6600ff", position: 83, opacity: 100 },
      { id: "s7", color: "#ff00ff", position: 100, opacity: 100 },
    ],
  },
  "golden-sunset": {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#ff7e5f", position: 0, opacity: 100 },
      { id: "s2", color: "#feb47b", position: 100, opacity: 100 },
    ],
  },
  "blue-purple": {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#3b82f6", position: 0, opacity: 100 },
      { id: "s2", color: "#a855f7", position: 100, opacity: 100 },
    ],
  },
  "green-blue": {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#22c55e", position: 0, opacity: 100 },
      { id: "s2", color: "#3b82f6", position: 100, opacity: 100 },
    ],
  },
  "pink-orange": {
    type: "linear",
    angle: 135,
    stops: [
      { id: "s1", color: "#ec4899", position: 0, opacity: 100 },
      { id: "s2", color: "#f97316", position: 100, opacity: 100 },
    ],
  },
};

export function createAdvancedColorFromPreset(name: string): AdvancedColor {
  const gradient = GRADIENT_PRESETS[name];
  if (gradient) {
    return {
      mode: "gradient",
      gradient: JSON.parse(JSON.stringify(gradient)),
    };
  }

  const solid = SOLID_PRESETS[name];
  if (solid) {
    return {
      mode: "solid",
      value: solid,
      opacity: 100,
    };
  }

  return {
    mode: "solid",
    value: "#6366f1",
    opacity: 100,
  };
}

export function createAdvancedColorFromGradientPreset(name: string): AdvancedColor {
  const gradient = GRADIENT_PRESETS[name];
  if (!gradient) {
    return {
      mode: "gradient",
      gradient: JSON.parse(JSON.stringify(GRADIENT_PRESETS.sunset)),
    };
  }

  return {
    mode: "gradient",
    gradient: JSON.parse(JSON.stringify(gradient)),
  };
}
