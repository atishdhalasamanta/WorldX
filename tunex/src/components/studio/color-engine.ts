"use client";

import type { ColorTokens } from "./types";

export type ColorSpace = "rgb" | "hsl" | "hsv" | "hwb" | "lab" | "lch" | "oklab" | "oklch";

export interface RGB { r: number; g: number; b: number; alpha?: number }
export interface HSL { h: number; s: number; l: number; alpha?: number }
export interface HSV { h: number; s: number; v: number; alpha?: number }
export interface HWB { h: number; w: number; b: number; alpha?: number }
export interface LAB { l: number; a: number; b: number; alpha?: number }
export interface LCH { l: number; c: number; h: number; alpha?: number }
export interface OKLAB { l: number; a: number; b: number; alpha?: number }
export interface OKLCH { l: number; c: number; h: number; alpha?: number }

function clamp(v: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

export function hexToRgb(hex: string): RGB | null {
  const clean = hex.replace(/^#/, "").trim();
  if (clean.length === 3 || clean.length === 4) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    const alpha = clean.length === 4 ? parseInt(clean[3] + clean[3], 16) / 255 : undefined;
    return { r, g, b, alpha };
  }
  if (clean.length === 6 || clean.length === 8) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const alpha = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) / 255 : undefined;
    return { r, g, b, alpha };
  }
  return null;
}

export function safeHex(input: string): string | null {
  return parseToHex(input);
}

export function parseToHex(input: string): string | null {
  const trimmed = input.trim().toLowerCase();

  // HEX format: #rgb, #rgba, #rrggbb, #rrggbbaa
  if (/^#?[0-9a-f]{3,8}$/.test(trimmed)) {
    const hex = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
    if (hex.length === 4 || hex.length === 5 || hex.length === 7 || hex.length === 9) {
      return hex;
    }
    // Handle 3-char and 6-char hex without # (already matched above)
    if (hex.length === 3) return `#${hex}`;
    if (hex.length === 6) return `#${hex}`;
  }

  // RGB format: rgb(r, g, b)
  const rgbMatch = trimmed.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10);
    const g = parseInt(rgbMatch[2], 10);
    const b = parseInt(rgbMatch[3], 10);
    return rgbToHex({ r, g, b });
  }

  // RGBA format: rgba(r, g, b, a)
  const rgbaMatch = trimmed.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/);
  if (rgbaMatch) {
    const r = parseInt(rgbaMatch[1], 10);
    const g = parseInt(rgbaMatch[2], 10);
    const b = parseInt(rgbaMatch[3], 10);
    const a = parseFloat(rgbaMatch[4]);
    return rgbToHex({ r, g, b, alpha: a });
  }

  // HSL format: hsl(h, s%, l%)
  const hslMatch = trimmed.match(/^hsl\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)$/);
  if (hslMatch) {
    const h = parseInt(hslMatch[1], 10);
    const s = parseInt(hslMatch[2], 10);
    const l = parseInt(hslMatch[3], 10);
    const rgb = hslToRgb({ h, s, l });
    return rgbToHex(rgb);
  }

  // HSLA format: hsla(h, s%, l%, a)
  const hslaMatch = trimmed.match(/^hsla\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*,\s*([\d.]+)\s*\)$/);
  if (hslaMatch) {
    const h = parseInt(hslaMatch[1], 10);
    const s = parseInt(hslaMatch[2], 10);
    const l = parseInt(hslaMatch[3], 10);
    const a = parseFloat(hslaMatch[4]);
    const rgb = hslToRgb({ h, s, l, alpha: a });
    return rgbToHex(rgb);
  }

  // Named CSS colors (basic subset)
  const namedColors: Record<string, string> = {
    red: "#ff0000",
    green: "#008000",
    blue: "#0000ff",
    white: "#ffffff",
    black: "#000000",
    yellow: "#ffff00",
    cyan: "#00ffff",
    magenta: "#ff00ff",
    purple: "#800080",
    orange: "#ffa500",
    gray: "#808080",
    grey: "#808080",
    pink: "#ffc0cb",
    lime: "#00ff00",
    teal: "#008080",
    indigo: "#4b0082",
    violet: "#ee82ee",
    salmon: "#fa8072",
    coral: "#ff7f50",
    turquoise: "#40e0d0",
    gold: "#ffd700",
    silver: "#c0c0c0",
    navy: "#000080",
    maroon: "#800000",
    olive: "#808000",
    aqua: "#00ffff",
    fuchsia: "#ff00ff",
    tomato: "#ff6347",
    khaki: "#f0e68c",
  };
  if (Object.prototype.hasOwnProperty.call(namedColors, trimmed)) {
    return namedColors[trimmed];
  }

  return null;
}

