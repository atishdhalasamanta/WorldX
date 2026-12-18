"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Settings2,
  Save,
  Layers,
  Sparkles,
  Volume2,
  Users,
  Clock,
  Radio,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import {
  getPlatformFeatureConfig,
  savePlatformFeatureConfig,
  type PlatformFeatureConfig,
} from "@/app/admin/actions/platform-features";

export default function AdminFeatureConfigurationPage() {
  const [config, setConfig] = useState<PlatformFeatureConfig>({
    crossfadeEnabled: true,
    gaplessPlayback: true,
    lyricsTranslation: true,
    collaborativePlaylists: true,
    highQualityAudio: true,
    sleepTimer: true,
    artistFollowing: true,
    tuneXWrapped: true,
    radioMode: true,
    guestListening: true,
  });

  const [_isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    getPlatformFeatureConfig()
      .then((res) => {
        setConfig(res);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await savePlatformFeatureConfig(config);
      if (res.success) {
        toast.success("Platform feature configuration updated");
      } else {
        toast.error(res.error || "Failed to update configuration");
      }
    } catch {
      toast.error("Failed to save changes");
    } finally {
      setIsSaving(false);
    }
  };

  const featureItems: {
    key: keyof PlatformFeatureConfig;
    label: string;
    description: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: "crossfadeEnabled",
      label: "Dual-Deck Audio Crossfade",
      description: "Allow listeners to configure smooth 1-12s audio transitions between tracks",
      icon: <Volume2 className="size-4 text-cyan-400" />,
    },
    {
      key: "gaplessPlayback",
      label: "Gapless Playback Engine",
      description: "Pre-buffer next tracks in queue for zero-silence continuous listening",
      icon: <Layers className="size-4 text-violet-400" />,
    },
    {
      key: "lyricsTranslation",
      label: "Synced Lyrics & Translation AI",
      description: "Enable multi-language translation and romanization in Lyrics Panel",
      icon: <FileText className="size-4 text-emerald-400" />,
    },
    {
      key: "collaborativePlaylists",
      label: "Collaborative Playlists",
      description: "Allow multiple users to curate, add, and reorder shared playlists",
      icon: <Users className="size-4 text-amber-400" />,
    },
    {
      key: "sleepTimer",
      label: "Sleep Timer & Audio Fade",
      description: "Timer presets (15m, 30m, end of track) with gentle volume ramp-down",
      icon: <Clock className="size-4 text-cyan-400" />,
    },
    {
      key: "artistFollowing",
      label: "Artist Following System",
      description: "Enable users to follow verified artists and receive new release updates",
      icon: <Users className="size-4 text-purple-400" />,
    },
    {
      key: "radioMode",
      label: "Radio Mode & TuneX Flow",
      description: "Automated song and artist radio generation powered by similarity graph",
      icon: <Radio className="size-4 text-pink-400" />,
    },
    {
      key: "tuneXWrapped",
      label: "TuneX Wrapped & Music Reports",
      description: "Yearly audio retrospectives, monthly digest reports, and audio aura metrics",
      icon: <Sparkles className="size-4 text-cyan-400" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Settings2 className="size-6 text-cyan-400" />
              Platform Feature Configuration
            </h1>
            <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 text-xs font-mono">
              System Flags
            </Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Global switches and feature toggles controlling next-gen TuneX capabilities across the platform
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-cyan-500 hover:bg-cyan-400 text-black font-semibold shadow-lg shadow-cyan-500/20"
        >
          <Save className="size-4 mr-1.5" />
          {isSaving ? "Saving..." : "Save Feature Flags"}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {featureItems.map((item) => (
          <Card key={item.key} className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 shrink-0 mt-0.5">
                  {item.icon}
                </div>
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-bold text-white truncate">{item.label}</p>
                  <p className="text-[11px] text-slate-400 leading-tight">{item.description}</p>
                </div>
              </div>

              <Switch
                checked={Boolean(config[item.key])}
                onCheckedChange={(checked) => setConfig({ ...config, [item.key]: checked })}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
