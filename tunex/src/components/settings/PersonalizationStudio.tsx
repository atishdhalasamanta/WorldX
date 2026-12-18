"use client";

import { useEffect, useState, useCallback } from "react";
import { Palette, Sparkles, Layout, MonitorPlay, Mic2, RotateCcw, Check } from "lucide-react";
import { toast } from "sonner";
import {
  ACCENT_PRESETS,
  DEFAULT_PERSONALIZATION,
  applyPersonalizationToDocument,
  loadPersonalizationConfig,
  savePersonalizationConfig,
  type PersonalizationConfig,
} from "@/lib/theme/personalization";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function PersonalizationStudio({ className }: { className?: string }) {
  const [config, setConfig] = useState<PersonalizationConfig>(() => loadPersonalizationConfig());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    applyPersonalizationToDocument(config);
  }, [config]);

  // Hydrate from server settings on mount
  useEffect(() => {
    let active = true;
    fetch("/api/user/settings", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.success || !json.data?.appearance) return;
        const serverApp = json.data.appearance as Partial<PersonalizationConfig>;
        const merged = { ...DEFAULT_PERSONALIZATION, ...serverApp };
        setConfig(merged);
        savePersonalizationConfig(merged);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const persistServer = useCallback(async (next: PersonalizationConfig) => {
    setSaving(true);
    try {
      await fetch("/api/user/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ appearance: next }),
      });
    } catch {
      // localStorage already updated
    } finally {
      setSaving(false);
    }
  }, []);

  const updateField = <K extends keyof PersonalizationConfig>(
    key: K,
    value: PersonalizationConfig[K]
  ) => {
    const next = { ...config, [key]: value };
    setConfig(next);
    savePersonalizationConfig(next);
    void persistServer(next);
  };

  const handleReset = () => {
    setConfig(DEFAULT_PERSONALIZATION);
    savePersonalizationConfig(DEFAULT_PERSONALIZATION);
    void persistServer(DEFAULT_PERSONALIZATION);
    toast.success("Restored TuneX default Midnight, Electric Indigo & Cyber Cyan identity");
  };

  return (
    <Card className={cn("border-cyan-500/20 bg-[#111A32]/85 backdrop-blur-xl", className)}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4 border-b border-cyan-500/15">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-cyan-500/30 text-cyan-300">
            <Palette className="size-5" />
          </div>
          <div>
            <CardTitle className="text-lg font-display text-[#F8FAFC]">
              Personalization Studio
            </CardTitle>
            <CardDescription className="text-xs text-[#8291AA]">
              Customize accent colors, player themes, mini-player style, lyrics theme &amp; motion
              {saving ? " • Syncing..." : ""}
            </CardDescription>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleReset}
          className="rounded-xl border-[#263451] bg-[#0D1426] text-xs text-[#B8C4D9] gap-1.5"
        >
          <RotateCcw className="size-3.5 text-cyan-400" />
          Default Theme
        </Button>
      </CardHeader>

      <CardContent className="p-5 space-y-6">
        {/* Accent Color Presets */}
        <div className="space-y-2.5">
          <Label className="text-xs font-semibold uppercase tracking-wider text-cyan-200/80">
            Accent Color Identity
          </Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {(Object.keys(ACCENT_PRESETS) as Array<PersonalizationConfig["accentPreset"]>).map(
              (presetKey) => {
                const p = ACCENT_PRESETS[presetKey];
                const selected = config.accentPreset === presetKey;
                return (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => updateField("accentPreset", presetKey)}
                    className={cn(
                      "rounded-2xl border p-3 text-left transition-all",
                      selected
                        ? "border-cyan-400 bg-[#17213B] ring-1 ring-cyan-400/40"
                        : "border-[#263451] bg-[#0D1426]/80 hover:border-indigo-400/40"
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="size-4 rounded-full" style={{ backgroundColor: p.primary }} />
                        <span className="size-4 rounded-full" style={{ backgroundColor: p.secondary }} />
                      </div>
                      {selected && <Check className="size-3.5 text-cyan-300" />}
                    </div>
                    <p className="text-[11px] font-semibold text-[#F8FAFC] leading-snug">{p.label}</p>
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Player Theme, Mini-Player Style, Lyrics Theme, Layout Density */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-[#B8C4D9] flex items-center gap-1.5">
              <MonitorPlay className="size-3.5 text-cyan-400" />
              Player Theme
            </Label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "midnight-glass", label: "Midnight Glass" },
                  { id: "cyber-neon", label: "Cyber Neon" },
                  { id: "minimal-matte", label: "Minimal Matte" },
                  { id: "aurora-dynamic", label: "Aurora Glow" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField("playerTheme", opt.id)}
                  className={cn(
                    "rounded-xl border px-2.5 py-2 text-[11px] font-medium transition",
                    config.playerTheme === opt.id
                      ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200"
                      : "border-[#263451] bg-[#0D1426] text-[#8291AA] hover:text-white"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold text-[#B8C4D9] flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-indigo-400" />
              Mini-Player Style
            </Label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "docked", label: "Docked" },
                  { id: "floating-pill", label: "Floating" },
                  { id: "compact", label: "Compact" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField("miniPlayerStyle", opt.id)}
                  className={cn(
                    "rounded-xl border px-2 py-2 text-[11px] font-medium transition",
                    config.miniPlayerStyle === opt.id
                      ? "border-indigo-400/60 bg-indigo-500/20 text-indigo-200"
                      : "border-[#263451] bg-[#0D1426] text-[#8291AA] hover:text-white"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold text-[#B8C4D9] flex items-center gap-1.5">
              <Mic2 className="size-3.5 text-cyan-400" />
              Lyrics Theme
            </Label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "karaoke-glow", label: "Karaoke Glow" },
                  { id: "studio-minimal", label: "Minimal" },
                  { id: "cyber-contrast", label: "High Contrast" },
                  { id: "album-blur", label: "Album Blur" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField("lyricsTheme", opt.id)}
                  className={cn(
                    "rounded-xl border px-2 py-2 text-[11px] font-medium transition",
                    config.lyricsTheme === opt.id
                      ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200"
                      : "border-[#263451] bg-[#0D1426] text-[#8291AA] hover:text-white"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold text-[#B8C4D9] flex items-center gap-1.5">
              <Layout className="size-3.5 text-indigo-400" />
              Layout Density
            </Label>
            <div className="grid grid-cols-2 gap-1.5">
              {(["comfortable", "compact"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => updateField("layoutDensity", d)}
                  className={cn(
                    "rounded-xl border px-2.5 py-2 text-[11px] font-medium capitalize transition",
                    config.layoutDensity === d
                      ? "border-indigo-400/60 bg-indigo-500/20 text-indigo-200"
                      : "border-[#263451] bg-[#0D1426] text-[#8291AA] hover:text-white"
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Visual Behavior Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-cyan-500/10">
          <div className="flex items-center justify-between rounded-xl border border-[#263451] bg-[#0D1426] p-3">
            <div>
              <p className="text-xs font-semibold text-[#F8FAFC]">Dynamic Album-Art BG</p>
              <p className="text-[10px] text-[#8291AA]">Blend cover colors in player</p>
            </div>
            <Switch
              checked={config.dynamicAlbumBg}
              onCheckedChange={(v) => updateField("dynamicAlbumBg", v)}
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#263451] bg-[#0D1426] p-3">
            <div>
              <p className="text-xs font-semibold text-[#F8FAFC]">Animated Backgrounds</p>
              <p className="text-[10px] text-[#8291AA]">Subtle ambient canvas &amp; gradients</p>
            </div>
            <Switch
              checked={config.animatedBackgrounds}
              onCheckedChange={(v) => updateField("animatedBackgrounds", v)}
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#263451] bg-[#0D1426] p-3">
            <div>
              <p className="text-xs font-semibold text-[#F8FAFC]">Reduced Motion</p>
              <p className="text-[10px] text-[#8291AA]">Minimize transitions &amp; spin</p>
            </div>
            <Switch
              checked={config.reducedMotion}
              onCheckedChange={(v) => updateField("reducedMotion", v)}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
