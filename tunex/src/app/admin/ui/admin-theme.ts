export const ADMIN_THEME = {
  backgrounds: {
    page: "#080B16",
    surface: "#0D1224",
    card: "#111A32",
    elevated: "#17213B",
    hover: "#1A2542",
    input: "#0D1224",
    overlay: "rgba(8, 11, 22, 0.85)",
  },
  borders: {
    subtle: "#263451",
    default: "#263451",
    strong: "#6366F1",
    glow: "#06B6D4",
  },
  text: {
    primary: "#F8FAFC",
    secondary: "#B8C4D9",
    muted: "#8291AA",
    disabled: "#4B5563",
    inverse: "#080B16",
  },
  accents: {
    violet: "#8B5CF6",
    indigo: "#6366F1",
    blue: "#3B82F6",
    cyan: "#06B6D4",
    teal: "#14B8A6",
    emerald: "#22C55E",
    green: "#22C55E",
    lime: "#84CC16",
    yellow: "#F59E0B",
    orange: "#F97316",
    coral: "#F43F5E",
    red: "#EF4444",
    pink: "#EC4899",
    magenta: "#D946EF",
  },
  gradients: {
    primary: "linear-gradient(135deg, #6366F1, #8B5CF6, #06B6D4)",
    secondary: "linear-gradient(135deg, #06B6D4, #6366F1)",
    accent: "linear-gradient(135deg, #8B5CF6, #6366F1, #06B6D4)",
    surface: "linear-gradient(180deg, rgba(99,102,241,0.08), transparent)",
    glow: "radial-gradient(circle at center, rgba(6,182,212,0.15), transparent 70%)",
  },
  effects: {
    glow: {
      violet: "0 0 20px rgba(139, 92, 246, 0.3)",
      cyan: "0 0 20px rgba(6, 182, 212, 0.3)",
      blue: "0 0 20px rgba(99, 102, 241, 0.3)",
      pink: "0 0 20px rgba(236, 72, 153, 0.3)",
    },
    shadow: {
      card: "0 4px 24px rgba(0, 0, 0, 0.4)",
      elevated: "0 8px 32px rgba(0, 0, 0, 0.5)",
      glow: "0 0 40px rgba(99, 102, 241, 0.2)",
    },
  },
  radii: {
    sm: "6px",
    md: "10px",
    lg: "14px",
    xl: "20px",
    full: "9999px",
  },
  chart: {
    colors: ["#6366F1", "#06B6D4", "#8B5CF6", "#3B82F6", "#22C55E", "#F59E0B", "#EC4899", "#14B8A6"],
  },
  status: {
    success: "#22C55E",
    warning: "#F59E0B",
    error: "#EF4444",
    info: "#06B6D4",
    neutral: "#8291AA",
  },
} as const;

export type AdminTheme = typeof ADMIN_THEME;
