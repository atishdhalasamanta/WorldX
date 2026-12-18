"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Sliders,
  Save,
  BrainCircuit,
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import {
  getAdminRecommendationConfig,
  saveAdminRecommendationConfig,
  type RecommendationSettings,
} from "@/app/admin/actions/platform-features";

export default function AdminRecommendationsPage() {
  const [config, setConfig] = useState<RecommendationSettings>({
    explorationRate: 35,
    recencyWeight: 40,
    genreAffinityWeight: 75,
    popularityBias: 50,
    minPlayThresholdForAffinity: 3,
    autoDJEnabled: true,
    featuredRecommendationIds: [],
  });

  const [_isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    getAdminRecommendationConfig()
      .then((res) => {
        setConfig(res);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await saveAdminRecommendationConfig(config);
      if (res.success) {
        toast.success("Recommendation engine parameters updated");
      } else {
        toast.error(res.error || "Failed to update configuration");
      }
    } catch {
      toast.error("Failed to save changes");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <BrainCircuit className="size-6 text-cyan-400" />
              Recommendation Engine
            </h1>
            <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 text-xs">
              Algorithmic Tuning
            </Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Fine-tune discovery weights, exploration balance, and Flow smart recommendation parameters
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-cyan-500 hover:bg-cyan-400 text-black font-semibold shadow-lg shadow-cyan-500/20"
        >
          <Save className="size-4 mr-1.5" />
          {isSaving ? "Saving..." : "Save Parameters"}
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Core Algorithm Weights */}
        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-base text-white flex items-center gap-2">
              <Sliders className="size-4 text-cyan-400" />
              Exploration & Affinity Weights
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Balances personalized taste memory versus serendipitous discovery
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Exploration Rate */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-200">Exploration Rate (Novelty)</span>
                <span className="text-cyan-400 font-mono">{config.explorationRate}%</span>
              </div>
              <Slider
                value={[config.explorationRate]}
                min={0}
                max={100}
                step={5}
                onValueChange={([val]) => setConfig({ ...config, explorationRate: val })}
                className="py-1"
              />
              <p className="text-[11px] text-slate-500">
                Higher values introduce new artists and genres the listener has never heard.
              </p>
            </div>

            {/* Genre Affinity Weight */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-200">Genre Affinity Strength</span>
                <span className="text-cyan-400 font-mono">{config.genreAffinityWeight}%</span>
              </div>
              <Slider
                value={[config.genreAffinityWeight]}
                min={0}
                max={100}
                step={5}
                onValueChange={([val]) => setConfig({ ...config, genreAffinityWeight: val })}
                className="py-1"
              />
              <p className="text-[11px] text-slate-500">
                Weight given to songs matching user&apos;s historically top-streamed genres.
              </p>
            </div>

            {/* Recency Weight */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-200">Recency Multiplier</span>
                <span className="text-cyan-400 font-mono">{config.recencyWeight}%</span>
              </div>
              <Slider
                value={[config.recencyWeight]}
                min={0}
                max={100}
                step={5}
                onValueChange={([val]) => setConfig({ ...config, recencyWeight: val })}
                className="py-1"
              />
              <p className="text-[11px] text-slate-500">
                Prioritizes songs released or discovered in the last 60 days.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Feature Switches & Flow Settings */}
        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-base text-white flex items-center gap-2">
              <Radio className="size-4 text-violet-400" />
              TuneX Flow & Continuous Radio
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Configure endless auto-generation behavior when queue nears completion
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-white">Smart Autopilot / Auto-DJ</p>
                <p className="text-[11px] text-slate-400">
                  Continuously queues similar tracks when the current playlist finishes
                </p>
              </div>
              <Switch
                checked={config.autoDJEnabled}
                onCheckedChange={(checked) => setConfig({ ...config, autoDJEnabled: checked })}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-200">Popularity Baseline Bias</span>
                <span className="text-violet-400 font-mono">{config.popularityBias}%</span>
              </div>
              <Slider
                value={[config.popularityBias]}
                min={0}
                max={100}
                step={5}
                onValueChange={([val]) => setConfig({ ...config, popularityBias: val })}
                className="py-1"
              />
              <p className="text-[11px] text-slate-500">
                Balances platform-wide trending hits against niche catalog tracks.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-gradient-to-tr from-cyan-950/20 to-violet-950/20 border border-cyan-500/10 space-y-2">
              <span className="text-xs font-semibold text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="size-3.5" /> Recommendation Engine Health
              </span>
              <p className="text-[11px] text-slate-400">
                TuneX hybrid recommendation engine computes song similarities based on cosine distance over acoustic DNA tags, artist co-occurrences, and language/mood clusters.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