export function rgbToHex(rgb: RGB): string {
  const r = Math.round(clamp(rgb.r, 0, 255));
  const g = Math.round(clamp(rgb.g, 0, 255));
  const b = Math.round(clamp(rgb.b, 0, 255));
  const alpha = rgb.alpha !== undefined ? clamp(rgb.alpha, 0, 1) : undefined;
  if (alpha !== undefined && alpha < 1) {
    const hex = ((Math.round(alpha * 255) << 24) | (b << 16) | (g << 8) | r).toString(16).padStart(8, "0");
    return `#${hex}`;
  }
  return "#" + ((1 << 24) | (b << 16) | (g << 8) | r).toString(16).slice(1);
}

export function rgbToHsl(rgb: RGB): HSL {
  const r = clamp(rgb.r, 0, 255) / 255;
  const g = clamp(rgb.g, 0, 255) / 255;
  const b = clamp(rgb.b, 0, 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: h * 360, s: s * 100, l: l * 100, alpha: rgb.alpha };
}

export function hslToRgb(hsl: HSL): RGB {
  const h = ((clamp(hsl.h, 0, 360) % 360) / 360);
  const s = clamp(hsl.s, 0, 100) / 100;
  const l = clamp(hsl.l, 0, 100) / 100;
  const alpha = hsl.alpha !== undefined ? clamp(hsl.alpha, 0, 1) : undefined;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v, alpha };
  }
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
  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
    alpha,
  };
}

export function rgbToHsv(rgb: RGB): HSV {
  const r = clamp(rgb.r, 0, 255) / 255;
  const g = clamp(rgb.g, 0, 255) / 255;
  const b = clamp(rgb.b, 0, 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const v = max;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d !== 0) {
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: h * 360, s: s * 100, v: v * 100, alpha: rgb.alpha };
}

export function hsvToRgb(hsv: HSV): RGB {
  const h = ((clamp(hsv.h, 0, 360) % 360) / 360);
  const s = clamp(hsv.s, 0, 100) / 100;
  const v = clamp(hsv.v, 0, 100) / 100;
  const alpha = hsv.alpha !== undefined ? clamp(hsv.alpha, 0, 1) : undefined;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  let r = 0, g = 0, b = 0;
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255), alpha };
}

export function rgbToHwb(rgb: RGB): HWB {
  const { h } = rgbToHsl(rgb);
  const max = Math.max(rgb.r, rgb.g, rgb.b) / 255;
  const min = Math.min(rgb.r, rgb.g, rgb.b) / 255;
  return { h, w: min * 100, b: (1 - max) * 100, alpha: rgb.alpha };
}

export function hwbToRgb(hwb: HWB): RGB {
  const hsl: HSL = { h: hwb.h, s: 0, l: 50, alpha: hwb.alpha };
  const rgb = hslToRgb(hsl);
  const max = Math.max(rgb.r, rgb.g, rgb.b) / 255;
  const min = Math.min(rgb.r, rgb.g, rgb.b) / 255;
  if (min === max) return rgb;
  const range = max - min;
  const adjust = (c: number) => Math.round(((c / 255 - min) / range) * 255);
  return { r: adjust(rgb.r), g: adjust(rgb.g), b: adjust(rgb.b), alpha: rgb.alpha };
}

