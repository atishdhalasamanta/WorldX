"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useStudioDraft, LivePreview, PREVIEW_MODES, type AppearanceDraft } from "@/components/studio";
import { DEFAULT_COLOR_TOKENS, type ColorTokens } from "@/components/studio/types";
import { motion, AnimatePresence } from "framer-motion";
import { Palette, Layers, Type, MousePointerClick, CircleCheckBig, Save, RotateCcw, Sparkles, Copy, Check, ChevronDown, ChevronRight, X, Plus, Trash2, Contrast } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { hexToRgb, safeHex, rgbToHex, rgbToHsl, hslToRgb, contrastRatio, getContrastRating } from "@/components/studio/color-engine";
import { generateSmartMix } from "@/lib/theme/resolver";

interface CustomPreset {
  id: string;
  name: string;
  tokens: Partial<ColorTokens>;
  createdAt: number;
}

interface PickerState {
  hue: number;
  saturation: number;
  lightness: number;
  alpha: number;
}

const TOKEN_SECTIONS = [
  { id: "brand", label: "Brand", icon: Palette, tokens: ["primary", "secondary", "accent"] as const },
  { id: "background", label: "Background", icon: Layers, tokens: ["background", "surface", "surfaceElevated", "card", "overlay"] as const },
  { id: "text", label: "Text", icon: Type, tokens: ["text", "textSecondary", "muted", "inverseText"] as const },
  { id: "interactive", label: "Interactive", icon: MousePointerClick, tokens: ["hover", "active", "focus", "selected"] as const },
  { id: "status", label: "Status", icon: CircleCheckBig, tokens: ["success", "warning", "error", "info"] as const },
] as const;

