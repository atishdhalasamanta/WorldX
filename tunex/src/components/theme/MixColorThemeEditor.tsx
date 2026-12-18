"use client";

import { useState, useEffect, useMemo as useReactMemo } from "react";
import { ChevronDown, Search, Plus, X } from "lucide-react";

export interface MixColorThemeEditorProps {
  value: Record<string, unknown> | null;
  onChange: (theme: Record<string, unknown> | null) => void;
  previewMode?: "song" | "playlist" | "artist" | "movie";
}

interface NamedColor {
  name: string;
  hex: string;
}

interface ColorCategory {
  label: string;
  colors: NamedColor[];
}

const COLOR_CATEGORIES: ColorCategory[] = [
  {
    label: "Red",
    colors: [
      { name: "Red", hex: "#EF4444" },
      { name: "Crimson", hex: "#DC143C" },
      { name: "Scarlet", hex: "#FF2400" },
      { name: "Ruby", hex: "#E0115F" },
      { name: "Cherry", hex: "#DE3163" },
      { name: "Carmine", hex: "#960018" },
      { name: "Burgundy", hex: "#800020" },
      { name: "Maroon", hex: "#800000" },
      { name: "Wine", hex: "#722F37" },
      { name: "Brick", hex: "#B22222" },
      { name: "Vermilion", hex: "#E34234" },
    ],
  },
  {
    label: "Pink",
    colors: [
      { name: "Pink", hex: "#EC4899" },
      { name: "Rose", hex: "#F43F5E" },
      { name: "Baby Pink", hex: "#F4C2C2" },
      { name: "Blush", hex: "#DE5D83" },
      { name: "Hot Pink", hex: "#FF69B4" },
      { name: "Neon Pink", hex: "#FF10F0" },
      { name: "Magenta", hex: "#FF00FF" },
      { name: "Fuchsia", hex: "#C154C1" },
      { name: "Raspberry", hex: "#E30B5D" },
      { name: "Watermelon", hex: "#FC6C85" },
    ],
  },
  {
    label: "Orange",
    colors: [
      { name: "Orange", hex: "#F97316" },
      { name: "Tangerine", hex: "#F28500" },
      { name: "Mandarin", hex: "#FF5C00" },
      { name: "Coral", hex: "#FF7F50" },
      { name: "Peach", hex: "#FFCBA4" },
      { name: "Apricot", hex: "#FBCEB1" },
      { name: "Pumpkin", hex: "#FF7518" },
      { name: "Burnt Orange", hex: "#CC5500" },
      { name: "Amber", hex: "#FFBF00" },
    ],
  },
  {
    label: "Yellow",
    colors: [
      { name: "Yellow", hex: "#EAB308" },
      { name: "Lemon", hex: "#FFF44F" },
      { name: "Canary", hex: "#FFEF00" },
      { name: "Sunshine", hex: "#FFFD37" },
      { name: "Gold", hex: "#FFD700" },
      { name: "Golden", hex: "#FFDF00" },
      { name: "Saffron", hex: "#F4C430" },
      { name: "Honey", hex: "#EB9605" },
      { name: "Mustard", hex: "#FFDB58" },
      { name: "Champagne", hex: "#F7E7CE" },
    ],
  },
  {
    label: "Green",
    colors: [
      { name: "Green", hex: "#22C55E" },
      { name: "Lime", hex: "#84CC16" },
      { name: "Neon Green", hex: "#39FF14" },
      { name: "Mint", hex: "#3EB489" },
      { name: "Mint Green", hex: "#98FF98" },
      { name: "Seafoam", hex: "#78E08F" },
      { name: "Spring Green", hex: "#00FF7F" },
      { name: "Emerald", hex: "#50C878" },
      { name: "Jade", hex: "#00A86B" },
      { name: "Moss", hex: "#8A9A5B" },
      { name: "Olive", hex: "#808000" },
      { name: "Fern", hex: "#4F7942" },
      { name: "Forest", hex: "#228B22" },
      { name: "Pine", hex: "#2E8B57" },
      { name: "Hunter", hex: "#355E3B" },
      { name: "Sage", hex: "#BCB88A" },
      { name: "Pistachio", hex: "#93C572" },
    ],
  },
  {
    label: "Cyan",
    colors: [
      { name: "Cyan", hex: "#06B6D4" },
      { name: "Aqua", hex: "#00FFFF" },
      { name: "Turquoise", hex: "#40E0D0" },
      { name: "Teal", hex: "#008080" },
      { name: "Electric Cyan", hex: "#00FFFF" },
      { name: "Neon Cyan", hex: "#00FFFF" },
      { name: "Ice Cyan", hex: "#D6F4F4" },
      { name: "Arctic Cyan", hex: "#72E8E8" },
    ],
  },
  {
    label: "Blue",
    colors: [
      { name: "Blue", hex: "#3B82F6" },
      { name: "Baby Blue", hex: "#89CFF0" },
      { name: "Sky Blue", hex: "#87CEEB" },
      { name: "Powder Blue", hex: "#B0E0E6" },
      { name: "Azure", hex: "#007FFF" },
      { name: "Cerulean", hex: "#007BA7" },
      { name: "Cyan Blue", hex: "#00FFFF" },
      { name: "Electric Blue", hex: "#7DF9FF" },
      { name: "Neon Blue", hex: "#00BFFF" },
      { name: "Royal Blue", hex: "#4169E1" },
      { name: "Sapphire", hex: "#0F52BA" },
      { name: "Cobalt", hex: "#0047AB" },
      { name: "Ultramarine", hex: "#120A8F" },
      { name: "Navy", hex: "#000080" },
      { name: "Midnight Blue", hex: "#191970" },
      { name: "Ocean Blue", hex: "#009DC4" },
      { name: "Deep Blue", hex: "#00416A" },
    ],
  },
  {
    label: "Purple",
    colors: [
      { name: "Purple", hex: "#A855F7" },
      { name: "Lavender", hex: "#B57EDC" },
      { name: "Lilac", hex: "#C8A2C8" },
      { name: "Mauve", hex: "#E0B0FF" },
      { name: "Violet", hex: "#8B00FF" },
      { name: "Electric Violet", hex: "#8B00FF" },
      { name: "Neon Violet", hex: "#8F00FF" },
      { name: "Royal Purple", hex: "#7851A9" },
      { name: "Amethyst", hex: "#9966CC" },
      { name: "Plum", hex: "#DDA0DD" },
      { name: "Grape", hex: "#6F2DA8" },
      { name: "Eggplant", hex: "#614051" },
      { name: "Indigo", hex: "#4B0082" },
    ],
  },
  {
    label: "Brown",
    colors: [
      { name: "Brown", hex: "#A52A2A" },
      { name: "Tan", hex: "#D2B48C" },
      { name: "Beige", hex: "#F5F5DC" },
      { name: "Camel", hex: "#C19A6B" },
      { name: "Caramel", hex: "#FFD59A" },
      { name: "Chestnut", hex: "#954535" },
      { name: "Cocoa", hex: "#7B3F00" },
      { name: "Chocolate", hex: "#7B3F00" },
      { name: "Coffee", hex: "#6F4E37" },
      { name: "Mocha", hex: "#3E2723" },
      { name: "Umber", hex: "#635147" },
      { name: "Sienna", hex: "#A0522D" },
      { name: "Terracotta", hex: "#E2725B" },
      { name: "Copper", hex: "#B87333" },
      { name: "Bronze", hex: "#CD7F32" },
    ],
  },
  {
    label: "White",
    colors: [
      { name: "White", hex: "#FFFFFF" },
      { name: "Snow", hex: "#FFFAFA" },
      { name: "Ivory", hex: "#FFFFF0" },
      { name: "Cream", hex: "#FFFDD0" },
      { name: "Pearl", hex: "#EAE0C8" },
      { name: "Milk", hex: "#FCFCED" },
      { name: "Off White", hex: "#FAF9F6" },
      { name: "Warm White", hex: "#F5F5F0" },
      { name: "Cool White", hex: "#F8F8FF" },
    ],
  },
  {
    label: "Black",
    colors: [
      { name: "Black", hex: "#000000" },
      { name: "Obsidian", hex: "#0B0B0B" },
      { name: "Jet Black", hex: "#0A0A0A" },
      { name: "Onyx", hex: "#353839" },
      { name: "Ink", hex: "#060606" },
      { name: "Midnight Black", hex: "#0D0D0D" },
    ],
  },
  {
    label: "Gray",
    colors: [
      { name: "Light Gray", hex: "#D3D3D3" },
      { name: "Gray", hex: "#808080" },
      { name: "Dark Gray", hex: "#4A4A4A" },
      { name: "Slate", hex: "#708090" },
      { name: "Ash", hex: "#B2BEB5" },
      { name: "Silver", hex: "#C0C0C0" },
      { name: "Steel", hex: "#71797E" },
      { name: "Smoke", hex: "#848884" },
      { name: "Gunmetal", hex: "#2C3539" },
      { name: "Graphite", hex: "#383838" },
      { name: "Charcoal", hex: "#36454F" },
    ],
  },
  {
    label: "Neon",
    colors: [
      { name: "Neon Red", hex: "#FF3131" },
      { name: "Neon Pink", hex: "#FF10F0" },
      { name: "Neon Orange", hex: "#FF5C00" },
      { name: "Neon Yellow", hex: "#FFFF33" },
      { name: "Neon Green", hex: "#39FF14" },
      { name: "Neon Cyan", hex: "#00FFFF" },
      { name: "Neon Blue", hex: "#00BFFF" },
      { name: "Neon Purple", hex: "#BC13FE" },
    ],
  },
  {
    label: "Electric",
    colors: [
      { name: "Electric Red", hex: "#FF0000" },
      { name: "Electric Pink", hex: "#FF6EFF" },
      { name: "Electric Orange", hex: "#FF5C00" },
      { name: "Electric Green", hex: "#00FF41" },
      { name: "Electric Cyan", hex: "#00FFFF" },
      { name: "Electric Blue", hex: "#7DF9FF" },
      { name: "Electric Violet", hex: "#8F00FF" },
    ],
  },
  {
    label: "Cyber",
    colors: [
      { name: "Cyber", hex: "#FF00FF" },
      { name: "Cyber Blue", hex: "#00D9FF" },
      { name: "Cyber Cyan", hex: "#00FFE5" },
      { name: "Cyber Purple", hex: "#BC13FE" },
      { name: "Cyber Pink", hex: "#FF10F0" },
      { name: "Cyber Green", hex: "#39FF14" },
    ],
  },
  {
    label: "Futuristic",
    colors: [
      { name: "Aurora", hex: "#7FFFD4" },
      { name: "Plasma", hex: "#9D00FF" },
      { name: "Quantum", hex: "#00FFFF" },
      { name: "Galaxy", hex: "#2E0854" },
      { name: "Cosmic", hex: "#963D7F" },
      { name: "Deep Space", hex: "#1B1B3A" },
      { name: "Solar", hex: "#FFD700" },
      { name: "Lunar", hex: "#C9C9C9" },
      { name: "Ocean", hex: "#009DC4" },
      { name: "Sunset", hex: "#FD5E53" },
      { name: "Midnight", hex: "#191970" },
      { name: "Arctic", hex: "#72E8E8" },
      { name: "Holographic", hex: "#00FFFF" },
      { name: "Synthwave", hex: "#FF71CE" },
      { name: "Digital", hex: "#00FF41" },
      { name: "Future", hex: "#BC13FE" },
    ],
  },
  {
    label: "Mix",
    colors: [
      { name: "Blue + Purple", hex: "linear-gradient(135deg, #3B82F6, #A855F7)" },
      { name: "Pink + Purple", hex: "linear-gradient(135deg, #EC4899, #A855F7)" },
      { name: "Cyan + Blue", hex: "linear-gradient(135deg, #06B6D4, #3B82F6)" },
      { name: "Orange + Pink", hex: "linear-gradient(135deg, #F97316, #EC4899)" },
      { name: "Red + Orange", hex: "linear-gradient(135deg, #EF4444, #F97316)" },
      { name: "Green + Cyan", hex: "linear-gradient(135deg, #22C55E, #06B6D4)" },
      { name: "Yellow + Orange", hex: "linear-gradient(135deg, #EAB308, #F97316)" },
      { name: "Purple + Pink", hex: "linear-gradient(135deg, #A855F7, #EC4899)" },
      { name: "Blue + Cyan", hex: "linear-gradient(135deg, #3B82F6, #06B6D4)" },
      { name: "Red + Purple", hex: "linear-gradient(135deg, #EF4444, #A855F7)" },
    ],
  },
];