export function rgbToLab(rgb: RGB): LAB {
  const r = clamp(rgb.r, 0, 255) / 255;
  const g = clamp(rgb.g, 0, 255) / 255;
  const b = clamp(rgb.b, 0, 255) / 255;
  const xyz = [
    (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047,
    (r * 0.2126729 + g * 0.7151522 + b * 0.0721750),
    (b * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883,
  ].map((v) => (v > 0.008856 ? Math.pow(v, 1 / 3) : (7.787 * v) + 16 / 116));
  return {
    l: (116 * xyz[1]) - 16,
    a: 500 * (xyz[0] - xyz[1]),
    b: 200 * (xyz[1] - xyz[2]),
    alpha: rgb.alpha,
  };
}

export function labToRgb(lab: LAB): RGB {
  const y = (lab.l + 16) / 116;
  const x = lab.a / 500 + y;
  const z = y - lab.b / 200;
  const xyz = [
    Math.pow(x, 3) > 0.008856 ? Math.pow(x, 3) : (x - 16 / 116) / 7.787,
    Math.pow(y, 3) > 0.008856 ? Math.pow(y, 3) : (y - 16 / 116) / 7.787,
    Math.pow(z, 3) > 0.008856 ? Math.pow(z, 3) : (z - 16 / 116) / 7.787,
  ];
  const r = xyz[0] * 0.95047 * 3.2406 + xyz[1] * -1.5372 + xyz[2] * -0.4986;
  const g = xyz[0] * -0.9689 + xyz[1] * 1.8758 + xyz[2] * 0.0415;
  const b = xyz[0] * 0.0557 + xyz[1] * -0.2040 + xyz[2] * 1.0570;
  return {
    r: Math.round(clamp(r, 0, 1) * 255),
    g: Math.round(clamp(g, 0, 1) * 255),
    b: Math.round(clamp(b, 0, 1) * 255),
    alpha: lab.alpha,
  };
}

export function labToLch(lab: LAB): LCH {
  const c = Math.sqrt(lab.a * lab.a + lab.b * lab.b);
  let h = Math.atan2(lab.b, lab.a) * (180 / Math.PI);
  if (h < 0) h += 360;
  return { l: lab.l, c, h, alpha: lab.alpha };
}

export function lchToLab(lch: LCH): LAB {
  const a = Math.cos((lch.h * Math.PI) / 180) * lch.c;
  const b = Math.sin((lch.h * Math.PI) / 180) * lch.c;
  return { l: lch.l, a, b, alpha: lch.alpha };
}

export function rgbToOklab(rgb: RGB): OKLAB {
  const r = clamp(rgb.r, 0, 255) / 255;
  const g = clamp(rgb.g, 0, 255) / 255;
  const b = clamp(rgb.b, 0, 255) / 255;
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);
  return {
    l: 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
    alpha: rgb.alpha,
  };
}

export function oklabToRgb(oklab: OKLAB): RGB {
  const l_ = oklab.l + 0.3963377774 * oklab.a + 0.2158037573 * oklab.b;
  const m_ = oklab.l - 0.1055613458 * oklab.a - 0.0638541728 * oklab.b;
  const s_ = oklab.l - 0.0894841775 * oklab.a - 1.2914855480 * oklab.b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return {
    r: Math.round(clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, 0, 1) * 255),
    g: Math.round(clamp(-1.2684380046 * l + 2.3809851145 * m - 0.0806756915 * s, 0, 1) * 255),
    b: Math.round(clamp(-0.0041960863 * l - 0.0034180604 * m + 1.0953947576 * s, 0, 1) * 255),
    alpha: oklab.alpha,
  };
}

