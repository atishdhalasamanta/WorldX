import { hexToRgb, rgbToHsl, rgbToHex, hslToHex } from "./color-library";

export interface ThemeColorShades {
  lightest: string;
  lighter: string;
  light: string;
  base: string;
  dark: string;
  darker: string;
  darkest: string;
}

export interface ThemeColorScale {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
  950: string;
}

export interface ColorHarmony {
  complementary: string[];
  analogous: string[];
  triadic: string[];
  splitComplementary: string[];
  tetradic: string[];
  monochromatic: string[];
}

export function generateShades(hex: string): ThemeColorShades {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    return {
      lightest: "#ffffff",
      lighter: "#f8f8f8",
      light: "#e8e8e8",
      base: hex,
      dark: "#1a1a1a",
      darker: "#0f0f0f",
      darkest: "#050505",
    };
  }
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  return {
    lightest: hslToHex(h, Math.max(s - 20, 0), Math.min(l + 40, 95)),
    lighter: hslToHex(h, Math.max(s - 10, 0), Math.min(l + 25, 90)),
    light: hslToHex(h, s, Math.min(l + 15, 85)),
    base: hex,
    dark: hslToHex(h, s, Math.max(l - 15, 5)),
    darker: hslToHex(h, s, Math.max(l - 30, 3)),
    darkest: hslToHex(h, s, Math.max(l - 45, 1)),
  };
}

export function generateColorScale(hex: string): ThemeColorScale {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    return {
      50: "#ffffff",
      100: "#f8f8f8",
      200: "#e8e8e8",
      300: "#d0d0d0",
      400: "#a0a0a0",
      500: hex,
      600: "#707070",
      700: "#505050",
      800: "#303030",
      900: "#1a1a1a",
      950: "#0a0a0a",
    };
  }
  const { h, s } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  return {
    50: hslToHex(h, Math.max(s - 30, 0), 96),
    100: hslToHex(h, Math.max(s - 20, 0), 91),
    200: hslToHex(h, Math.max(s - 10, 0), 81),
    300: hslToHex(h, s, 71),
    400: hslToHex(h, s, 61),
    500: hex,
    600: hslToHex(h, s, 41),
    700: hslToHex(h, s, 31),
    800: hslToHex(h, s, 21),
    900: hslToHex(h, s, 13),
    950: hslToHex(h, s, 7),
  };
}

export function generateHarmony(hex: string): ColorHarmony {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    return {
      complementary: [hex, hex],
      analogous: [hex, hex, hex],
      triadic: [hex, hex, hex],
      splitComplementary: [hex, hex, hex],
      tetradic: [hex, hex, hex, hex],
      monochromatic: [hex, hex, hex],
    };
  }
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);

  const complementary = [
    hex,
    hslToHex((h + 180) % 360, s, l),
  ];

  const analogous = [
    hslToHex((h - 30 + 360) % 360, s, l),
    hex,
    hslToHex((h + 30) % 360, s, l),
  ];

  const triadic = [
    hex,
    hslToHex((h + 120) % 360, s, l),
    hslToHex((h + 240) % 360, s, l),
  ];

  const splitComplementary = [
    hex,
    hslToHex((h + 150) % 360, s, l),
    hslToHex((h + 210) % 360, s, l),
  ];

  const tetradic = [
    hex,
    hslToHex((h + 90) % 360, s, l),
    hslToHex((h + 180) % 360, s, l),
    hslToHex((h + 270) % 360, s, l),
  ];

  const monochromatic = [
    hslToHex(h, s, Math.max(l - 30, 5)),
    hslToHex(h, s, Math.max(l - 15, 10)),
    hex,
    hslToHex(h, s, Math.min(l + 15, 90)),
    hslToHex(h, s, Math.min(l + 30, 95)),
  ];

  return {
    complementary,
    analogous,
    triadic,
    splitComplementary,
    tetradic,
    monochromatic,
  };
}

export function generateRandomTheme(): {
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
} {
  const hue = Math.floor(Math.random() * 360);
  const s = 60 + Math.floor(Math.random() * 40);
  const l = 40 + Math.floor(Math.random() * 30);

  const primary = hslToHex(hue, s, l);
  const secondary = hslToHex((hue + 40) % 360, s, l);
  const accent = hslToHex((hue + 180) % 360, Math.max(s - 10, 0), Math.min(l + 15, 85));

  const background = hslToHex(hue, s * 0.3, Math.max(l * 0.08, 2));
  const surface = hslToHex(hue, s * 0.4, Math.max(l * 0.12, 4));
  const card = hslToHex(hue, s * 0.5, Math.max(l * 0.16, 6));

  const text = "#f8fafc";
  const mutedText = "#94a3b8";

  const border = `rgba(${hexToRgb(primary)!.r}, ${hexToRgb(primary)!.g}, ${hexToRgb(primary)!.b}, 0.25)`;
  const glow = `rgba(${hexToRgb(primary)!.r}, ${hexToRgb(primary)!.g}, ${hexToRgb(primary)!.b}, 0.15)`;

  const button = primary;
  const buttonText = "#ffffff";
  const hover = `rgba(${hexToRgb(primary)!.r}, ${hexToRgb(primary)!.g}, ${hexToRgb(primary)!.b}, 0.15)`;
  const active = `rgba(${hexToRgb(accent)!.r}, ${hexToRgb(accent)!.g}, ${hexToRgb(accent)!.b}, 0.2)`;
  const progress = primary;

  return {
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

export function mixColors(hex1: string, hex2: string, weight: number = 0.5): string {
  const rgb1 = hexToRgb(hex1);
  const rgb2 = hexToRgb(hex2);
  if (!rgb1 || !rgb2) return hex1;

  const r = Math.round(rgb1.r * weight + rgb2.r * (1 - weight));
  const g = Math.round(rgb1.g * weight + rgb2.g * (1 - weight));
  const b = Math.round(rgb1.b * weight + rgb2.b * (1 - weight));

  return rgbToHex(r, g, b);
}

export function generateGradientColors(
  colors: string[],
  type: "linear" | "radial" | "conic" = "linear",
  angle: number = 135
): string {
  const stops = colors
    .map((color, index) => {
      const position = Math.round((index / (colors.length - 1)) * 100);
      return `${color} ${position}%`;
    })
    .join(", ");

  switch (type) {
    case "radial":
      return `radial-gradient(circle, ${stops})`;
    case "conic":
      return `conic-gradient(from ${angle}deg, ${stops})`;
    default:
      return `linear-gradient(${angle}deg, ${stops})`;
  }
}

export function isValidHex(hex: string): boolean {
  return /^#?([a-f\d]{3}|[a-f\d]{6}|[a-f\d]{8})$/i.test(hex);
}

export function isValidRgb(rgb: string): boolean {
  return /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/i.test(rgb);
}

export function isValidRgba(rgba: string): boolean {
  return /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*[\d.]+\s*\)$/i.test(rgba);
}

export function isValidHsl(hsl: string): boolean {
  return /^hsl\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*\)$/i.test(hsl);
}

export function isValidHsla(hsla: string): boolean {
  return /^hsla\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*,\s*[\d.]+\s*\)$/i.test(hsla);
}

export function isValidColor(color: string): boolean {
  if (!color || typeof color !== "string") return false;
  const trimmed = color.trim().toLowerCase();
  if (isValidHex(trimmed)) return true;
  if (isValidRgb(trimmed)) return true;
  if (isValidRgba(trimmed)) return true;
  if (isValidHsl(trimmed)) return true;
  if (isValidHsla(trimmed)) return true;
  if (trimmed === "transparent") return true;
  return false;
}
