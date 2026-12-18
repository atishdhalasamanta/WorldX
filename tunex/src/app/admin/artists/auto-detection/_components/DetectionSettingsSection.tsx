"use client";

import { useState } from "react";
import { Loader2, Save, Settings2, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { ArtistDetectionSettings } from "./types";

const SOURCE_LABELS: Array<{
  key: keyof ArtistDetectionSettings["enabledSources"];
  label: string;
  desc: string;
}> = [
  { key: "musicbrainz", label: "MusicBrainz", desc: "Official artist MBID, country, genres, aliases & relations" },
  { key: "wikidata", label: "Wikidata", desc: "Structured official social handles & P856 websites" },
  { key: "wikipedia", label: "Wikipedia", desc: "Music-verified biographies & primary artist portraits" },
  { key: "wikimedia_commons", label: "Wikimedia Commons", desc: "Distinct landscape banners & cover artwork" },
  { key: "deezer", label: "Deezer Public API", desc: "Exact-match fallback portrait (flagged for visual review)" },
  { key: "official_website", label: "Official Artist Websites", desc: "Extracts verified social links directly from official homepages" },
  { key: "song_credits", label: "Song & Credit Scanner", desc: "Discovers artists & contributors from songs & song_credits" },
];

export function DetectionSettingsSection({
  settings,
  onSaved,
  onNotify,
}: {
  settings: ArtistDetectionSettings;
  onSaved: (next: ArtistDetectionSettings) => void;
  onNotify: (opts: { title: string; description: string; variant?: "default" | "destructive" }) => void;
}) {
  const [draft, setDraft] = useState<ArtistDetectionSettings>(settings);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/artists/auto-detection/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.settings) {
        throw new Error(json.error || "Failed to save settings");
      }
      onSaved(json.settings);
      onNotify({
        title: "Detection Settings Saved",
        description: "Configuration persisted securely to Supabase app_settings.",
      });
    } catch (err) {
      onNotify({
        title: "Settings Save Failed",
        description: err instanceof Error ? err.message : "Validation failed",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="border-[#263451] bg-[#111A32]/75 backdrop-blur-md">
        <CardHeader className="pb-3 pt-4 px-4">
          <CardTitle className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
            <Settings2 className="size-4 text-cyan-300" />
            Modular Detection Sources
          </CardTitle>
          <p className="text-xs text-[#8291AA]">
            Enable or disable upstream intelligence providers. All API credentials remain strictly
            server-side.
          </p>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-3">
          {SOURCE_LABELS.map((src) => (
            <div
              key={src.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#263451] bg-[#0D1224]/75 px-3 py-2.5"
            >
              <div className="min-w-0">
                <Label className="text-xs font-semibold text-[#F8FAFC]">{src.label}</Label>
                <p className="text-[11px] text-[#8291AA]">{src.desc}</p>
              </div>
              <Switch
                checked={draft.enabledSources[src.key]}
                onCheckedChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    enabledSources: { ...prev.enabledSources, [src.key]: v },
                  }))
                }
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-[#263451] bg-[#111A32]/75 backdrop-blur-md">
        <CardHeader className="pb-3 pt-4 px-4">
          <CardTitle className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
            <ShieldCheck className="size-4 text-indigo-300" />
            Thresholds, Safety &amp; Execution Policy
          </CardTitle>
          <p className="text-xs text-[#8291AA]">
            Control matching strictness, batch execution, retries, and safety approvals.
          </p>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label className="text-[#F8FAFC]">Confidence Threshold</Label>
              <span className="font-mono text-cyan-300">
                {Math.round(draft.confidenceThreshold * 100)}%
              </span>
            </div>
            <Slider
              min={50}
              max={99}
              step={1}
              value={[Math.round(draft.confidenceThreshold * 100)]}
              onValueChange={([v]) =>
                setDraft((p) => ({ ...p, confidenceThreshold: Number((v / 100).toFixed(2)) }))
              }
            />
            <p className="text-[11px] text-[#8291AA]">
              Candidates below this threshold are always marked &ldquo;Needs Review&rdquo;.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label className="text-[#F8FAFC]">Duplicate Similarity Threshold</Label>
              <span className="font-mono text-pink-300">
                {Math.round(draft.duplicateSimilarityThreshold * 100)}%
              </span>
            </div>
            <Slider
              min={70}
              max={98}
              step={1}
              value={[Math.round(draft.duplicateSimilarityThreshold * 100)]}
              onValueChange={([v]) =>
                setDraft((p) => ({
                  ...p,
                  duplicateSimilarityThreshold: Number((v / 100).toFixed(2)),
                }))
              }
            />
          </div>

          <Separator className="bg-[#263451]" />

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label className="text-xs text-[#F8FAFC]">Batch Size (1–8)</Label>
              <Input
                type="number"
                min={1}
                max={8}
                value={draft.batchSize}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    batchSize: Math.max(1, Math.min(8, Number(e.target.value) || 4)),
                  }))
                }
                className="mt-1 h-8 text-xs bg-[#0D1224] border-[#263451]"
              />
            </div>
            <div>
              <Label className="text-xs text-[#F8FAFC]">Retry Limit (0–5)</Label>
              <Input
                type="number"
                min={0}
                max={5}
                value={draft.retryLimit}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    retryLimit: Math.max(0, Math.min(5, Number(e.target.value) || 0)),
                  }))
                }
                className="mt-1 h-8 text-xs bg-[#0D1224] border-[#263451]"
              />
            </div>
            <div>
              <Label className="text-xs text-[#F8FAFC]">Scan Frequency</Label>
              <Select
                value={draft.scanFrequency}
                onValueChange={(v) =>
                  setDraft((p) => ({
                    ...p,
                    scanFrequency: v as ArtistDetectionSettings["scanFrequency"],
                  }))
                }
              >
                <SelectTrigger className="mt-1 h-8 text-xs bg-[#0D1224] border-[#263451]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
                  <SelectItem value="manual">Manual Only</SelectItem>
                  <SelectItem value="hourly">Hourly</SelectItem>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator className="bg-[#263451]" />

          <div className="space-y-2.5">
            {(
              [
                {
                  key: "manualApprovalRequired",
                  label: "Require Manual Approval",
                  desc: "Stage all detected candidates for admin review before updating artist rows",
                },
                {
                  key: "automaticEnrichment",
                  label: "Automatic Enrichment",
                  desc: "Auto-run background enrichment on newly discovered artists",
                },
                {
                  key: "imageValidationEnabled",
                  label: "Image Integrity Validation",
                  desc: "Enforce distinctness across profile/banner/cover and block invalid URLs",
                },
                {
                  key: "socialVerificationEnabled",
                  label: "Social Link Verification",
                  desc: "Verify official social handles & reject fan/unofficial profiles",
                },
              ] as const
            ).map((toggle) => (
              <div
                key={toggle.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#263451] bg-[#0D1224]/75 px-3 py-2"
              >
                <div>
                  <Label className="text-xs font-semibold text-[#F8FAFC]">{toggle.label}</Label>
                  <p className="text-[11px] text-[#8291AA]">{toggle.desc}</p>
                </div>
                <Switch
                  checked={draft[toggle.key]}
                  onCheckedChange={(v) => setDraft((p) => ({ ...p, [toggle.key]: v }))}
                />
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              disabled={saving}
              onClick={() => void handleSave()}
              className="bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white"
            >
              {saving ? (
                <Loader2 className="size-4 mr-1.5 animate-spin" />
              ) : (
                <Save className="size-4 mr-1.5" />
              )}
              Save Detection Settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