export function oklabToOklch(oklab: OKLAB): OKLCH {
  const c = Math.sqrt(oklab.a * oklab.a + oklab.b * oklab.b);
  let h = Math.atan2(oklab.b, oklab.a) * (180 / Math.PI);
  if (h < 0) h += 360;
  return { l: oklab.l, c, h, alpha: oklab.alpha };
}

export function oklchToOklab(oklch: OKLCH): OKLAB {
  const a = Math.cos((oklch.h * Math.PI) / 180) * oklch.c;
  const b = Math.sin((oklch.h * Math.PI) / 180) * oklch.c;
  return { l: oklch.l, a, b, alpha: oklch.alpha };
}

export function parseColor(input: string): { space: ColorSpace; values: number[] } | null {
  const trimmed = input.trim();
  if (trimmed.startsWith("#")) {
    const rgb = hexToRgb(trimmed);
    if (!rgb) return null;
    return { space: "rgb", values: [rgb.r, rgb.g, rgb.b, rgb.alpha ?? 1] };
  }
  const rgbMatch = trimmed.match(/^rgba?\(\s*([^\)]+)\s*\)$/i);
  if (rgbMatch) {
    const parts = rgbMatch[1].split(/[,\s]+/).map((v) => parseFloat(v.trim())).filter((v) => !Number.isNaN(v));
    if (parts.length >= 3) return { space: "rgb", values: [parts[0], parts[1], parts[2], parts[3] ?? 1] };
  }
  const hslMatch = trimmed.match(/^hsla?\(\s*([^\)]+)\s*\)$/i);
  if (hslMatch) {
    const parts = hslMatch[1].split(/[,\s]+/).map((v) => parseFloat(v.trim())).filter((v) => !Number.isNaN(v));
    if (parts.length >= 3) return { space: "hsl", values: [parts[0], parts[1], parts[2], parts[3] ?? 1] };
  }
  const hsvMatch = trimmed.match(/^hsva?\(\s*([^\)]+)\s*\)$/i);
  if (hsvMatch) {
    const parts = hsvMatch[1].split(/[,\s]+/).map((v) => parseFloat(v.trim())).filter((v) => !Number.isNaN(v));
    if (parts.length >= 3) return { space: "hsv", values: [parts[0], parts[1], parts[2], parts[3] ?? 1] };
  }
  return null;
}

export function convertColor(space: ColorSpace, values: number[]): { hex: string; rgb: RGB; hsl: HSL; hsv: HSV; hwb: HWB; lab: LAB; lch: LCH; oklab: OKLAB; oklch: OKLCH } {
  let rgb: RGB = { r: 0, g: 0, b: 0, alpha: 1 };
  switch (space) {
    case "rgb":
      rgb = { r: values[0], g: values[1], b: values[2], alpha: values[3] };
      break;
    case "hsl":
      rgb = hslToRgb({ h: values[0], s: values[1], l: values[2], alpha: values[3] });
      break;
    case "hsv":
      rgb = hsvToRgb({ h: values[0], s: values[1], v: values[2], alpha: values[3] });
      break;
    case "hwb":
      rgb = hwbToRgb({ h: values[0], w: values[1], b: values[2], alpha: values[3] });
      break;
    case "lab":
      rgb = labToRgb({ l: values[0], a: values[1], b: values[2], alpha: values[3] });
      break;
    case "lch":
      rgb = labToRgb(lchToLab({ l: values[0], c: values[1], h: values[2], alpha: values[3] }));
      break;
    case "oklab":
      rgb = oklabToRgb({ l: values[0], a: values[1], b: values[2], alpha: values[3] });
      break;
    case "oklch":
      rgb = oklabToRgb(oklchToOklab({ l: values[0], c: values[1], h: values[2], alpha: values[3] }));
      break;
  }
  const hsl = rgbToHsl(rgb);
  const hsv = rgbToHsv(rgb);
  const hwb = rgbToHwb(rgb);
  const lab = rgbToLab(rgb);
  const lch = labToLch(lab);
  const oklab = rgbToOklab(rgb);
  const oklch = oklabToOklch(oklab);
  return { hex: rgbToHex(rgb), rgb, hsl, hsv, hwb, lab, lch, oklab, oklch };
}

