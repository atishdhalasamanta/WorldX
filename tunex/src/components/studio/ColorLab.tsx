"use client";

import React from "react";
import { useCallback, useMemo, useState } from "react";
import { Heart, MoreVertical, Play, Shuffle, SkipBack, SkipForward, Repeat } from "lucide-react";
import { generateHarmony, generateTintsShadesTones, generatePaletteFromColor, contrastRatio, getContrastRating, colorTemperature, hexToRgb, safeHex } from "./color-engine";
import { DEFAULT_COLOR_TOKENS } from "./types";
import type { AppearanceDraft, ColorTokens, GradientDefinition } from "./types";

const HARMONY_OPTIONS = ["complementary", "analogous", "triadic", "tetradic", "split complementary", "monochromatic"];
const PALETTE_STYLES = ["cyber", "aurora", "neon", "cinematic", "cosmic", "ocean", "fire", "forest", "sunset", "royal", "electric", "pastel", "monochrome", "dark", "glass", "chrome"];
const BLEND_MODES = ["normal", "multiply", "screen", "overlay", "soft-light", "hard-light", "difference", "exclusion", "darken", "lighten"];
const INTERPOLATION_MODES = ["rgb", "hsl", "hsv", "lab", "lch", "oklab", "oklch"] as const;

interface ColorLabProps {
  draft: AppearanceDraft;
  onUpdateToken: (key: keyof ColorTokens, value: string) => void;
  onUpdateGradient: (gradient: GradientDefinition | null) => void;
  onUpdateBlend: (blend: { mode: string; opacity: number }) => void;
  onUpdateHarmony: (harmony: { name: string; colors: string[] } | null) => void;
  onReset: () => void;
  onApplyPreset: (preset: Partial<ColorTokens>) => void;
  onSaveSnapshot?: (name: string) => void;
}

interface SectionState {
  tokens: boolean;
  gradient: boolean;
  blend: boolean;
  inspector: boolean;
  harmony: boolean;
  tints: boolean;
  presets: boolean;
  contrast: boolean;
}

const INITIAL_SECTIONS: SectionState = {
  tokens: true,
  gradient: true,
  blend: true,
  inspector: true,
  harmony: false,
  tints: false,
  presets: false,
  contrast: false,
};

function useLocalStorage<T>(key: string, initial: T): [T, (value: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      if (typeof window === "undefined") return initial;
      const item = localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initial;
    } catch {
      return initial;
    }
  });

  const setStoredValue = useCallback((next: T | ((prev: T) => T)) => {
    setValue((prev) => {
      const resolved = typeof next === "function" ? (next as (prev: T) => T)(prev) : next;
      try {
        if (typeof window !== "undefined") {
          localStorage.setItem(key, JSON.stringify(resolved));
        }
      } catch {
        // ignore storage errors
      }
      return resolved;
    });
  }, [key]);

  return [value, setStoredValue];
}

