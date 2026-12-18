"use client";

import * as React from "react";
import { Eye, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

export interface AccessibilitySettings {
  reducedMotion: boolean;
  highContrast: boolean;
  ambientGlow: boolean;
  fontSize: "normal" | "large" | "xlarge";
  audioScreenReaderHints: boolean;
}

const STORAGE_KEY = "tunex_accessibility_preferences";

const defaultSettings: AccessibilitySettings = {
  reducedMotion: false,
  highContrast: false,
  ambientGlow: true,
  fontSize: "normal",
  audioScreenReaderHints: true,
};

export function useAccessibilitySettings() {
  const [settings, setSettings] = React.useState<AccessibilitySettings>(() => {
    if (typeof window === "undefined") return defaultSettings;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return { ...defaultSettings, ...JSON.parse(stored) };
    } catch {
      // fallback
    }
    return defaultSettings;
  });

  const updateSetting = <K extends keyof AccessibilitySettings>(
    key: K,
    value: AccessibilitySettings[K]
  ) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return { settings, updateSetting };
}

export function AppearanceAccessibilitySettings({
  className,
}: {
  className?: string;
}) {
  const { settings, updateSetting } = useAccessibilitySettings();

  const handleToggle = (
    key: keyof AccessibilitySettings,
    checked: boolean,
    label: string
  ) => {
    updateSetting(key, checked);
    toast.success(`${label} ${checked ? "enabled" : "disabled"}`);
  };

  return (
    <div className={cn("space-y-6 select-none", className)}>
      {/* Visual Effects & Motion */}
      <Card className="rounded-2xl border border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl shadow-xl">
        <CardHeader className="pb-3 border-b border-violet-500/15">
          <div className="flex items-center gap-2.5">
            <div className="grid size-8 place-items-center rounded-xl bg-violet-500/15 border border-violet-500/30 text-cyan-300">
              <Sparkles className="size-4" />
            </div>
            <div>
              <CardTitle className="text-base text-[#f8fafc]">
                Visual &amp; Motion Controls
              </CardTitle>
              <CardDescription className="text-xs text-[#c4b5fd]/80">
                Adjust cinematic glows, animations, and transitions
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold text-[#f8fafc]">
                Reduced Motion
              </Label>
              <p className="text-xs text-[#c4b5fd]/70">
                Disables spinning vinyls, pulsating ambient visualizers, and heavy transitions.
              </p>
            </div>
            <Switch
              checked={settings.reducedMotion}
              onCheckedChange={(c) => handleToggle("reducedMotion", c, "Reduced motion")}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-violet-500/10 pt-4">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold text-[#f8fafc]">
                Ambient Background Glows
              </Label>
              <p className="text-xs text-[#c4b5fd]/70">
                Render dynamic atmospheric radial gradients and album artwork backdrop blurs.
              </p>
            </div>
            <Switch
              checked={settings.ambientGlow}
              onCheckedChange={(c) => handleToggle("ambientGlow", c, "Ambient lighting")}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-violet-500/10 pt-4">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold text-[#f8fafc]">
                High Contrast Outlines
              </Label>
              <p className="text-xs text-[#c4b5fd]/70">
                Sharpen card borders and navigation dividers for increased legibility.
              </p>
            </div>
            <Switch
              checked={settings.highContrast}
              onCheckedChange={(c) => handleToggle("highContrast", c, "High contrast")}
            />
          </div>
        </CardContent>
      </Card>

      {/* Typography & Readability */}
      <Card className="rounded-2xl border border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl shadow-xl">
        <CardHeader className="pb-3 border-b border-violet-500/15">
          <div className="flex items-center gap-2.5">
            <div className="grid size-8 place-items-center rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
              <Eye className="size-4" />
            </div>
            <div>
              <CardTitle className="text-base text-[#f8fafc]">
                Readability &amp; Scale
              </CardTitle>
              <CardDescription className="text-xs text-[#c4b5fd]/80">
                Customize typography scaling and screen reader feedback
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          <div className="space-y-2">
            <Label className="text-sm font-semibold text-[#f8fafc]">
              Catalogue Font Scale
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {(["normal", "large", "xlarge"] as const).map((scale) => (
                <Button
                  key={scale}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    updateSetting("fontSize", scale);
                    toast.success(`Font scale set to ${scale}`);
                  }}
                  className={cn(
                    "h-10 rounded-xl border-violet-500/25 bg-[#17152e]/80 text-xs font-semibold capitalize transition-all",
                    settings.fontSize === scale
                      ? "border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                      : "text-[#c4b5fd] hover:text-white hover:border-violet-400/50"
                  )}
                >
                  {scale === "normal" ? "Standard" : scale === "large" ? "Large" : "Extra Large"}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-violet-500/10 pt-4">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold text-[#f8fafc]">
                Screen Reader Audio Hints
              </Label>
              <p className="text-xs text-[#c4b5fd]/70">
                Include explicit track state labels (bitrate, duration, spatial badge) for assistive tech.
              </p>
            </div>
            <Switch
              checked={settings.audioScreenReaderHints}
              onCheckedChange={(c) => handleToggle("audioScreenReaderHints", c, "Audio screen reader hints")}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