export function interpolateColor(colorA: string, colorB: string, t: number, space: ColorSpace = "rgb"): string {
  const parsedA = parseColor(colorA);
  const parsedB = parseColor(colorB);
  if (!parsedA || !parsedB) return colorA;
  const convA = convertColor(parsedA.space, parsedA.values);
  const convB = convertColor(parsedB.space, parsedB.values);
  const values: number[] = [];
  const sourceA = convA[space];
  const sourceB = convB[space];
  const keys = Object.keys(sourceA) as (keyof typeof sourceA)[];
  for (const key of keys) {
    const vA = (sourceA[key] as number) ?? 0;
    const vB = (sourceB[key] as number) ?? 0;
    values.push(vA + (vB - vA) * t);
  }
  const result = convertColor(space, values);
  return result.hex;
}

export function blendColors(colorA: string, colorB: string, mode: string, _opacity = 1): string {
  const parsedA = parseColor(colorA);
  const parsedB = parseColor(colorB);
  if (!parsedA || !parsedB) return colorA;
  const convA = convertColor(parsedA.space, parsedA.values);
  const convB = convertColor(parsedB.space, parsedB.values);
  const ca = convA.rgb;
  const cb = convB.rgb;
  const blend = (x: number, y: number) => {
    switch (mode) {
      case "multiply": return (x * y) / 255;
      case "screen": return 255 - ((255 - x) * (255 - y)) / 255;
      case "overlay": return x < 128 ? (2 * x * y) / 255 : 255 - (2 * (255 - x) * (255 - y)) / 255;
      case "soft-light": return y < 128 ? x - (255 - 2 * y) * x * (255 - x) / (255 * 255) / 255 : x + (2 * y - 255) * (Math.sqrt(x / 255) * 255 - x) / 255;
      case "hard-light": return y < 128 ? (2 * x * y) / 255 : 255 - (2 * (255 - x) * (255 - y)) / 255;
      case "difference": return Math.abs(x - y);
      case "exclusion": return x + y - (2 * x * y) / 255;
      case "darken": return Math.min(x, y);
      case "lighten": return Math.max(x, y);
      default: return y;
    }
  };
  const r = blend(ca.r, cb.r);
  const g = blend(ca.g, cb.g);
  const bl = blend(ca.b, cb.b);
  return rgbToHex({ r, g, b: bl, alpha: ca.alpha });
}

