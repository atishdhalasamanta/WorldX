export interface NamedColor {
  name: string;
  hex: string;
  family: string;
  category: ThemeColorCategory;
}

export type ThemeColorCategory =
  | "solid"
  | "gradient"
  | "mixed"
  | "neon"
  | "pastel"
  | "dark"
  | "light"
  | "metallic"
  | "futuristic"
  | "warm"
  | "cool"
  | "harmony";

export const NAMED_COLORS: NamedColor[] = [
  { name: "Crimson", hex: "#dc143c", family: "red", category: "solid" },
  { name: "Scarlet", hex: "#ff2400", family: "red", category: "solid" },
  { name: "Ruby", hex: "#e0115f", family: "red", category: "solid" },
  { name: "Cherry", hex: "#de3163", family: "red", category: "solid" },
  { name: "Burgundy", hex: "#800020", family: "red", category: "dark" },
  { name: "Maroon", hex: "#800000", family: "red", category: "dark" },
  { name: "Wine", hex: "#722f37", family: "red", category: "dark" },
  { name: "Brick", hex: "#b22222", family: "red", category: "solid" },
  { name: "Vermilion", hex: "#e34234", family: "red", category: "solid" },
  { name: "Carmine", hex: "#960018", family: "red", category: "solid" },
  { name: "Coral", hex: "#ff7f50", family: "red", category: "warm" },
  { name: "Salmon", hex: "#fa8072", family: "red", category: "warm" },
  { name: "Rose", hex: "#ff007f", family: "red", category: "solid" },
  { name: "Raspberry", hex: "#e30b5c", family: "red", category: "solid" },
  { name: "Watermelon", hex: "#fc6c85", family: "red", category: "warm" },
  { name: "Baby Pink", hex: "#f4c2c2", family: "pink", category: "pastel" },
  { name: "Blush", hex: "#de5d83", family: "pink", category: "solid" },
  { name: "Rose Pink", hex: "#ff66cc", family: "pink", category: "solid" },
  { name: "Hot Pink", hex: "#ff69b4", family: "pink", category: "neon" },
  { name: "Neon Pink", hex: "#ff00ff", family: "pink", category: "neon" },
  { name: "Magenta", hex: "#ff00ff", family: "pink", category: "neon" },
  { name: "Fuchsia", hex: "#ff00ff", family: "pink", category: "neon" },
  { name: "Cotton Candy", hex: "#ffb7d1", family: "pink", category: "pastel" },
  { name: "Bubblegum", hex: "#ff6cb2", family: "pink", category: "solid" },
  { name: "Peach Pink", hex: "#ffdab9", family: "pink", category: "pastel" },
  { name: "Tangerine", hex: "#ff9966", family: "orange", category: "warm" },
  { name: "Mandarin", hex: "#ff9966", family: "orange", category: "warm" },
  { name: "Pumpkin", hex: "#ff7518", family: "orange", category: "warm" },
  { name: "Apricot", hex: "#fbceb1", family: "orange", category: "pastel" },
  { name: "Peach", hex: "#ffcc99", family: "orange", category: "pastel" },
  { name: "Coral Orange", hex: "#ff7f50", family: "orange", category: "warm" },
  { name: "Burnt Orange", hex: "#cc5500", family: "orange", category: "dark" },
  { name: "Amber Orange", hex: "#ffbf00", family: "orange", category: "warm" },
  { name: "Neon Orange", hex: "#ff6600", family: "orange", category: "neon" },
  { name: "Lemon", hex: "#fff44f", family: "yellow", category: "light" },
  { name: "Canary", hex: "#ffef00", family: "yellow", category: "light" },
  { name: "Sunshine", hex: "#ffea00", family: "yellow", category: "warm" },
  { name: "Mustard", hex: "#ffdb58", family: "yellow", category: "warm" },
  { name: "Gold", hex: "#ffd700", family: "yellow", category: "metallic" },
  { name: "Golden", hex: "#ffd700", family: "yellow", category: "metallic" },
  { name: "Saffron", hex: "#f4c430", family: "yellow", category: "warm" },
  { name: "Honey", hex: "#eb9605", family: "yellow", category: "warm" },
  { name: "Champagne", hex: "#f7e7ce", family: "yellow", category: "pastel" },
  { name: "Neon Yellow", hex: "#ffff00", family: "yellow", category: "neon" },
  { name: "Lime", hex: "#00ff00", family: "green", category: "neon" },
  { name: "Neon Green", hex: "#39ff14", family: "green", category: "neon" },
  { name: "Mint", hex: "#98ff98", family: "green", category: "pastel" },
  { name: "Mint Green", hex: "#98fb98", family: "green", category: "pastel" },
  { name: "Seafoam", hex: "#93e9be", family: "green", category: "pastel" },
  { name: "Spring Green", hex: "#00ff7f", family: "green", category: "neon" },
  { name: "Emerald", hex: "#50c878", family: "green", category: "solid" },
  { name: "Jade", hex: "#00a86b", family: "green", category: "solid" },
  { name: "Moss", hex: "#8a9a5b", family: "green", category: "dark" },
  { name: "Olive", hex: "#808000", family: "green", category: "dark" },
  { name: "Fern", hex: "#4f7942", family: "green", category: "dark" },
  { name: "Forest", hex: "#228b22", family: "green", category: "dark" },
  { name: "Pine", hex: "#01796f", family: "green", category: "dark" },
  { name: "Hunter", hex: "#355e3b", family: "green", category: "dark" },
  { name: "Sage", hex: "#bcb88a", family: "green", category: "pastel" },
  { name: "Pistachio", hex: "#93c572", family: "green", category: "pastel" },
  { name: "Aqua", hex: "#00ffff", family: "cyan", category: "neon" },
  { name: "Turquoise", hex: "#40e0d0", family: "cyan", category: "solid" },
  { name: "Teal", hex: "#008080", family: "cyan", category: "solid" },
  { name: "Mint Cyan", hex: "#a0e7c0", family: "cyan", category: "pastel" },
  { name: "Electric Cyan", hex: "#00d2ff", family: "cyan", category: "neon" },
  { name: "Neon Cyan", hex: "#00ffff", family: "cyan", category: "neon" },
  { name: "Ice Cyan", hex: "#d4f1f9", family: "cyan", category: "light" },
  { name: "Arctic Cyan", hex: "#a2f7f7", family: "cyan", category: "light" },
  { name: "Baby Blue", hex: "#89cff0", family: "blue", category: "pastel" },
  { name: "Sky Blue", hex: "#87ceeb", family: "blue", category: "light" },
  { name: "Powder Blue", hex: "#b0e0e6", family: "blue", category: "pastel" },
  { name: "Azure", hex: "#007fff", family: "blue", category: "solid" },
  { name: "Cerulean", hex: "#007ba7", family: "blue", category: "solid" },
  { name: "Cyan Blue", hex: "#00ced1", family: "blue", category: "solid" },
  { name: "Electric Blue", hex: "#7df9ff", family: "blue", category: "neon" },
  { name: "Neon Blue", hex: "#00bfff", family: "blue", category: "neon" },
  { name: "Royal Blue", hex: "#4169e1", family: "blue", category: "solid" },
  { name: "Sapphire", hex: "#0f52ba", family: "blue", category: "solid" },
  { name: "Cobalt", hex: "#0047ab", family: "blue", category: "solid" },
  { name: "Ultramarine", hex: "#3f00ff", family: "blue", category: "solid" },
  { name: "Navy", hex: "#000080", family: "blue", category: "dark" },
  { name: "Midnight Blue", hex: "#191970", family: "blue", category: "dark" },
  { name: "Ocean Blue", hex: "#009dc4", family: "blue", category: "solid" },
  { name: "Deep Blue", hex: "#0047ab", family: "blue", category: "dark" },
  { name: "Lavender", hex: "#e6e6fa", family: "purple", category: "pastel" },
  { name: "Lilac", hex: "#c8a2c8", family: "purple", category: "pastel" },
  { name: "Mauve", hex: "#e0b0ff", family: "purple", category: "pastel" },
  { name: "Violet", hex: "#8f00ff", family: "purple", category: "solid" },
  { name: "Electric Violet", hex: "#8b00ff", family: "purple", category: "neon" },
  { name: "Neon Violet", hex: "#bf00ff", family: "purple", category: "neon" },
  { name: "Purple", hex: "#800080", family: "purple", category: "solid" },
  { name: "Royal Purple", hex: "#7851a9", family: "purple", category: "solid" },
  { name: "Amethyst", hex: "#9966cc", family: "purple", category: "solid" },
  { name: "Plum", hex: "#8e4585", family: "purple", category: "solid" },
  { name: "Grape", hex: "#6f2da8", family: "purple", category: "solid" },
  { name: "Eggplant", hex: "#614051", family: "purple", category: "dark" },
  { name: "Indigo", hex: "#4b0082", family: "purple", category: "dark" },
  { name: "Hot Magenta", hex: "#ff00ff", family: "magenta", category: "neon" },
  { name: "Electric Magenta", hex: "#ff00ff", family: "magenta", category: "neon" },
  { name: "Neon Magenta", hex: "#ff00ff", family: "magenta", category: "neon" },
  { name: "Deep Magenta", hex: "#cc0099", family: "magenta", category: "solid" },
  { name: "Dark Magenta", hex: "#8b008b", family: "magenta", category: "dark" },
  { name: "Tan", hex: "#d2b48c", family: "brown", category: "warm" },
  { name: "Beige", hex: "#f5f5dc", family: "brown", category: "light" },
  { name: "Camel", hex: "#c69c6d", family: "brown", category: "warm" },
  { name: "Caramel", hex: "#ffd59a", family: "brown", category: "warm" },
  { name: "Chestnut", hex: "#954535", family: "brown", category: "dark" },
  { name: "Cocoa", hex: "#7b3f00", family: "brown", category: "dark" },
  { name: "Chocolate", hex: "#7b3f00", family: "brown", category: "dark" },
  { name: "Coffee", hex: "#6f4e37", family: "brown", category: "dark" },
  { name: "Mocha", hex: "#967969", family: "brown", category: "dark" },
  { name: "Umber", hex: "#635147", family: "brown", category: "dark" },
  { name: "Sienna", hex: "#a0522d", family: "brown", category: "warm" },
  { name: "Terracotta", hex: "#e2725b", family: "brown", category: "warm" },
  { name: "Copper", hex: "#b87333", family: "brown", category: "metallic" },
  { name: "Bronze", hex: "#cd7f32", family: "brown", category: "metallic" },
  { name: "Pure White", hex: "#ffffff", family: "white", category: "light" },
  { name: "Snow", hex: "#fffafa", family: "white", category: "light" },
  { name: "Ivory", hex: "#fffff0", family: "white", category: "light" },
  { name: "Cream", hex: "#fffdd0", family: "white", category: "light" },
  { name: "Pearl", hex: "#f0ead6", family: "white", category: "light" },
  { name: "Milk", hex: "#fff9e6", family: "white", category: "light" },
  { name: "Off White", hex: "#f8fafc", family: "white", category: "light" },
  { name: "Warm White", hex: "#f5f5dc", family: "white", category: "light" },
  { name: "Cool White", hex: "#f8f8ff", family: "white", category: "light" },
  { name: "Pure Black", hex: "#000000", family: "black", category: "dark" },
  { name: "Obsidian", hex: "#0c0c0c", family: "black", category: "dark" },
  { name: "Jet Black", hex: "#0a0a0a", family: "black", category: "dark" },
  { name: "Charcoal", hex: "#36454f", family: "black", category: "dark" },
  { name: "Graphite", hex: "#383838", family: "black", category: "dark" },
  { name: "Onyx", hex: "#353839", family: "black", category: "dark" },
  { name: "Ink", hex: "#0a0a0a", family: "black", category: "dark" },
  { name: "Midnight Black", hex: "#0a0a0a", family: "black", category: "dark" },
  { name: "Light Gray", hex: "#d3d3d3", family: "gray", category: "light" },
  { name: "Medium Gray", hex: "#9e9e9e", family: "gray", category: "solid" },
  { name: "Dark Gray", hex: "#4a4a4a", family: "gray", category: "dark" },
  { name: "Slate", hex: "#708090", family: "gray", category: "solid" },
  { name: "Ash", hex: "#b2beb5", family: "gray", category: "light" },
  { name: "Silver", hex: "#c0c0c0", family: "gray", category: "metallic" },
  { name: "Steel", hex: "#71797e", family: "gray", category: "metallic" },
  { name: "Smoke", hex: "#848884", family: "gray", category: "solid" },
  { name: "Gunmetal", hex: "#2a3439", family: "gray", category: "dark" },
  { name: "Rose Gold", hex: "#b76e79", family: "metallic", category: "metallic" },
  { name: "Platinum", hex: "#e5e4e2", family: "metallic", category: "metallic" },
  { name: "Titanium", hex: "#878681", family: "metallic", category: "metallic" },
  { name: "Chrome", hex: "#e0dcd0", family: "metallic", category: "metallic" },
  { name: "Neon Red", hex: "#ff0033", family: "red", category: "neon" },
  { name: "Neon Orange", hex: "#ff6600", family: "orange", category: "neon" },
  { name: "Neon Lime", hex: "#00ff00", family: "green", category: "neon" },
  { name: "Neon Mint", hex: "#00ffaa", family: "green", category: "neon" },
  { name: "Neon Aqua", hex: "#00ffff", family: "cyan", category: "neon" },
  { name: "Electric Red", hex: "#ff2400", family: "red", category: "neon" },
  { name: "Electric Orange", hex: "#ff4500", family: "orange", category: "neon" },
  { name: "Electric Yellow", hex: "#ffff00", family: "yellow", category: "neon" },
  { name: "Electric Green", hex: "#00ff00", family: "green", category: "neon" },
  { name: "Electric Cyan", hex: "#00ffff", family: "cyan", category: "neon" },
  { name: "Electric Blue", hex: "#00bfff", family: "blue", category: "neon" },
  { name: "Electric Violet", hex: "#8b00ff", family: "purple", category: "neon" },
  { name: "Electric Pink", hex: "#ff00ff", family: "pink", category: "neon" },
  { name: "Cyber Pink", hex: "#ff007f", family: "pink", category: "futuristic" },
  { name: "Cyber Blue", hex: "#00ffff", family: "blue", category: "futuristic" },
  { name: "Cyber Purple", hex: "#a855f7", family: "purple", category: "futuristic" },
  { name: "Synthwave Pink", hex: "#ff71ce", family: "pink", category: "futuristic" },
  { name: "Synthwave Blue", hex: "#01cdfe", family: "blue", category: "futuristic" },
  { name: "Synthwave Purple", hex: "#b967ff", family: "purple", category: "futuristic" },
  { name: "Matrix Green", hex: "#00ff41", family: "green", category: "futuristic" },
  { name: "Holographic Blue", hex: "#4dc9f6", family: "blue", category: "futuristic" },
  { name: "Holographic Purple", hex: "#9b59b6", family: "purple", category: "futuristic" },
  { name: "Plasma Pink", hex: "#ff00ff", family: "pink", category: "futuristic" },
  { name: "Plasma Blue", hex: "#00ffff", family: "blue", category: "futuristic" },
  { name: "Aurora Green", hex: "#00ff87", family: "green", category: "futuristic" },
  { name: "Aurora Blue", hex: "#60efff", family: "blue", category: "futuristic" },
  { name: "Galaxy Purple", hex: "#7c3aed", family: "purple", category: "futuristic" },
  { name: "Galaxy Blue", hex: "#3b82f6", family: "blue", category: "futuristic" },
  { name: "Cosmic Pink", hex: "#ec4899", family: "pink", category: "futuristic" },
  { name: "Cosmic Purple", hex: "#a855f7", family: "purple", category: "futuristic" },
  { name: "Deep Space Blue", hex: "#0f172a", family: "blue", category: "futuristic" },
  { name: "Quantum Cyan", hex: "#06b6d4", family: "cyan", category: "futuristic" },
  { name: "Solar Yellow", hex: "#fbbf24", family: "yellow", category: "futuristic" },
  { name: "Lunar Blue", hex: "#6366f1", family: "blue", category: "futuristic" },
  { name: "Arctic Blue", hex: "#a2f7f7", family: "blue", category: "futuristic" },
  { name: "Oceanic Blue", hex: "#009dc4", family: "blue", category: "futuristic" },
  { name: "Stellar Gold", hex: "#ffd700", family: "yellow", category: "futuristic" },
];

export const COLOR_FAMILIES = [
  "red",
  "pink",
  "orange",
  "yellow",
  "green",
  "cyan",
  "blue",
  "purple",
  "magenta",
  "brown",
  "white",
  "black",
  "gray",
];

export const COLOR_CATEGORIES: ThemeColorCategory[] = [
  "solid",
  "gradient",
  "mixed",
  "neon",
  "pastel",
  "dark",
  "light",
  "metallic",
  "futuristic",
  "warm",
  "cool",
  "harmony",
];

export function searchNamedColors(query: string): NamedColor[] {
  const q = query.toLowerCase().trim();
  if (!q) return NAMED_COLORS;
  return NAMED_COLORS.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.family.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
  );
}

export function getColorsByCategory(category: ThemeColorCategory | "all"): NamedColor[] {
  if (category === "all") return NAMED_COLORS;
  return NAMED_COLORS.filter((c) => c.category === category);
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
  if (clean.length === 6 || clean.length === 8) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  return null;
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 6) / 6;
        break;
    }
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  h /= 360;
  s /= 100;
  l /= 100;
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let r: number, g: number, b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

export function getContrastColor(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return "#ffffff";
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.5 ? "#000000" : "#ffffff";
}
