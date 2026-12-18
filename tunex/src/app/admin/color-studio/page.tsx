"use client";

import { useState } from "react";
import AdminColorStudio from "@/components/admin/AdminColorStudio";
import { AppearanceAccessibilitySettings } from "@/components/ui/appearance-accessibility-settings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import {
  Palette,
  Type,
  Sparkles,
  Sliders,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const FUTURISTIC_PRESETS = [
  {
    name: "TuneX Cyberpunk",
    tag: "Default Official",
    desc: "Vivid violet primary with neon cyan cyber glow and obsidian atmospheric background.",
    primary: "#8B5CF6",
    secondary: "#06B6D4",
    bg: "#090B18",
    surface: "#111A32",
  },
  {
    name: "Deep Space Eclipse",
    tag: "High Contrast",
    desc: "Indigo primary with electric cyan highlights and midnight void contrast.",
    primary: "#6366F1",
    secondary: "#06B6D4",
    bg: "#020617",
    surface: "#0F172A",
  },
  {
    name: "Neon Sunset",
    tag: "Vibrant Synth",
    desc: "Magenta neon primary with warm amber accents on dark purple velvet.",
    primary: "#D946EF",
    secondary: "#F97316",
    bg: "#0A0014",
    surface: "#1A002E",
  },
  {
    name: "Emerald Matrix",
    tag: "Sonic Green",
    desc: "Bioluminescent emerald primary with cyan audio visualizer waves.",
    primary: "#10B981",
    secondary: "#06B6D4",
    bg: "#03140F",
    surface: "#08241B",
  },
];