export function luminance(rgb: RGB): number {
  const [r, g, b] = [rgb.r / 255, rgb.g / 255, rgb.b / 255].map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(rgb1: RGB, rgb2: RGB): number {
  const l1 = luminance(rgb1);
  const l2 = luminance(rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastRating(ratio: number): "AAA" | "AA" | "A" | "Fail" {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "A";
  return "Fail";
}

export function colorTemperature(hex: string): "warm" | "neutral" | "cool" {
  const rgb = hexToRgb(hex);
  if (!rgb) return "neutral";
  const lab = rgbToLab(rgb);
  if (lab.a > 20) return "warm";
  if (lab.a < -20) return "cool";
  return "neutral";
}

export function generateHarmony(hex: string, name: string): string[] {
  const rgb = hexToRgb(hex);
  if (!rgb) return [hex];
  const hsl = rgbToHsl(rgb);
  const colors: string[] = [];
  switch (name.toLowerCase()) {
    case "complementary":
      colors.push(hex, rgbToHex(hslToRgb({ h: (hsl.h + 180) % 360, s: hsl.s, l: hsl.l, alpha: hsl.alpha })));
      break;
    case "analogous":
      for (let offset = -30; offset <= 30; offset += 15) {
        colors.push(rgbToHex(hslToRgb({ h: (hsl.h + offset + 360) % 360, s: hsl.s, l: hsl.l, alpha: hsl.alpha })));
      }
      break;
    case "triadic":
      colors.push(hex, rgbToHex(hslToRgb({ h: (hsl.h + 120) % 360, s: hsl.s, l: hsl.l, alpha: hsl.alpha })), rgbToHex(hslToRgb({ h: (hsl.h + 240) % 360, s: hsl.s, l: hsl.l, alpha: hsl.alpha })));
      break;
    case "tetradic":
      colors.push(hex, rgbToHex(hslToRgb({ h: (hsl.h + 90) % 360, s: hsl.s, l: hsl.l, alpha: hsl.alpha })), rgbToHex(hslToRgb({ h: (hsl.h + 180) % 360, s: hsl.s, l: hsl.l, alpha: hsl.alpha })), rgbToHex(hslToRgb({ h: (hsl.h + 270) % 360, s: hsl.s, l: hsl.l, alpha: hsl.alpha })));
      break;
    case "split complementary":
      colors.push(hex, rgbToHex(hslToRgb({ h: (hsl.h + 150) % 360, s: hsl.s, l: hsl.l, alpha: hsl.alpha })), rgbToHex(hslToRgb({ h: (hsl.h + 210) % 360, s: hsl.s, l: hsl.l, alpha: hsl.alpha })));
      break;
    case "monochromatic":
      for (let offset = -20; offset <= 20; offset += 10) {
        colors.push(rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l: clamp(hsl.l + offset, 0, 100), alpha: hsl.alpha })));
      }
      break;
    default:
      colors.push(hex);
  }
  return colors;
}

export function generateTintsShadesTones(hex: string, steps = 9): { tints: string[]; shades: string[]; tones: string[] } {
  const rgb = hexToRgb(hex);
  if (!rgb) return { tints: [], shades: [], tones: [] };
  const hsl = rgbToHsl(rgb);
  const tints: string[] = [];
  const shades: string[] = [];
  const tones: string[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    tints.push(rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s * (1 - t * 0.5), l: hsl.l + (100 - hsl.l) * t, alpha: hsl.alpha })));
    shades.push(rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l: hsl.l * (1 - t), alpha: hsl.alpha })));
    tones.push(rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s * (1 - t * 0.3), l: hsl.l * (1 - t * 0.2), alpha: hsl.alpha })));
  }
  return { tints, shades, tones };
}