const GRADIENT_PRESETS = [
  { name: "Cyan to Purple", stops: ["#06B6D4", "#A855F7"], angle: 135 },
  { name: "Pink to Blue", stops: ["#EC4899", "#3B82F6"], angle: 135 },
  { name: "Orange to Purple", stops: ["#F97316", "#A855F7"], angle: 135 },
  { name: "Green to Blue", stops: ["#22C55E", "#3B82F6"], angle: 135 },
  { name: "Red to Orange", stops: ["#EF4444", "#F97316"], angle: 135 },
  { name: "Purple to Pink", stops: ["#A855F7", "#EC4899"], angle: 135 },
  { name: "Cyan to Blue", stops: ["#06B6D4", "#3B82F6"], angle: 135 },
  { name: "Yellow to Orange", stops: ["#EAB308", "#F97316"], angle: 135 },
  { name: "Blue to Green", stops: ["#3B82F6", "#22C55E"], angle: 135 },
  { name: "Pink to Red", stops: ["#EC4899", "#EF4444"], angle: 135 },
];

const ALL_COLORS: NamedColor[] = (() => {
  const map = new Map<string, NamedColor>();
  for (const cat of COLOR_CATEGORIES) {
    for (const c of cat.colors) {
      if (!map.has(c.name)) map.set(c.name, c);
    }
  }
  return Array.from(map.values());
})();