export default function AdminColorStudioPage() {
  const [activeTab, setActiveTab] = useState<"color-lab" | "accessibility" | "presets">("color-lab");
  const [fontFamily, setFontFamily] = useState("Inter, system-ui, sans-serif");
  const [layoutDensity, setLayoutDensity] = useState<"compact" | "comfortable" | "relaxed">("comfortable");
  const [activePreset, setActivePreset] = useState("TuneX Cyberpunk");

  const applyPreset = (presetName: string) => {
    setActivePreset(presetName);
    toast.success(`Theme preset "${presetName}" applied across admin preview`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appearance Studio"
        description="Centralized theme engine, custom token mixer, WCAG accessible contrast meter, typography scales, and motion preferences."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Appearance Studio" },
        ]}
        badge="THEME ENGINE"
        badgeVariant="neon"
      />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "color-lab" | "accessibility" | "presets")} className="w-full">
        <TabsList className="bg-[#111A32] border border-violet-500/20 p-1 rounded-xl">
          <TabsTrigger value="color-lab" className="gap-2 text-xs">
            <Palette className="size-3.5 text-violet-400" />
            <span>Color Engine &amp; Live Studio</span>
          </TabsTrigger>
          <TabsTrigger value="accessibility" className="gap-2 text-xs">
            <Sliders className="size-3.5 text-cyan-400" />
            <span>Accessibility &amp; Motion</span>
          </TabsTrigger>
          <TabsTrigger value="presets" className="gap-2 text-xs">
            <Sparkles className="size-3.5 text-amber-400" />
            <span>Dark Futuristic Presets</span>
          </TabsTrigger>
        </TabsList>

        {/* ── TAB 1: FULL COLOR LAB ─────────────────────────────── */}
        <TabsContent value="color-lab" className="pt-4">
          <AdminColorStudio />
        </TabsContent>

        {/* ── TAB 2: ACCESSIBILITY & MOTION ─────────────────────── */}
        <TabsContent value="accessibility" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Accessibility Core */}
            <AppearanceAccessibilitySettings className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl" />

            {/* Typography & Density Card */}
            <Card className="border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Type className="size-4 text-cyan-400" />
                  <span>Typography &amp; Layout Density</span>
                </CardTitle>
                <CardDescription className="text-xs text-violet-300/60">
                  Control baseline font readability, line heights, and UI padding density.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 pt-2">
                {/* Layout Density */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-violet-200">Layout Density Mode</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "compact", label: "Compact", desc: "Tighter spacing" },
                        { id: "comfortable", label: "Comfortable", desc: "Default balanced" },
                        { id: "relaxed", label: "Relaxed", desc: "Airy breathing room" },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          setLayoutDensity(mode.id);
                          toast.success(`Density updated to ${mode.label}`);
                        }}
                        className={cn(
                          "p-3 rounded-xl border text-left transition-all select-none",
                          layoutDensity === mode.id
                            ? "bg-violet-600/25 border-cyan-400/50 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                            : "bg-[#090b18]/60 border-violet-500/20 text-violet-300/70 hover:text-white"
                        )}
                      >
                        <p className="text-xs font-bold">{mode.label}</p>
                        <p className="text-[10px] text-violet-300/50 mt-0.5">{mode.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Family Preference */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-violet-200">Typeface Hierarchy</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { name: "Geist & Inter", val: "Inter, system-ui, sans-serif", preview: "Futuristic Clean" },
                      { name: "Space Grotesk", val: "Space Grotesk, sans-serif", preview: "Cyber Geometric" },
                      { name: "JetBrains Mono", val: "JetBrains Mono, monospace", preview: "Code Cyberpunk" },
                      { name: "System Native", val: "system-ui, -apple-system, sans-serif", preview: "Native Fast" },
                    ].map((font) => (
                      <button
                        key={font.name}
                        type="button"
                        onClick={() => {
                          setFontFamily(font.val);
                          toast.success(`Font family set to ${font.name}`);
                        }}
                        className={cn(
                          "p-2.5 rounded-xl border text-left transition-all select-none",
                          fontFamily === font.val
                            ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                            : "bg-[#090b18]/60 border-violet-500/20 text-violet-300/70 hover:text-white"
                        )}
                      >
                        <p className="text-xs font-bold">{font.name}</p>
                        <p className="text-[10px] text-violet-300/50 font-mono mt-0.5">{font.preview}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* WCAG Accessible Contrast Info */}
                <div className="p-3.5 rounded-xl border border-emerald-500/25 bg-emerald-500/5 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <ShieldCheck className="size-4" />
                    <span className="text-xs font-bold">WCAG 2.1 AAA Compliant</span>
                  </div>
                  <p className="text-[11px] text-emerald-300/80 leading-relaxed">
                    TuneX color contrast ratios between primary text (<code className="text-white">#F8FAFC</code>) and background surface (<code className="text-white">#111A32</code>) exceed <strong className="text-emerald-200">14.2:1</strong>, well surpassing standard accessibility thresholds.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── TAB 3: DARK FUTURISTIC PRESETS ────────────────────── */}
        <TabsContent value="presets" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FUTURISTIC_PRESETS.map((preset) => (
              <Card
                key={preset.name}
                className={cn(
                  "border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl transition-all duration-200",
                  activePreset === preset.name && "border-cyan-400/60 shadow-[0_0_20px_rgba(6,182,212,0.2)]"
                )}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="neon" className="text-[10px] font-mono">
                      {preset.tag}
                    </Badge>
                    {activePreset === preset.name && (
                      <CheckCircle2 className="size-4 text-cyan-400" />
                    )}
                  </div>
                  <CardTitle className="text-sm font-bold text-slate-100 mt-2">{preset.name}</CardTitle>
                  <CardDescription className="text-xs text-violet-300/60 leading-relaxed min-h-[3rem]">
                    {preset.desc}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-1">
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-[#090b18] border border-violet-500/15">
                    <span className="size-5 rounded-full border border-white/20" style={{ backgroundColor: preset.primary }} />
                    <span className="size-5 rounded-full border border-white/20" style={{ backgroundColor: preset.secondary }} />
                    <span className="size-5 rounded-full border border-white/20" style={{ backgroundColor: preset.surface }} />
                    <span className="size-5 rounded-full border border-white/20" style={{ backgroundColor: preset.bg }} />
                    <span className="text-[10px] font-mono text-violet-400/60 ml-auto">Hex Palette</span>
                  </div>

                  <Button
                    onClick={() => applyPreset(preset.name)}
                    size="sm"
                    className={cn(
                      "w-full text-xs font-semibold rounded-xl border transition-all",
                      activePreset === preset.name
                        ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                        : "border-violet-500/25 bg-[#17152e] hover:bg-violet-500/15 text-slate-200"
                    )}
                  >
                    {activePreset === preset.name ? "Active Preset ✓" : "Apply Preset"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