export default function ColorLab({ draft, onUpdateToken, onUpdateGradient, onUpdateBlend, onUpdateHarmony, onReset, onApplyPreset, onSaveSnapshot }: ColorLabProps) {
  const [sections, setSections] = useState<SectionState>(() => {
    try {
      const stored = typeof window !== "undefined" ? localStorage.getItem("colorlab-sections") : null;
      if (stored) return JSON.parse(stored) as SectionState;
    } catch {
      // ignore
    }
    return INITIAL_SECTIONS;
  });

  const [customPresets, setCustomPresets] = useLocalStorage<Array<{ name: string; tokens: Partial<ColorTokens> }>>("colorlab-custom-presets", []);
  const [snapshotName, setSnapshotName] = useState("");
  const [inspectorColor, setInspectorColor] = useState(draft.tokens.primary);
  const [inspectorHex, setInspectorHex] = useState(draft.tokens.primary);
  const [error, setError] = useState<string | null>(null);
  const [tokenSearch, setTokenSearch] = useState("");

  const modifiedTokens = useMemo(() => {
    const defaults = DEFAULT_COLOR_TOKENS;
    return Object.keys(draft.tokens).filter((key) => {
      const k = key as keyof ColorTokens;
      return draft.tokens[k] !== defaults[k];
    });
  }, [draft.tokens]);

  const filteredTokens = useMemo(() => {
    const search = tokenSearch.toLowerCase().trim();
    const entries = Object.entries(draft.tokens);
    if (!search) return entries;
    return entries.filter(([key]) => key.toLowerCase().includes(search));
  }, [draft.tokens, tokenSearch]);

  const toggleSection = useCallback((section: keyof SectionState) => {
    setSections((prev) => {
      const next = { ...prev, [section]: !prev[section] };
      try {
        if (typeof window !== "undefined") {
          localStorage.setItem("colorlab-sections", JSON.stringify(next));
        }
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const harmonyColors = useMemo(() => {
    if (!draft.harmony) return [];
    try {
      return generateHarmony(draft.tokens.primary, draft.harmony.name);
    } catch {
      return [];
    }
  }, [draft.harmony, draft.tokens.primary]);

  const tintsShadesTones = useMemo(() => {
    try {
      return generateTintsShadesTones(draft.tokens.primary, 9);
    } catch {
      return { tints: [], shades: [], tones: [] };
    }
  }, [draft.tokens.primary]);

  const contrastWithBg = useMemo(() => {
    try {
      const bg = hexToRgb(draft.tokens.background);
      const fg = hexToRgb(draft.tokens.text);
      if (!bg || !fg) return null;
      return contrastRatio(bg, fg);
    } catch {
      return null;
    }
  }, [draft.tokens.background, draft.tokens.text]);

  const previewStyle = useMemo(() => {
    try {
       return {
        "--tunex-primary": draft.tokens.primary,
        "--tunex-secondary": draft.tokens.secondary,
        "--tunex-accent": draft.tokens.accent,
        "--tunex-background": draft.tokens.background,
        "--tunex-surface": draft.tokens.surface,
        "--tunex-surface-elevated": draft.tokens.surfaceElevated,
        "--tunex-card": draft.tokens.card,
        "--tunex-text": draft.tokens.text,
        "--tunex-text-secondary": draft.tokens.textSecondary,
        "--tunex-muted-text": draft.tokens.muted,
        "--tunex-border": draft.tokens.border,
        "--tunex-button": draft.tokens.button,
        "--tunex-button-text": draft.tokens.buttonText,
        "--tunex-hover": draft.tokens.hover,
        "--tunex-active": draft.tokens.active,
        "--tunex-selected": draft.tokens.selected,
        "--tunex-focus": draft.tokens.focus,
        "--tunex-glow": draft.tokens.glow,
        "--tunex-progress": draft.tokens.progress,
        "--tunex-visualizer": draft.tokens.visualizer,
        "--tunex-divider": draft.tokens.divider,
        "--tunex-icon": draft.tokens.icon,
        "--tunex-overlay": draft.tokens.overlay || "rgba(0,0,0,0.6)",
        "--tunex-success": draft.tokens.success || "#10b981",
        "--tunex-warning": draft.tokens.warning || "#f59e0b",
        "--tunex-error": draft.tokens.error || "#ef4444",
        "--tunex-info": draft.tokens.info || "#3b82f6",
        "--tunex-inverse-text": draft.tokens.inverseText || draft.tokens.background,
      } as React.CSSProperties;
    } catch {
      return {};
    }
  }, [draft.tokens]);

  const handleTokenChange = useCallback((key: keyof ColorTokens, value: string) => {
    try {
      const sanitized = safeHex(value);
      if (!sanitized) {
        setError(`Invalid color: ${value}`);
        return;
      }
      setError(null);
      onUpdateToken(key, sanitized);
    } catch {
      setError("Failed to update color");
    }
  }, [onUpdateToken]);

  const handleGradientUpdate = useCallback((gradient: GradientDefinition | null) => {
    try {
      onUpdateGradient(gradient);
    } catch {
      setError("Failed to update gradient");
    }
  }, [onUpdateGradient]);

  const handleBlendUpdate = useCallback((blend: { mode: string; opacity: number }) => {
    try {
      onUpdateBlend(blend);
    } catch {
      setError("Failed to update blend");
    }
  }, [onUpdateBlend]);

  const handleHarmonyUpdate = useCallback((harmony: { name: string; colors: string[] } | null) => {
    try {
      onUpdateHarmony(harmony);
    } catch {
      setError("Failed to update harmony");
    }
  }, [onUpdateHarmony]);

  const handleReset = useCallback(() => {
    try {
      setError(null);
      onReset();
    } catch {
      setError("Failed to reset");
    }
  }, [onReset]);

  const handleSaveSnapshot = useCallback(() => {
    try {
      if (!snapshotName.trim()) {
        setError("Please enter a snapshot name");
        return;
      }
      setError(null);
      onSaveSnapshot?.(snapshotName.trim());
      setSnapshotName("");
    } catch {
      setError("Failed to save snapshot");
    }
  }, [onSaveSnapshot, snapshotName]);

  const handleSaveCustomPreset = useCallback(() => {
    try {
      setError(null);
      const name = prompt("Preset name:");
      if (!name?.trim()) return;
      setCustomPresets((prev) => [...prev, { name: name.trim(), tokens: { ...draft.tokens } }]);
    } catch {
      setError("Failed to save preset");
    }
  }, [draft.tokens, setCustomPresets]);

  const handleApplyCustomPreset = useCallback((preset: { name: string; tokens: Partial<ColorTokens> }) => {
    try {
      setError(null);
      onApplyPreset(preset.tokens);
    } catch {
      setError("Failed to apply preset");
    }
  }, [onApplyPreset]);

  const handleDeleteCustomPreset = useCallback((index: number) => {
    try {
      setError(null);
      setCustomPresets((prev) => prev.filter((_, i) => i !== index));
    } catch {
      setError("Failed to delete preset");
    }
  }, [setCustomPresets]);

  const handlePaletteReset = useCallback((style: string) => {
    try {
      setError(null);
      const generated = generatePaletteFromColor(draft.tokens.primary, style);
      onApplyPreset(generated);
    } catch {
      setError("Failed to generate palette");
    }
  }, [draft.tokens.primary, onApplyPreset]);

  const handleInspectorColorChange = useCallback((color: string) => {
    try {
      const sanitized = safeHex(color);
      if (!sanitized) {
        setError(`Invalid color: ${color}`);
        return;
      }
      setInspectorColor(sanitized);
      setInspectorHex(sanitized);
      setError(null);
      onUpdateToken("primary", sanitized);
    } catch {
      setError("Failed to update color");
    }
  }, [onUpdateToken]);

  const handleInspectorHexChange = useCallback((hex: string) => {
    try {
      setInspectorHex(hex);
      const sanitized = safeHex(hex);
      if (sanitized) {
        setInspectorColor(sanitized);
        setError(null);
        onUpdateToken("primary", sanitized);
      }
    } catch {
      setError("Failed to update color");
    }
  }, [onUpdateToken]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-400">Color & Visual Studio</h3>
          <p className="text-xs text-violet-300/70">Design tokens, gradients, harmony, and live preview controls</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-violet-500/30 bg-violet-950/40 px-3 py-1.5 text-xs text-violet-300/90 hover:border-cyan-400/50 hover:text-cyan-300 transition-all"
          >
            Reset All
          </button>
          <button
            type="button"
            onClick={handleSaveCustomPreset}
            className="rounded-lg border border-violet-500/30 bg-violet-950/40 px-3 py-1.5 text-xs text-violet-300/90 hover:border-cyan-400/50 hover:text-cyan-300 transition-all"
          >
            Save Preset
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/5 p-3 text-xs text-red-300">
          {error}
          <button type="button" onClick={() => setError(null)} className="ml-2 text-red-300 hover:text-red-200">Dismiss</button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Section
            title="Color Tokens"
            expanded={sections.tokens}
            onToggle={() => toggleSection("tokens")}
          >
            {modifiedTokens.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1">
                {modifiedTokens.map((token) => (
                  <span key={token} className="inline-flex items-center gap-1 rounded-md bg-cyan-500/10 px-1.5 py-0.5 text-[10px] text-cyan-400">
                    <span className="size-2 rounded-full bg-cyan-400" />
                    {token}
                  </span>
                ))}
              </div>
            )}
            <div className="mb-2">
              <input
                type="text"
                value={tokenSearch}
                onChange={(e) => setTokenSearch(e.target.value)}
                placeholder="Search tokens..."
                className="w-full rounded-lg border border-[#263451]/40 bg-[#111A32] px-2 py-1 text-xs text-[#B8C4D9] outline-none placeholder:text-[#8291AA] focus:border-[#06B6D4]/60"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filteredTokens.map(([key, value]) => {
                const safeValue = safeHex(value) || "#000000";
                const isModified = modifiedTokens.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      const input = document.createElement("input");
                      input.type = "color";
                      input.value = safeValue;
                      input.onchange = () => {
                        if (input.value) handleTokenChange(key as keyof ColorTokens, input.value);
                      };
                      input.click();
                    }}
                    className="flex items-center gap-2 rounded-xl border border-[#263451]/40 bg-[#111A32] px-2 py-1.5 text-left transition hover:border-[#06B6D4]/40"
                  >
                    <span className={`size-4 shrink-0 rounded-md border border-black/20 ${isModified ? "ring-2 ring-cyan-400/50" : ""}`} style={{ backgroundColor: safeValue }} /><div className="min-w-0">
                      <p className="truncate text-[10px] font-medium uppercase text-[#8B5CF6]">{key}</p>
                      <p className="truncate text-[10px] text-[#8291AA]">{safeValue}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Section>

          <Section
            title="Gradient"
            expanded={sections.gradient}
            onToggle={() => toggleSection("gradient")}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <select
                  value={draft.gradient?.type || "none"}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === "none") {
                      handleGradientUpdate(null);
                      return;
                    }
                    handleGradientUpdate({
                      type: raw as GradientDefinition["type"],
                      angle: draft.gradient?.angle || 135,
                      stops: draft.gradient?.stops || [
                        { color: draft.tokens.primary, position: 0 },
                        { color: draft.tokens.secondary, position: 100 },
                      ],
                      interpolation: draft.gradient?.interpolation || "rgb",
                      center: draft.gradient?.center || { x: 50, y: 50 },
                    });
                  }}
                  className="h-9 rounded-lg border border-[#263451]/40 bg-[#111A32] px-2 text-xs text-[#B8C4D9] outline-none focus:border-[#06B6D4]/60"
                >
                  <option value="none">None</option>
                  <option value="linear">Linear</option>
                  <option value="radial">Radial</option>
                  <option value="conic">Conic</option>
                </select>
              </div>
              {draft.gradient && (() => {
                const gradient = draft.gradient;
                return (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        value={gradient.angle || 0}
                        onChange={(e) => handleGradientUpdate({ ...gradient, angle: Number(e.target.value) })}
                        className="h-9 w-20 rounded-lg border border-[#263451]/40 bg-[#111A32] px-2 text-xs text-[#B8C4D9] outline-none focus:border-[#06B6D4]/60"
                        placeholder="Angle"
                      />
                      <select
                        value={gradient.interpolation || "rgb"}
                        onChange={(e) => handleGradientUpdate({ ...gradient, interpolation: e.target.value as GradientDefinition["interpolation"] })}
                        className="h-9 rounded-lg border border-[#263451]/40 bg-[#111A32] px-2 text-xs text-[#B8C4D9] outline-none focus:border-[#06B6D4]/60"
                      >
                        {INTERPOLATION_MODES.map((mode) => (
                          <option key={mode} value={mode}>{mode.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {gradient.stops.map((stop, idx) => (
                        <div key={idx} className="flex items-center gap-1">
                          <input
                            type="color"
                            value={stop.color}
                            onChange={(e) => {
                              const next = [...gradient.stops];
                              next[idx] = { ...next[idx], color: e.target.value };
                              handleGradientUpdate({ ...gradient, stops: next });
                            }}
                            className="size-8 cursor-pointer rounded-md border border-[#263451]/40 bg-transparent"
                          />
                          <input
                            type="number"
                            value={stop.position}
                            onChange={(e) => {
                              const next = [...gradient.stops];
                              next[idx] = { ...next[idx], position: Number(e.target.value) };
                              handleGradientUpdate({ ...gradient, stops: next });
                            }}
                            className="h-8 w-16 rounded-lg border border-[#263451]/40 bg-[#111A32] px-2 text-[10px] text-[#B8C4D9] outline-none focus:border-[#06B6D4]/60"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = gradient.stops.filter((_, i) => i !== idx);
                              handleGradientUpdate({ ...gradient, stops: next.length >= 2 ? next : gradient.stops });
                            }}
                            className="text-[10px] text-[#06B6D4] hover:text-[#8B5CF6]"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleGradientUpdate({ ...gradient, stops: [...gradient.stops, { color: draft.tokens.primary, position: 50 }] })}
                        className="rounded-lg border border-dashed border-[#263451]/40 px-2 py-1 text-[10px] text-[#8B5CF6] hover:border-[#06B6D4]/40 hover:text-[#06B6D4] transition"
                      >
                        + Add Stop
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </Section>

          <Section
            title="Blend"
            expanded={sections.blend}
            onToggle={() => toggleSection("blend")}
          >
            <div className="flex items-center gap-2">
              <select
                value={draft.blend.mode}
                onChange={(e) => handleBlendUpdate({ mode: e.target.value, opacity: draft.blend.opacity })}
                className="h-9 flex-1 rounded-lg border border-[#263451]/40 bg-[#111A32] px-2 text-xs text-[#B8C4D9] outline-none focus:border-[#06B6D4]/60"
              >
                {BLEND_MODES.map((mode) => (
                  <option key={mode} value={mode}>{mode}</option>
                ))}
              </select>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={draft.blend.opacity}
                onChange={(e) => handleBlendUpdate({ mode: draft.blend.mode, opacity: Number(e.target.value) })}
                className="w-24"
              />
            </div>
          </Section>
        </div>

        <div className="space-y-4">
          <Section
            title="Inspector"
            expanded={sections.inspector}
            onToggle={() => toggleSection("inspector")}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={inspectorColor}
                  onChange={(e) => handleInspectorColorChange(e.target.value)}
                  className="size-10 cursor-pointer rounded-xl border border-[#263451]/40 bg-transparent"
                />
                <input
                  type="text"
                  value={inspectorHex}
                  onChange={(e) => handleInspectorHexChange(e.target.value)}
                  onBlur={() => {
                    const sanitized = safeHex(inspectorHex);
                    if (sanitized) {
                      setInspectorHex(sanitized);
                      setInspectorColor(sanitized);
                    }
                  }}
                  className="flex-1 rounded-lg border border-[#263451]/40 bg-[#111A32] px-3 py-1.5 text-xs text-[#B8C4D9] outline-none focus:border-[#06B6D4]/60"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] text-[#8291AA]">
                <div>HEX: {inspectorHex}</div>
                <div>Temp: {colorTemperature(inspectorColor)}</div>
              </div>
            </div>
          </Section>

          <Section
            title="Harmony"
            expanded={sections.harmony}
            onToggle={() => toggleSection("harmony")}
          >
            <div className="flex flex-wrap gap-2">
              {HARMONY_OPTIONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => handleHarmonyUpdate({ name, colors: generateHarmony(draft.tokens.primary, name) })}
                  className={`rounded-lg border px-2 py-1 text-[10px] capitalize transition ${
                    draft.harmony?.name === name
                      ? "border-[#06B6D4]/40 bg-[#06B6D4]/10 text-[#06B6D4]"
                      : "border-[#263451]/40 text-[#8B5CF6] hover:border-[#06B6D4]/40"
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
            {harmonyColors.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {harmonyColors.map((color, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTokenChange("primary", color)}
                    className="size-8 rounded-lg border border-black/20 transition hover:scale-110"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            )}
          </Section>

          <Section
            title="Tints / Shades / Tones"
            expanded={sections.tints}
            onToggle={() => toggleSection("tints")}
          >
            <div className="space-y-2">
              <div>
                <p className="mb-1 text-[10px] text-[#8291AA]">Tints</p>
                <div className="flex h-6 overflow-hidden rounded-lg">
                  {tintsShadesTones.tints.map((color, idx) => (
                    <button key={idx} type="button" onClick={() => handleTokenChange("primary", color)} className="flex-1 hover:flex-[2] transition-all" style={{ backgroundColor: color }} />
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 text-[10px] text-[#8291AA]">Shades</p>
                <div className="flex h-6 overflow-hidden rounded-lg">
                  {tintsShadesTones.shades.map((color, idx) => (
                    <button key={idx} type="button" onClick={() => handleTokenChange("primary", color)} className="flex-1 hover:flex-[2] transition-all" style={{ backgroundColor: color }} />
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 text-[10px] text-[#8291AA]">Tones</p>
                <div className="flex h-6 overflow-hidden rounded-lg">
                  {tintsShadesTones.tones.map((color, idx) => (
                    <button key={idx} type="button" onClick={() => handleTokenChange("primary", color)} className="flex-1 hover:flex-[2] transition-all" style={{ backgroundColor: color }} />
                  ))}
                </div>
              </div>
            </div>
          </Section>

          <Section
            title="Palette Presets"
            expanded={sections.presets}
            onToggle={() => toggleSection("presets")}
          >
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PALETTE_STYLES.map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => handlePaletteReset(style)}
                    className="rounded-xl border border-[#263451]/40 bg-[#111A32] px-2 py-2 text-left transition hover:border-[#06B6D4]/40"
                  >
                    <p className="text-[10px] font-medium capitalize text-[#B8C4D9]">{style}</p>
                  </button>
                ))}
              </div>
              {customPresets.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {customPresets.map((preset, idx) => (
                    <div key={idx} className="flex items-center gap-1 rounded-xl border border-[#263451]/40 bg-[#111A32] px-2 py-2">
                      <button
                        type="button"
                        onClick={() => handleApplyCustomPreset(preset)}
                        className="flex-1 text-left text-[10px] font-medium capitalize text-[#B8C4D9]"
                      >
                        {preset.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomPreset(idx)}
                        className="text-[10px] text-[#06B6D4] hover:text-[#8B5CF6]"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Section>

          <Section
            title="Contrast"
            expanded={sections.contrast}
            onToggle={() => toggleSection("contrast")}
          >
            {contrastWithBg ? (
              <div className="space-y-2">
                <p className="text-xs text-[#B8C4D9]">
                  Text vs Background: {contrastWithBg.toFixed(1)}:1 ({getContrastRating(contrastWithBg)})
                </p>
                <div className="flex items-center gap-2 rounded-xl border border-[#263451]/40 bg-[#111A32] p-3">
                  <div className="flex-1 rounded-lg p-2 text-center text-xs font-semibold" style={{ backgroundColor: draft.tokens.text, color: draft.tokens.background }}>
                    AA
                  </div>
                  <div className="flex-1 rounded-lg p-2 text-center text-xs font-semibold" style={{ backgroundColor: draft.tokens.text, color: draft.tokens.background }}>
                    AAA
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#8291AA]">Unable to calculate contrast</p>
            )}
          </Section>

          <section className="rounded-2xl border border-[#6366F1]/25 bg-[#17213B]/90 p-4">
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#8B5CF6]">Live Preview</h4>
            <div
              className="space-y-3 rounded-xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-background)]/90 p-4"
              style={previewStyle}
            >
              <div className="flex items-center gap-3">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-xl" style={{ backgroundColor: "var(--tunex-surface-elevated)" }}>
                  <div className="flex size-full items-center justify-center">
                    <svg className="size-8" style={{ color: "var(--tunex-icon)" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 18V5l12-2v13" />
                      <circle cx="6" cy="18" r="3" />
                      <circle cx="18" cy="16" r="3" />
                    </svg>
                  </div>
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-center">
                  <p className="truncate text-sm font-semibold" style={{ color: "var(--tunex-text)" }}>Song Title</p>
                  <p className="truncate text-xs" style={{ color: "var(--tunex-muted-text)" }}>Artist Name</p>
                </div>
                <div className="flex items-center gap-1">
                  <button className="rounded-lg p-1.5 transition" style={{ color: "var(--tunex-text)" }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--tunex-hover)"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}>
                    <Heart className="size-4" />
                  </button>
                  <button className="rounded-lg p-1.5 transition" style={{ color: "var(--tunex-text)" }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--tunex-hover)"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}>
                    <MoreVertical className="size-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <button className="rounded-full px-4 py-1.5 text-xs font-semibold transition" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--tunex-hover)"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "var(--tunex-button)"}>
                  Play
                </button>
                <div className="flex items-center gap-2">
                  <button className="rounded-full p-1.5 transition" style={{ color: "var(--tunex-text)" }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--tunex-hover)"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}>
                    <Shuffle className="size-4" />
                  </button>
                  <button className="rounded-full p-1.5 transition" style={{ color: "var(--tunex-text)" }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--tunex-hover)"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}>
                    <SkipBack className="size-4" />
                  </button>
                  <button className="rounded-full p-2 transition" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--tunex-hover)"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "var(--tunex-button)"}>
                    <Play className="size-4 fill-current" />
                  </button>
                  <button className="rounded-full p-1.5 transition" style={{ color: "var(--tunex-text)" }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--tunex-hover)"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}>
                    <SkipForward className="size-4" />
                  </button>
                  <button className="rounded-full p-1.5 transition" style={{ color: "var(--tunex-text)" }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--tunex-hover)"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}>
                    <Repeat className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={snapshotName}
          onChange={(e) => setSnapshotName(e.target.value)}
          placeholder="Snapshot name..."
          className="h-9 flex-1 rounded-lg border border-[#263451]/40 bg-[#111A32] px-3 text-xs text-[#B8C4D9] outline-none focus:border-[#06B6D4]/60"
        />
        <button
          type="button"
          onClick={handleSaveSnapshot}
          className="rounded-lg border border-[#263451]/40 bg-[#111A32] px-3 py-1.5 text-xs text-[#8B5CF6] hover:border-[#06B6D4]/40 hover:text-[#06B6D4] transition"
        >
          Save Snapshot
        </button>
      </div>
    </div>
  );
}

function Section({ title, expanded, onToggle, children }: { title: string; expanded: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-violet-500/15 bg-violet-950/30 p-4 transition-all">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-violet-300/80">{title}</h4>
        <button
          type="button"
          onClick={onToggle}
          className="text-[10px] text-violet-300/50 hover:text-cyan-300 transition"
        >
          {expanded ? "Collapse" : "Expand"}
        </button>
      </div>
      {expanded && <div className="space-y-2">{children}</div>}
    </section>
  );
}