export default function MixColorThemeEditor({ value, onChange, previewMode: _previewMode = "song" }: MixColorThemeEditorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Red");
  const [customHex, setCustomHex] = useState("");
  const [customR, setCustomR] = useState("255");
  const [customG, setCustomG] = useState("0");
  const [customB, setCustomB] = useState("0");
  const [useCustomColor, setUseCustomColor] = useState(false);
  const [mixColors, setMixColors] = useState<NamedColor[]>([]);
  const [useMix, setUseMix] = useState(false);
  const [gradientStops, setGradientStops] = useState<{ color: string; position: number }[]>([
    { color: "#06B6D4", position: 0 },
    { color: "#A855F7", position: 100 },
  ]);
  const [gradientType, setGradientType] = useState<"linear" | "radial" | "conic">("linear");
  const [gradientAngle, setGradientAngle] = useState(135);
  const [useGradient, setUseGradient] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (!value) return;
    const mode = value.mode || "solid";
    if (mode === "gradient" && value.gradient) {
      const g = value.gradient as { type?: string; angle?: number; stops?: Array<{ color: string; position: number }> };
      setGradientType(g.type === "radial" ? "radial" : g.type === "conic" ? "conic" : "linear");
      setGradientAngle(g.angle || 135);
      setGradientStops((g.stops || []).map((s) => ({ color: s.color, position: s.position })));
      setUseGradient(true);
      setUseMix(false);
      setUseCustomColor(false);
    } else if (mode === "mixed") {
      setUseMix(true);
      setUseGradient(false);
      setUseCustomColor(false);
    } else if (mode === "solid" && value.primary) {
      const hex = String(value.primary);
      setCustomHex(hex);
      setCustomR(parseInt(hex.slice(1, 3), 16).toString());
      setCustomG(parseInt(hex.slice(3, 5), 16).toString());
      setCustomB(parseInt(hex.slice(5, 7), 16).toString());
      setUseCustomColor(true);
      setUseMix(false);
      setUseGradient(false);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [value]);

  const filteredCategories = useReactMemo(() => {
    if (!searchQuery.trim()) return COLOR_CATEGORIES;
    const q = searchQuery.toLowerCase();
    return COLOR_CATEGORIES.map((cat) => ({
      ...cat,
      colors: cat.colors.filter((c) => c.name.toLowerCase().includes(q) || c.hex.toLowerCase().includes(q)),
    })).filter((cat) => cat.colors.length > 0);
  }, [searchQuery]);

  function adjustBrightness(hex: string, percent: number): string {
    const num = parseInt(hex.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.max(0, Math.min(255, (num >> 16) + amt));
    const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff00) + amt));
    const B = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
    return "#" + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
  }

  function handleSelectColor(color: NamedColor) {
    if (color.hex.startsWith("linear-gradient")) {
      const match = color.hex.match(/linear-gradient\((\d+)deg,\s*([^,]+),\s*([^)]+)\)/);
      if (match) {
        const angle = parseInt(match[1]);
        const stop1 = match[2].trim();
        const stop2 = match[3].trim();
        setGradientType("linear");
        setGradientAngle(angle);
        setGradientStops([
          { color: stop1, position: 0 },
          { color: stop2, position: 100 },
        ]);
        setUseGradient(true);
        setUseMix(false);
        setUseCustomColor(false);
        onChange({
          mode: "gradient",
          primary: stop1,
          secondary: stop2,
          gradient: {
            type: "linear",
            angle,
            stops: [
              { color: stop1, position: 0 },
              { color: stop2, position: 100 },
            ],
          },
        });
      }
    } else {
      setUseCustomColor(true);
      setUseMix(false);
      setUseGradient(false);
      setCustomHex(color.hex);
      setCustomR(parseInt(color.hex.slice(1, 3), 16).toString());
      setCustomG(parseInt(color.hex.slice(3, 5), 16).toString());
      setCustomB(parseInt(color.hex.slice(5, 7), 16).toString());
      onChange({
        mode: "solid",
        primary: color.hex,
        secondary: adjustBrightness(color.hex, -20),
        accent: adjustBrightness(color.hex, 20),
      });
    }
  }

  function handleCustomHexChange(hex: string) {
    setCustomHex(hex);
    if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      setCustomR(parseInt(hex.slice(1, 3), 16).toString());
      setCustomG(parseInt(hex.slice(3, 5), 16).toString());
      setCustomB(parseInt(hex.slice(5, 7), 16).toString());
      setUseCustomColor(true);
      setUseMix(false);
      setUseGradient(false);
      onChange({
        mode: "solid",
        primary: hex,
        secondary: adjustBrightness(hex, -20),
        accent: adjustBrightness(hex, 20),
      });
    }
  }

  function handleRgbChange() {
    const r = parseInt(customR) || 0;
    const g = parseInt(customG) || 0;
    const b = parseInt(customB) || 0;
    const hex = "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
    setCustomHex(hex);
    setUseCustomColor(true);
    setUseMix(false);
    setUseGradient(false);
    onChange({
      mode: "solid",
      primary: hex,
      secondary: adjustBrightness(hex, -20),
      accent: adjustBrightness(hex, 20),
    });
  }

  function handleAddMixColor(color: NamedColor) {
    if (mixColors.length >= 4) return;
    if (mixColors.some((c) => c.name === color.name)) return;
    const next = [...mixColors, color];
    setMixColors(next);
    setUseMix(true);
    setUseCustomColor(false);
    setUseGradient(false);
    const primary = next[0]?.hex || "#6366f1";
    const secondary = next[1]?.hex || "#a855f7";
    const accent = next[2]?.hex || "#06B6D4";
    onChange({
      mode: "mixed",
      primary,
      secondary,
      accent,
    });
  }

  function handleRemoveMixColor(index: number) {
    const next = mixColors.filter((_, i) => i !== index);
    setMixColors(next);
    if (next.length === 0) {
      setUseMix(false);
    } else {
      const primary = next[0]?.hex || "#6366f1";
      const secondary = next[1]?.hex || "#a855f7";
      const accent = next[2]?.hex || "#06B6D4";
      onChange({
        mode: "mixed",
        primary,
        secondary,
        accent,
      });
    }
  }

  function handleGradientPreset(preset: { name: string; stops: string[]; angle: number }) {
    setGradientType("linear");
    setGradientAngle(preset.angle);
    setGradientStops([
      { color: preset.stops[0], position: 0 },
      { color: preset.stops[1] || preset.stops[0], position: 100 },
    ]);
    setUseGradient(true);
    setUseMix(false);
    setUseCustomColor(false);
    onChange({
      mode: "gradient",
      primary: preset.stops[0],
      secondary: preset.stops[1] || preset.stops[0],
      gradient: {
        type: "linear",
        angle: preset.angle,
        stops: [
          { color: preset.stops[0], position: 0 },
          { color: preset.stops[1] || preset.stops[0], position: 100 },
        ],
      },
    });
  }

  function handleGradientStopChange(index: number, field: "color" | "position", value: string | number) {
    setGradientStops((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      setUseGradient(true);
      setUseMix(false);
      setUseCustomColor(false);
      onChange({
        mode: "gradient",
        primary: next[0]?.color || "#6366f1",
        secondary: next[1]?.color || "#a855f7",
        accent: next[2]?.color || "#06B6D4",
        gradient: {
          type: gradientType,
          angle: gradientAngle,
          stops: next.filter((s) => s.color).map((s) => ({ color: s.color, position: s.position })),
        },
      });
      return next;
    });
  }

  function handleAddGradientStop() {
    if (gradientStops.length >= 4) return;
    const newStop = { color: "#E879F9", position: 50 };
    setGradientStops([...gradientStops, newStop]);
  }

  function handleRemoveGradientStop(index: number) {
    if (gradientStops.length <= 2) return;
    const next = gradientStops.filter((_, i) => i !== index);
    setGradientStops(next);
  }

  function handleClearTheme() {
    setUseCustomColor(false);
    setUseMix(false);
    setUseGradient(false);
    setCustomHex("");
    setMixColors([]);
    setGradientStops([
      { color: "#06B6D4", position: 0 },
      { color: "#A855F7", position: 100 },
    ]);
    onChange(null);
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-400/60" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search colors..."
          className="w-full rounded-lg border border-violet-500/20 bg-violet-950/40 py-2 pl-9 pr-3 text-sm text-tx-primary placeholder:text-violet-300/50 focus:border-cyan-500/50 focus:outline-none"
        />
      </div>

      {/* Category selector */}
      <div className="relative">
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="w-full rounded-lg border border-violet-500/20 bg-violet-950/40 py-2 px-3 text-sm text-tx-primary focus:border-cyan-500/50 focus:outline-none appearance-none cursor-pointer"
        >
          {COLOR_CATEGORIES.map((cat) => (
            <option key={cat.label} value={cat.label}>
              {cat.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-violet-400/60 pointer-events-none" />
      </div>

      {/* Color grid for selected category */}
      <div className="grid grid-cols-6 gap-1.5">
        {(filteredCategories.find((c) => c.label === selectedCategory)?.colors || []).map((color) => (
          <button
            key={color.name}
            type="button"
            onClick={() => handleSelectColor(color)}
            className={`group relative h-8 w-full rounded-md border border-white/10 transition-all hover:scale-110 hover:border-white/30 ${
              customHex === color.hex && useCustomColor ? "ring-2 ring-cyan-400" : ""
            }`}
            style={{ background: color.hex }}
            title={color.name}
          />
        ))}
      </div>

      {/* Custom Color */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={customHex || "#6366f1"}
            onChange={(e) => handleCustomHexChange(e.target.value.toUpperCase())}
            className="h-8 w-8 cursor-pointer rounded-md border border-violet-500/20 bg-transparent"
          />
          <input
            type="text"
            value={customHex}
            onChange={(e) => handleCustomHexChange(e.target.value.toUpperCase())}
            placeholder="#6366F1"
            className="flex-1 rounded-lg border border-violet-500/20 bg-violet-950/40 py-1.5 px-3 text-sm text-tx-primary placeholder:text-violet-300/50 focus:border-cyan-500/50 focus:outline-none uppercase"
          />
          <button
            type="button"
            onClick={() => setUseCustomColor(!useCustomColor)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              useCustomColor
                ? "bg-cyan-600 text-tx-primary"
                : "border border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
            }`}
          >
            {useCustomColor ? "Active" : "Custom"}
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-[10px] text-violet-300/60">R</label>
            <input
              type="number"
              min="0"
              max="255"
              value={customR}
              onChange={(e) => { setCustomR(e.target.value); handleRgbChange(); }}
              className="w-full rounded-md border border-violet-500/20 bg-violet-950/40 py-1 px-2 text-xs text-tx-primary focus:border-cyan-500/50 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] text-violet-300/60">G</label>
            <input
              type="number"
              min="0"
              max="255"
              value={customG}
              onChange={(e) => { setCustomG(e.target.value); handleRgbChange(); }}
              className="w-full rounded-md border border-violet-500/20 bg-violet-950/40 py-1 px-2 text-xs text-tx-primary focus:border-cyan-500/50 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] text-violet-300/60">B</label>
            <input
              type="number"
              min="0"
              max="255"
              value={customB}
              onChange={(e) => { setCustomB(e.target.value); handleRgbChange(); }}
              className="w-full rounded-md border border-violet-500/20 bg-violet-950/40 py-1 px-2 text-xs text-tx-primary focus:border-cyan-500/50 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Mix Colors */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-violet-200/80">Mix Colors</span>
          <button
            type="button"
            onClick={() => setUseMix(!useMix)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              useMix
                ? "bg-cyan-600 text-tx-primary"
                : "border border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
            }`}
          >
            {useMix ? "Active" : "Mix"}
          </button>
        </div>
        {useMix && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {mixColors.map((color, index) => (
                <div
                  key={color.name}
                  className="relative h-8 w-8 rounded-md border border-white/10"
                  style={{ background: color.hex }}
                  title={color.name}
                >
                  <button
                    type="button"
                    onClick={() => handleRemoveMixColor(index)}
                    className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-red-500 text-tx-primary"
                  >
                    <X className="size-2.5" />
                  </button>
                </div>
              ))}
              {mixColors.length < 4 && (
                <div className="relative">
                  <select
                    onChange={(e) => {
                      const found = ALL_COLORS.find((c) => c.name === e.target.value);
                      if (found) handleAddMixColor(found);
                      e.target.value = "";
                    }}
                    className="h-8 w-8 appearance-none rounded-md border border-dashed border-violet-500/30 bg-transparent text-transparent cursor-pointer"
                    defaultValue=""
                  >
                    <option value="" disabled>+</option>
                    {ALL_COLORS.filter((c) => !mixColors.some((m) => m.name === c.name)).map((c) => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                  <Plus className="absolute inset-0 m-auto size-3.5 text-violet-400/60 pointer-events-none" />
                </div>
              )}
            </div>
            <p className="text-[10px] text-violet-300/50">{mixColors.length}/4 colors selected</p>
          </div>
        )}
      </div>

      {/* Gradient */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-violet-200/80">Gradient</span>
          <button
            type="button"
            onClick={() => setUseGradient(!useGradient)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              useGradient
                ? "bg-cyan-600 text-tx-primary"
                : "border border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
            }`}
          >
            {useGradient ? "Active" : "Gradient"}
          </button>
        </div>
        {useGradient && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <select
                value={gradientType}
                onChange={(e) => {
                  setGradientType(e.target.value as "linear" | "radial" | "conic");
                }}
                className="flex-1 rounded-lg border border-violet-500/20 bg-violet-950/40 py-1.5 px-3 text-xs text-tx-primary focus:border-cyan-500/50 focus:outline-none appearance-none cursor-pointer"
              >
                <option value="linear">Linear</option>
                <option value="radial">Radial</option>
                <option value="conic">Conic</option>
              </select>
              <input
                type="number"
                min="0"
                max="360"
                value={gradientAngle}
                onChange={(e) => {
                  const angle = parseInt(e.target.value) || 0;
                  setGradientAngle(angle);
                }}
                className="w-16 rounded-lg border border-violet-500/20 bg-violet-950/40 py-1.5 px-3 text-xs text-tx-primary focus:border-cyan-500/50 focus:outline-none"
                title="Angle (degrees)"
              />
              <span className="text-xs text-violet-300/60 self-center">°</span>
            </div>
            <div className="space-y-1.5">
              {gradientStops.map((stop, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={stop.color}
                    onChange={(e) => handleGradientStopChange(index, "color", e.target.value)}
                    className="h-7 w-7 cursor-pointer rounded-md border border-violet-500/20 bg-transparent"
                  />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={stop.position}
                    onChange={(e) => handleGradientStopChange(index, "position", parseInt(e.target.value) || 0)}
                    className="w-14 rounded-lg border border-violet-500/20 bg-violet-950/40 py-1 px-2 text-xs text-tx-primary focus:border-cyan-500/50 focus:outline-none"
                  />
                  <span className="text-[10px] text-violet-300/50">%</span>
                  {gradientStops.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveGradientStop(index)}
                      className="text-red-400 hover:text-red-300"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {gradientStops.length < 4 && (
              <button
                type="button"
                onClick={handleAddGradientStop}
                className="flex items-center gap-1 text-xs text-violet-300/60 hover:text-violet-200/80"
              >
                <Plus className="size-3.5" />
                Add stop
              </button>
            )}
            {/* Gradient presets */}
            <div className="grid grid-cols-5 gap-1 pt-1">
              {GRADIENT_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleGradientPreset(preset)}
                  className="h-6 w-full rounded-md border border-white/10 hover:border-white/30 transition-all"
                  style={{
                    background: `linear-gradient(135deg, ${preset.stops[0]}, ${preset.stops[1]})`,
                  }}
                  title={preset.name}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Clear */}
      <button
        type="button"
        onClick={handleClearTheme}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/20 py-2 text-xs text-violet-300/60 hover:bg-violet-950/30 hover:text-violet-200/80 transition-colors"
      >
        <X className="size-3.5" />
        Clear Theme
      </button>
    </div>
  );
}
