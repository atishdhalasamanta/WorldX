"use client";

import { useState } from "react";
import { Eye, Loader2, Play, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DETECTABLE_FIELD_LABELS, type DetectableFieldName } from "@/lib/artists/enrichment-validators";
import { ConfidenceBadge, StatusBadge } from "./status-badge";

interface PreviewOutcome {
  artistId: string;
  artistName: string;
  status: string;
  missingFields: DetectableFieldName[];
  candidates: Array<{
    field_name: DetectableFieldName;
    detected_value: string;
    source: string;
    confidence: number;
    status: string;
    match_reason: string;
  }>;
  error?: string;
}

export function PreviewChangesDialog({
  open,
  onOpenChange,
  selectedArtistIds,
  onRunCommittedScan,
  onNotify,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedArtistIds: string[];
  onRunCommittedScan: () => void;
  onNotify: (opts: { title: string; description: string; variant?: "default" | "destructive" }) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [outcomes, setOutcomes] = useState<PreviewOutcome[] | null>(null);

  const runDryRun = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/artists/auto-detection/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: selectedArtistIds.length > 0 ? "artist" : "sample_missing",
          artistIds: selectedArtistIds.length > 0 ? selectedArtistIds.slice(0, 5) : undefined,
          limit: 3,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Preview failed");
      }
      setOutcomes(json.outcomes || []);
    } catch (err) {
      onNotify({
        title: "Dry-Run Preview Failed",
        description: err instanceof Error ? err.message : "Could not preview changes",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-[#080B16] border-[#263451] text-[#F8FAFC]">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <Eye className="size-4 text-cyan-300" />
            Preview Changes (Read-Only Dry Run)
          </DialogTitle>
          <DialogDescription className="text-[#8291AA]">
            Simulates detection on{" "}
            {selectedArtistIds.length > 0
              ? `${Math.min(5, selectedArtistIds.length)} selected artist(s)`
              : "3 incomplete artists"}{" "}
            against live sources without mutating Supabase.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {!outcomes && !loading && (
            <div className="rounded-xl border border-[#263451] bg-[#111A32]/70 p-6 text-center space-y-3">
              <Sparkles className="mx-auto size-7 text-cyan-300" />
              <p className="text-xs text-[#B8C4D9]">
                Click &ldquo;Run Dry-Run Preview&rdquo; to inspect exact candidates, sources, and
                confidence scores before starting a persisted scan.
              </p>
              <Button
                onClick={() => void runDryRun()}
                className="bg-[#6366F1] hover:bg-indigo-500 text-white text-xs"
              >
                Run Dry-Run Preview
              </Button>
            </div>
          )}

          {loading && (
            <div className="py-10 text-center space-y-2">
              <Loader2 className="mx-auto size-6 animate-spin text-cyan-300" />
              <p className="text-xs text-[#B8C4D9]">
                Querying MusicBrainz, Wikidata, Wikipedia &amp; official sources...
              </p>
            </div>
          )}

          {outcomes && !loading && (
            <ScrollArea className="max-h-80 pr-2">
              <div className="space-y-3">
                {outcomes.map((out) => (
                  <div
                    key={out.artistId}
                    className="rounded-xl border border-[#263451] bg-[#111A32]/80 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#F8FAFC]">
                        {out.artistName}
                      </span>
                      <StatusBadge status={out.status} />
                    </div>
                    {out.candidates.length === 0 ? (
                      <p className="text-xs text-[#8291AA]">
                        {out.error || "No new verified candidates found for missing fields."}
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {out.candidates.map((c) => (
                          <div
                            key={c.field_name}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#263451] bg-[#0D1224] px-2.5 py-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <Badge
                                variant="outline"
                                className="mr-2 border-indigo-500/35 text-indigo-200 text-[10px]"
                              >
                                {DETECTABLE_FIELD_LABELS[c.field_name]}
                              </Badge>
                              <span className="text-[#F8FAFC] break-all">{c.detected_value}</span>
                              <p className="text-[10px] text-[#8291AA] mt-0.5">
                                {c.source} • {c.match_reason}
                              </p>
                            </div>
                            <ConfidenceBadge confidence={c.confidence} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>

        <DialogFooter className="gap-2">
          {outcomes && (
            <Button
              variant="outline"
              onClick={() => void runDryRun()}
              disabled={loading}
              className="border-[#263451] bg-[#111A32] text-xs"
            >
              Re-Run Preview
            </Button>
          )}
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            onClick={() => {
              onOpenChange(false);
              onRunCommittedScan();
            }}
            className="bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs"
          >
            <Play className="size-3.5 mr-1.5" />
            Launch Full Missing Data Scan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