const BUILT_IN_PRESETS: Record<string, Partial<ColorTokens>> = {
  "TuneX Default": { ...DEFAULT_COLOR_TOKENS },
  Midnight: {
    primary: "#6366f1",
    secondary: "#8b5cf6",
    accent: "#06B6D4",
    background: "#020617",
    surface: "#0f172a",
    surfaceElevated: "#1e293b",
    card: "#1e293b",
    text: "#f1f5f9",
    textSecondary: "#cbd5e1",
    muted: "#64748b",
    border: "#334155",
    button: "#6366f1",
    buttonText: "#ffffff",
    hover: "#1e293b",
    active: "#334155",
    selected: "#6366f1",
    focus: "#06B6D4",
    glow: "#6366f1",
    progress: "#6366f1",
    visualizer: "#06B6D4",
    divider: "#334155",
    icon: "#94a3b8",
    overlay: "rgba(0,0,0,0.6)",
    success: "#10b981",
    warning: "#f59e0b",
    error: "#ef4444",
    info: "#3b82f6",
    inverseText: "#f8fafc",
  },
  Neon: {
    primary: "#d946ef",
    secondary: "#f97316",
    accent: "#06B6D4",
    background: "#0a0014",
    surface: "#1a002e",
    surfaceElevated: "#2a0040",
    card: "#2a0040",
    text: "#fce7f3",
    textSecondary: "#f9a8d4",
    muted: "#a855f7",
    border: "#d946ef",
    button: "#d946ef",
    buttonText: "#0a0014",
    hover: "#2a0040",
    active: "#d946ef",
    selected: "#d946ef",
    focus: "#06B6D4",
    glow: "#d946ef",
    progress: "#d946ef",
    visualizer: "#06B6D4",
    divider: "#d946ef",
    icon: "#f9a8d4",
    overlay: "rgba(0,0,0,0.6)",
    success: "#10b981",
    warning: "#f59e0b",
    error: "#ef4444",
    info: "#3b82f6",
    inverseText: "#0a0014",
  },
  Aurora: {
    primary: "#38bdf8",
    secondary: "#818cf8",
    accent: "#34d399",
    background: "#020617",
    surface: "#0f172a",
    surfaceElevated: "#1e293b",
    card: "#1e293b",
    text: "#f1f5f9",
    textSecondary: "#cbd5e1",
    muted: "#64748b",
    border: "#0ea5e9",
    button: "#38bdf8",
    buttonText: "#020617",
    hover: "#1e293b",
    active: "#0ea5e9",
    selected: "#38bdf8",
    focus: "#818cf8",
    glow: "#38bdf8",
    progress: "#38bdf8",
    visualizer: "#818cf8",
    divider: "#0ea5e9",
    icon: "#94a3b8",
    overlay: "rgba(0,0,0,0.6)",
    success: "#10b981",
    warning: "#f59e0b",
    error: "#ef4444",
    info: "#3b82f6",
    inverseText: "#020617",
  },
  Cyber: {
    primary: "#00e5ff",
    secondary: "#ff00ff",
    accent: "#39ff14",
    background: "#050510",
    surface: "#111A32",
    surfaceElevated: "#0f0f23",
    card: "#0f0f23",
    text: "#e0f7fa",
    textSecondary: "#80deea",
    muted: "#8291AA",
    border: "#00e5ff",
    button: "#00e5ff",
    buttonText: "#050510",
    hover: "#1e1e3a",
    active: "#00e5ff",
    selected: "#00e5ff",
    focus: "#ff00ff",
    glow: "#00e5ff",
    progress: "#00e5ff",
    visualizer: "#39ff14",
    divider: "#00e5ff",
    icon: "#80deea",
    overlay: "rgba(0,0,0,0.6)",
    success: "#39ff14",
    warning: "#ffff00",
    error: "#ff003c",
    info: "#00e5ff",
    inverseText: "#050510",
  },
  "Deep Space": {
    primary: "#7c3aed",
    secondary: "#2563eb",
    accent: "#06b6d4",
    background: "#000010",
    surface: "#0a0a1f",
    surfaceElevated: "#0f0f2a",
    card: "#0f0f2a",
    text: "#e0e7ff",
    textSecondary: "#a5b4fc",
    muted: "#6366a1",
    border: "#4c1d95",
    button: "#7c3aed",
    buttonText: "#ffffff",
    hover: "#1e1b4b",
    active: "#4c1d95",
    selected: "#7c3aed",
    focus: "#06b6d4",
    glow: "#7c3aed",
    progress: "#7c3aed",
    visualizer: "#06b6d4",
    divider: "#4c1d95",
    icon: "#a5b4fc",
    overlay: "rgba(0,0,0,0.6)",
    success: "#10b981",
    warning: "#f59e0b",
    error: "#ef4444",
    info: "#3b82f6",
    inverseText: "#ffffff",
  },
  Electric: {
    primary: "#a855f7",
    secondary: "#d946ef",
    accent: "#06B6D4",
    background: "#0a0014",
    surface: "#140028",
    surfaceElevated: "#1f003c",
    card: "#1f003c",
    text: "#f3e8ff",
    textSecondary: "#e9d5ff",
    muted: "#c084fc",
    border: "#a855f7",
    button: "#a855f7",
    buttonText: "#ffffff",
    hover: "#2a0050",
    active: "#a855f7",
    selected: "#a855f7",
    focus: "#06B6D4",
    glow: "#d946ef",
    progress: "#a855f7",
    visualizer: "#06B6D4",
    divider: "#a855f7",
    icon: "#e9d5ff",
    overlay: "rgba(0,0,0,0.6)",
    success: "#10b981",
    warning: "#f59e0b",
    error: "#ef4444",
    info: "#3b82f6",
    inverseText: "#0a0014",
  },
  "Minimal Dark": {
    primary: "#f8fafc",
    secondary: "#94a3b8",
    accent: "#f8fafc",
    background: "#000000",
    surface: "#0a0a0a",
    surfaceElevated: "#141414",
    card: "#141414",
    text: "#fafafa",
    textSecondary: "#a3a3a3",
    muted: "#737373",
    border: "#262626",
    button: "#fafafa",
    buttonText: "#000000",
    hover: "#262626",
    active: "#404040",
    selected: "#fafafa",
    focus: "#f8fafc",
    glow: "#262626",
    progress: "#fafafa",
    visualizer: "#94a3b8",
    divider: "#262626",
    icon: "#a3a3a3",
    overlay: "rgba(0,0,0,0.6)",
    success: "#10b981",
    warning: "#f59e0b",
    error: "#ef4444",
    info: "#3b82f6",
    inverseText: "#000000",
  },
};