export function generatePaletteFromColor(hex: string, style: string): Partial<ColorTokens> {
  const rgb = hexToRgb(hex);
  if (!rgb) return {};
  const hsl = rgbToHsl(rgb);
  let background: string, surface: string, card: string, text: string, muted: string, border: string, glow: string;
  switch (style.toLowerCase()) {
    case "cyber":
      background = "#050510";
      surface = "#111A32";
      card = "#0f0f23";
      text = "#e0f7fa";
      muted = "#8291AA";
      border = "#00e5ff";
      glow = "#00e5ff";
      break;
    case "aurora":
      background = "#020617";
      surface = "#0f172a";
      card = "#1e293b";
      text = "#e2e8f0";
      muted = "#94a3b8";
      border = "#38bdf8";
      glow = "#818cf8";
      break;
    case "neon":
      background = "#0a0014";
      surface = "#1a002e";
      card = "#2a0040";
      text = "#fce7f3";
      muted = "#a855f7";
      border = "#d946ef";
      glow = "#d946ef";
      break;
    case "cinematic":
      background = "#000000";
      surface = "#0a0a0a";
      card = "#141414";
      text = "#f5f5f5";
      muted = "#737373";
      border = "#262626";
      glow = "#525252";
      break;
    case "cosmic":
      background = "#0f001a";
      surface = "#1a002e";
      card = "#250044";
      text = "#f3e8ff";
      muted = "#a855f7";
      border = "#7c3aed";
      glow = "#a855f7";
      break;
    case "ocean":
      background = "#001219";
      surface = "#002233";
      card = "#003344";
      text = "#e0f7fa";
      muted = "#4dd0e1";
      border = "#00acc1";
      glow = "#00e5ff";
      break;
    case "fire":
      background = "#1a0000";
      surface = "#330000";
      card = "#4d0000";
      text = "#ffebee";
      muted = "#ff7043";
      border = "#ff5722";
      glow = "#ff5722";
      break;
    case "forest":
      background = "#001a0f";
      surface = "#002e1a";
      card = "#004422";
      text = "#e8f5e9";
      muted = "#81c784";
      border = "#4caf50";
      glow = "#66bb6a";
      break;
    case "sunset":
      background = "#1a0f00";
      surface = "#331a00";
      card = "#4d2600";
      text = "#fff3e0";
      muted = "#ffb74d";
      border = "#ff9800";
      glow = "#ff9800";
      break;
    case "royal":
      background = "#0f0a1a";
      surface = "#1a1433";
      card = "#251e4d";
      text = "#ede9fe";
      muted = "#8B5CF6";
      border = "#7c3aed";
      glow = "#8b5cf6";
      break;
    case "electric":
      background = "#0a0014";
      surface = "#140028";
      card = "#1f003c";
      text = "#f3e8ff";
      muted = "#c084fc";
      border = "#a855f7";
      glow = "#d946ef";
      break;
    case "pastel":
      background = "#fdf6e3";
      surface = "#eee8d5";
      card = "#f5efe0";
      text = "#5c4b00";
      muted = "#b58900";
      border = "#d3b8ae";
      glow = "#d3b8ae";
      break;
    case "monochrome":
      background = "#000000";
      surface = "#0a0a0a";
      card = "#141414";
      text = "#ffffff";
      muted = "#737373";
      border = "#404040";
      glow = "#525252";
      break;
    case "dark":
      background = "#000000";
      surface = "#0a0a0a";
      card = "#141414";
      text = "#fafafa";
      muted = "#737373";
      border = "#262626";
      glow = "#404040";
      break;
    case "glass":
      background = "rgba(255,255,255,0.05)";
      surface = "rgba(255,255,255,0.1)";
      card = "rgba(255,255,255,0.15)";
      text = "#ffffff";
      muted = "rgba(255,255,255,0.6)";
      border = "rgba(255,255,255,0.2)";
      glow = "rgba(255,255,255,0.1)";
      break;
    case "chrome":
      background = "#1a1a1a";
      surface = "#2a2a2a";
      card = "#333333";
      text = "#ffffff";
      muted = "#a3a3a3";
      border = "#525252";
      glow = "#737373";
      break;
    default:
      background = hsl.l < 20 ? "#050510" : "#f8fafc";
      surface = hsl.l < 20 ? "#0f0f23" : "#e2e8f0";
      card = hsl.l < 20 ? "#17213B" : "#f1f5f9";
      text = hsl.l < 20 ? "#e9d5ff" : "#0f172a";
      muted = hsl.l < 20 ? "#8291AA" : "#64748b";
      border = hex;
      glow = hex;
  }
  return {
    primary: hex,
    secondary: rgbToHex(hslToRgb({ h: (hsl.h + 180) % 360, s: hsl.s, l: hsl.l, alpha: hsl.alpha })),
    accent: rgbToHex(hslToRgb({ h: (hsl.h + 60) % 360, s: Math.min(hsl.s + 10, 100), l: hsl.l, alpha: hsl.alpha })),
    background,
    surface,
    surfaceElevated: card,
    card,
    text,
    textSecondary: muted,
    muted,
    border,
    button: hex,
    buttonText: hsl.l > 50 ? "#000000" : "#ffffff",
    hover: surface,
    active: border,
    selected: border,
    focus: rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l: Math.min(hsl.l + 10, 100), alpha: hsl.alpha })),
    glow,
    progress: hex,
    visualizer: hex,
    divider: border,
    icon: text,
  } satisfies Partial<ColorTokens>;
}