const DRAFT_KEY = "tunex-admin-color-studio-draft";
const CUSTOM_PRESETS_KEY = "tunex-admin-color-studio-custom-presets";

export default function AdminColorStudio() {
  const { toast } = useToast();
  const { draft, updateToken, updateTokens, reset, applyPreset } = useStudioDraft();

  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(["brand", "background"]));
  const [pickerToken, setPickerToken] = useState<string | null>(null);
  const [pickerState, setPickerState] = useState<PickerState>({ hue: 0, saturation: 100, lightness: 50, alpha: 100 });
  const [previewMode, setPreviewMode] = useState<(typeof PREVIEW_MODES)[number]>("Full Experience");
  const [interactionState, setInteractionState] = useState<string>("Default");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  const [customPresets, setCustomPresets] = useState<CustomPreset[]>(() => {
    try {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem(CUSTOM_PRESETS_KEY);
        if (stored) return JSON.parse(stored);
      }
    } catch {}
    return [];
  });
  const [initialDraft, setInitialDraft] = useState<AppearanceDraft>({ tokens: { ...DEFAULT_COLOR_TOKENS }, gradient: null, blend: { mode: "normal", opacity: 1 }, harmony: null });
  const [presetName, setPresetName] = useState("");
  const [showSavePreset, setShowSavePreset] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const initializeDraft = useCallback(() => {
    try {
      const stored = localStorage.getItem(DRAFT_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.tokens) updateTokens(parsed.tokens);
      }
    } catch {}
  }, [updateTokens]);

  useEffect(() => {
    initializeDraft();
    const timer = setTimeout(() => {
      setSaveStatus("saving");
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        setSaveStatus("saved");
      } catch {
        setSaveStatus("unsaved");
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [draft, initializeDraft]);

  const hasChanges = useMemo(() => {
    const tokens = draft.tokens;
    const initial = initialDraft.tokens;
    return Object.keys(DEFAULT_COLOR_TOKENS).some(
      (k) => tokens[k as keyof ColorTokens] !== initial[k as keyof ColorTokens]
    );
  }, [draft, initialDraft]);

  const toggleSection = useCallback((id: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const getTokenValue = useCallback(
    (key: string) => {
      const val = draft.tokens[key as keyof ColorTokens];
      if (val !== undefined && val !== null) return val;
      return DEFAULT_COLOR_TOKENS[key as keyof ColorTokens] || "#000000";
    },
    [draft]
  );

  const openPicker = useCallback(
    (tokenKey: string) => {
      const hex = getTokenValue(tokenKey);
      const rgb = hexToRgb(hex);
      if (!rgb) return;
      const hsl = rgbToHsl(rgb);
      setPickerState({
        hue: hsl.h,
        saturation: hsl.s,
        lightness: hsl.l,
        alpha: (hsl.alpha ?? 1) * 100,
      });
      setPickerToken(tokenKey);
    },
    [getTokenValue]
  );

  const applyPickerColor = useCallback(() => {
    if (!pickerToken) return;
    const rgb = hslToRgb({
      h: pickerState.hue,
      s: pickerState.saturation,
      l: pickerState.lightness,
      alpha: pickerState.alpha / 100,
    });
    updateToken(pickerToken as keyof ColorTokens, rgbToHex(rgb));
  }, [pickerToken, pickerState, updateToken]);

  useEffect(() => {
    if (!pickerToken) return;
    const rgb = hslToRgb({
      h: pickerState.hue,
      s: pickerState.saturation,
      l: pickerState.lightness,
      alpha: pickerState.alpha / 100,
    });
    updateToken(pickerToken as keyof ColorTokens, rgbToHex(rgb));
  }, [pickerState, pickerToken, updateToken]);

  const handlePickerMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const update = (clientX: number, clientY: number) => {
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      setPickerState((prev) => ({ ...prev, saturation: x * 100, lightness: (1 - y) * 100 }));
    };
    update(e.clientX, e.clientY);
    const onMove = (ev: MouseEvent) => update(ev.clientX, ev.clientY);
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, []);

  const handlePickerTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const touch = e.touches[0];
    const update = (clientX: number, clientY: number) => {
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      setPickerState((prev) => ({ ...prev, saturation: x * 100, lightness: (1 - y) * 100 }));
    };
    update(touch.clientX, touch.clientY);
    const onMove = (ev: TouchEvent) => {
      const t = ev.touches[0];
      if (t) update(t.clientX, t.clientY);
    };
    const onEnd = () => {
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
    };
    el.addEventListener("touchmove", onMove, { passive: true });
    el.addEventListener("touchend", onEnd);
  }, []);

  const currentPickerHex = useMemo(() => {
    const rgb = hslToRgb({
      h: pickerState.hue,
      s: pickerState.saturation,
      l: pickerState.lightness,
      alpha: pickerState.alpha / 100,
    });
    return rgbToHex(rgb);
  }, [pickerState]);

  const pickerBgStyle = useMemo(
    () => ({
      background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${pickerState.hue}, 100%, 50%))`,
    }),
    [pickerState.hue]
  );

  const pickerCursorStyle = useMemo(
    () => ({
      left: `${pickerState.saturation}%`,
      top: `${100 - pickerState.lightness}%`,
    }),
    [pickerState.saturation, pickerState.lightness]
  );

  const contrast = useMemo(() => {
    const textRgb = hexToRgb(getTokenValue("text"));
    const cardRgb = hexToRgb(getTokenValue("card"));
    if (!textRgb || !cardRgb) return { ratio: 0, rating: "Fail" as const };
    const ratio = contrastRatio(textRgb, cardRgb);
    return { ratio: Math.round(ratio * 100) / 100, rating: getContrastRating(ratio) };
  }, [getTokenValue]);

  const previewDraft = useMemo(() => {
    if (interactionState === "Default") return draft;
    const tokens = { ...draft.tokens };
    switch (interactionState) {
      case "Hover":
        tokens.card = draft.tokens.hover;
        tokens.button = draft.tokens.hover;
        break;
      case "Active":
        tokens.card = draft.tokens.active;
        tokens.button = draft.tokens.active;
        break;
      case "Selected":
        tokens.card = draft.tokens.selected;
        tokens.button = draft.tokens.selected;
        break;
    }
    return { ...draft, tokens };
  }, [draft, interactionState]);

  const handleGenerateSmartMix = useCallback(() => {
    const primary = getTokenValue("primary");
    const result = generateSmartMix(primary);
    const mapped: Partial<ColorTokens> = {};
    (Object.keys(DEFAULT_COLOR_TOKENS) as Array<keyof ColorTokens>).forEach((key) => {
      const val = result[key as keyof typeof result];
      if (typeof val === "string") mapped[key] = val;
    });
    updateTokens(mapped);
    toast({ title: "Palette generated", description: "Smart mix applied from primary color" });
  }, [getTokenValue, updateTokens, toast]);

  const handleApplyPreset = useCallback(
    (name: string) => {
      const preset = BUILT_IN_PRESETS[name] || customPresets.find((p) => p.name === name)?.tokens;
      if (preset) {
        applyPreset(preset);
        toast({ title: "Preset applied", description: `${name} theme applied` });
      }
    },
    [applyPreset, customPresets, toast]
  );

  const handleSaveCustomPreset = useCallback(() => {
    if (!presetName.trim()) return;
    const newPreset: CustomPreset = {
      id: Date.now().toString(),
      name: presetName.trim(),
      tokens: { ...draft.tokens },
      createdAt: Date.now(),
    };
    const updated = [...customPresets, newPreset];
    setCustomPresets(updated);
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(updated));
    } catch {}
    setPresetName("");
    setShowSavePreset(false);
    toast({ title: "Preset saved", description: `${presetName.trim()} added to custom presets` });
  }, [presetName, draft.tokens, customPresets, toast]);

  const handleDeleteCustomPreset = useCallback(
    (id: string) => {
      const updated = customPresets.filter((p) => p.id !== id);
      setCustomPresets(updated);
      try {
        localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(updated));
      } catch {}
      toast({ title: "Preset deleted" });
    },
    [customPresets, toast]
  );

  const handleSaveChanges = useCallback(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      setInitialDraft({ ...draft });
      setSaveStatus("saved");
      toast({ title: "Changes saved" });
    } catch {
      toast({ title: "Save failed", description: "Could not write to localStorage" });
    }
  }, [draft, toast]);

  const handleResetChanges = useCallback(() => {
    updateTokens(initialDraft.tokens);
    setSaveStatus("saved");
    toast({ title: "Changes reset to last saved" });
  }, [initialDraft.tokens, updateTokens, toast]);

  const handleResetAll = useCallback(() => {
    reset();
    setInitialDraft({
      tokens: { ...DEFAULT_COLOR_TOKENS },
      gradient: null,
      blend: { mode: "normal", opacity: 1 },
      harmony: null,
    });
    setSaveStatus("saved");
    toast({ title: "Reset to defaults" });
  }, [reset, toast]);

  const handleCopyToken = useCallback(
    (tokenKey: string, hex: string) => {
      navigator.clipboard.writeText(hex).then(() => {
        setCopiedToken(tokenKey);
        setTimeout(() => setCopiedToken(null), 1500);
      });
    },
    []
  );

  const renderTokenRow = (key: string) => {
    const value = getTokenValue(key);
    const rgb = hexToRgb(value);
     const rgbString = rgb ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : "rgb(0, 0, 0)";
    const defaultValue = DEFAULT_COLOR_TOKENS[key as keyof ColorTokens] || "#000000";

    return (
      <div key={key} className="flex items-center gap-2 py-1.5">
        <Popover open={pickerToken === key} onOpenChange={(open) => !open && setPickerToken(null)}>
          <PopoverTrigger asChild>
            <button
              onClick={() => openPicker(key)}
              className="h-8 w-8 shrink-0 rounded-lg border border-white/10 shadow-sm transition hover:scale-105 active:scale-95"
              style={{ backgroundColor: value }}
              title={value}
            />
          </PopoverTrigger>
          <PopoverContent className="w-72 p-3" align="start" side="left">
            <div className="space-y-3">
              <div
                className="relative h-40 w-full cursor-crosshair rounded-lg overflow-hidden border border-white/10"
                style={pickerBgStyle}
                onMouseDown={handlePickerMouseDown}
                onTouchStart={handlePickerTouchStart}
              >
                <div
                  className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-lg"
                  style={{ ...pickerCursorStyle, backgroundColor: currentPickerHex }}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-3 text-center text-[10px] text-tx-muted">H</span>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={pickerState.hue}
                    onChange={(e) => setPickerState((prev) => ({ ...prev, hue: Number(e.target.value) }))}
                    className="h-2 flex-1 cursor-pointer appearance-none rounded-full"
                    style={{
                      background: `linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)`,
                    }}
                  />
                  <span className="w-8 text-right text-[10px] text-tx-muted">{Math.round(pickerState.hue)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="w-3 text-center text-[10px] text-tx-muted">A</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={pickerState.alpha}
                    onChange={(e) => setPickerState((prev) => ({ ...prev, alpha: Number(e.target.value) }))}
                    className="h-2 flex-1 cursor-pointer appearance-none rounded-full"
                    style={{
                      background: `linear-gradient(to right, transparent, ${currentPickerHex})`,
                    }}
                  />
                  <span className="w-8 text-right text-[10px] text-tx-muted">{Math.round(pickerState.alpha)}%</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="h-8 w-8 shrink-0 rounded-lg border border-white/10" style={{ backgroundColor: currentPickerHex }} />
                <input
                  type="text"
                  value={currentPickerHex}
                  onChange={(e) => {
                    const val = safeHex(e.target.value);
                    if (val) {
                      const rgb = hexToRgb(val);
                      if (rgb) {
                        const hsl = rgbToHsl(rgb);
                        setPickerState({
                          hue: hsl.h,
                          saturation: hsl.s,
                          lightness: hsl.l,
                          alpha: (hsl.alpha ?? 1) * 100,
                        });
                      }
                    }
                  }}
                  className="flex-1 rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-tx-primary focus:border-violet-400 focus:outline-none"
                />
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(currentPickerHex);
                    toast({ title: "Copied", description: currentPickerHex });
                  }}
                  className="h-8 w-8 shrink-0 rounded-md border border-white/10 text-tx-muted hover:text-tx-hover hover:border-white/20"
                  title="Copy HEX"
                >
                  {copiedToken === `picker-${key}` ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                </button>
                <button
                  onClick={applyPickerColor}
                  className="h-8 shrink-0 rounded-md bg-violet-500 px-3 text-xs font-medium text-tx-primary hover:bg-violet-400"
                >
                  Apply
                </button>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <div className="flex-1 min-w-0">
          <div className="text-xs font-medium text-tx-primary capitalize">{key.replace(/([A-Z])/g, " $1").trim()}</div>
          <input
            type="text"
            value={value}
            onChange={(e) => {
              const val = safeHex(e.target.value);
              if (val) updateToken(key as keyof ColorTokens, val);
            }}
            className="mt-0.5 w-full rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs text-tx-primary focus:border-violet-400 focus:outline-none"
          />
        </div>

        <div className="w-24 text-right text-[10px] text-tx-muted font-mono">{rgbString}</div>

        <button
          onClick={() => handleCopyToken(key, value)}
          className="h-6 w-6 shrink-0 rounded-md border border-white/10 text-tx-muted hover:text-tx-hover hover:border-white/20"
          title="Copy HEX"
        >
          {copiedToken === key ? <Check className="size-3" /> : <Copy className="size-3" />}
        </button>

        <button
          onClick={() => updateToken(key as keyof ColorTokens, defaultValue)}
          className="h-6 w-6 shrink-0 rounded-md border border-white/10 text-tx-muted hover:text-tx-hover hover:border-white/20"
          title="Reset to default"
        >
          <RotateCcw className="size-3" />
        </button>
      </div>
    );
  };

  const renderSection = (section: (typeof TOKEN_SECTIONS)[number]) => {
    const isExpanded = expandedSections.has(section.id);
    return (
      <div key={section.id} className="border-b border-white/5 last:border-b-0">
        <button
          onClick={() => toggleSection(section.id)}
          className="flex w-full items-center gap-2 py-3 text-left text-sm font-medium text-tx-primary hover:text-tx-hover"
        >
          {isExpanded ? <ChevronDown className="size-4 text-tx-muted" /> : <ChevronRight className="size-4 text-tx-muted" />}
          <section.icon className="size-4 text-violet-400" />
          {section.label}
        </button>
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="overflow-hidden px-1"
            >
              <div className="pb-3">
                {section.tokens.map((token) => renderTokenRow(token))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className="flex h-screen flex-col bg-[#020205] text-tx-primary">
      {/* Top Action Bar */}
      <div className="shrink-0 flex items-center justify-between border-b border-white/5 bg-[#020205]/80 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Palette className="size-5 text-violet-400" />
          <h1 className="text-lg font-semibold">Color Studio</h1>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              "text-xs font-medium",
              saveStatus === "saved" && "text-emerald-400",
              saveStatus === "saving" && "text-amber-400",
              saveStatus === "unsaved" && "text-tx-muted"
            )}
          >
            {saveStatus === "saved" ? "Saved" : saveStatus === "saving" ? "Saving..." : "Unsaved changes"}
          </span>

          <button
            onClick={handleSaveChanges}
            className="flex items-center gap-1.5 rounded-lg bg-violet-500 px-3 py-1.5 text-xs font-medium text-tx-primary hover:bg-violet-400 active:scale-95 transition"
          >
            <Save className="size-3.5" /> Save Changes
          </button>

          <button
            onClick={handleResetChanges}
            disabled={!hasChanges}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-tx-muted hover:text-tx-hover disabled:opacity-40"
          >
            <RotateCcw className="size-3.5" /> Reset Changes
          </button>

          <button
            onClick={handleResetAll}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-tx-muted hover:text-tx-hover"
          >
            <RotateCcw className="size-3.5" /> Reset All
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="xl:grid-cols-[420px_1fr] grid min-h-0 flex-1 grid-cols-1">
        {/* Left Panel */}
        <div className="min-h-0 border-r border-white/5 overflow-y-auto">
          <div className="p-4 space-y-5">
            {/* Presets */}
            <div className="space-y-2.5">
              <h3 className="text-[10px] font-semibold uppercase tracking-widest text-tx-muted">Built-in Presets</h3>
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(BUILT_IN_PRESETS).map((name) => (
                  <button
                    key={name}
                    onClick={() => handleApplyPreset(name)}
                    className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-tx-muted hover:border-violet-400/50 hover:text-tx-hover transition"
                  >
                    {name}
                  </button>
                ))}
              </div>

              {customPresets.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <h3 className="text-[10px] font-semibold uppercase tracking-widest text-tx-muted">Custom Presets</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {customPresets.map((preset) => (
                      <div
                        key={preset.id}
                        className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1"
                      >
                        <button
                          onClick={() => handleApplyPreset(preset.name)}
                          className="text-xs text-tx-muted hover:text-tx-hover transition"
                        >
                          {preset.name}
                        </button>
                        <button
                          onClick={() => handleDeleteCustomPreset(preset.id)}
                          className="text-tx-muted hover:text-red-400 transition"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                {showSavePreset ? (
                  <>
                    <input
                      type="text"
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      placeholder="Preset name..."
                      className="flex-1 rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-tx-primary focus:border-violet-400 focus:outline-none"
                      onKeyDown={(e) => e.key === "Enter" && handleSaveCustomPreset()}
                      autoFocus
                    />
                    <button
                      onClick={handleSaveCustomPreset}
                      className="rounded-md bg-violet-500 px-3 py-1.5 text-xs font-medium text-tx-primary hover:bg-violet-400 transition"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setShowSavePreset(false);
                        setPresetName("");
                      }}
                      className="text-tx-muted hover:text-tx-hover transition"
                    >
                      <X className="size-3.5" />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setShowSavePreset(true)}
                    className="flex items-center gap-1.5 rounded-lg border border-dashed border-white/20 px-3 py-1.5 text-xs text-tx-muted hover:border-violet-400/50 hover:text-tx-hover transition"
                  >
                    <Plus className="size-3.5" /> Save Custom Preset
                  </button>
                )}
              </div>
            </div>

            {/* Generate Palette */}
            <button
              onClick={handleGenerateSmartMix}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-2.5 text-sm font-medium text-violet-300 hover:bg-violet-500/20 active:scale-[0.98] transition"
            >
              <Sparkles className="size-4" /> Generate Palette from Primary
            </button>

            {/* Contrast Indicator */}
            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/5 p-3">
              <div className="flex items-center gap-2">
                <Contrast className="size-4 text-cyan-400" />
                <span className="text-xs text-tx-muted">Contrast (Text / Card)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-tx-primary">{contrast.ratio}:1</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold",
                    contrast.rating === "AAA" && "bg-emerald-500/20 text-emerald-400",
                    contrast.rating === "AA" && "bg-cyan-500/20 text-cyan-400",
                    contrast.rating === "A" && "bg-amber-500/20 text-amber-400",
                    contrast.rating === "Fail" && "bg-red-500/20 text-red-400"
                  )}
                >
                  {contrast.rating}
                </span>
              </div>
            </div>

            {/* Token Sections */}
            <div className="space-y-1">{TOKEN_SECTIONS.map(renderSection)}</div>
          </div>
        </div>

        {/* Right Panel - Preview */}
        <div className="flex min-h-0 flex-col overflow-hidden">
          <div className="shrink-0 flex items-center gap-2 border-b border-white/5 p-3">
            <span className="text-xs text-tx-muted">Preview Mode:</span>
            <select
              value={previewMode}
               onChange={(e) => setPreviewMode(e.target.value as (typeof PREVIEW_MODES)[number])}
              className="rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-tx-primary focus:border-violet-400 focus:outline-none"
            >
              {PREVIEW_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>

            <div className="ml-auto flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/5 p-0.5">
              {["Default", "Hover", "Active", "Selected"].map((state) => (
                <button
                  key={state}
                  onClick={() => setInteractionState(state)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-[10px] font-medium transition",
                    interactionState === state ? "bg-violet-500 text-tx-primary" : "text-tx-muted hover:text-tx-hover"
                  )}
                >
                  {state}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-auto bg-[#010103]">
            <div className="flex items-start justify-center p-4">
               <LivePreview mode={previewMode} draft={previewDraft} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
