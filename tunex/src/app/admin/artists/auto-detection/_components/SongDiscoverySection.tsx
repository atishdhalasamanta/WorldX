"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Music2,
  RefreshCw,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfidenceBadge } from "./status-badge";
import type { SongDiscoveryReport } from "./types";

export function SongDiscoverySection({
  onApplied,
  onNotify,
}: {
  onApplied: () => Promise<void>;
  onNotify: (opts: { title: string; description: string; variant?: "default" | "destructive" }) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [report, setReport] = useState<SongDiscoveryReport | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [includeProductionCredits, setIncludeProductionCredits] = useState(false);
  const [filterMode, setFilterMode] = useState<"actionable" | "all" | "new" | "variations">(
    "actionable",
  );

  const scanSongs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/artists/auto-detection/song-discovery", {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Song discovery scan failed");
      }
      setReport(json.report);
    } catch (err) {
      onNotify({
        title: "Song Discovery Failed",
        description: err instanceof Error ? err.message : "Failed to scan song credits",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void scanSongs();
    }, 0);
    return () => clearTimeout(timer);
  }, [scanSongs]);

  const candidates = (report?.candidates || []).filter((c) => {
    if (filterMode === "new") return c.matchType === "new_artist" && c.classification !== "non_artist_label";
    if (filterMode === "variations") return c.matchType === "spelling_variation";
    if (filterMode === "actionable") {
      return (
        c.classification !== "non_artist_label" &&
        (c.matchType === "new_artist" ||
          c.matchType === "spelling_variation" ||
          c.unlinkedCreditCount > 0 ||
          c.unlinkedSongLinkCount > 0)
      );
    }
    return true;
  });

  const applySelected = async () => {
    if (selectedKeys.size === 0) return;
    setApplying(true);
    try {
      const res = await fetch("/api/admin/artists/auto-detection/song-discovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateKeys: Array.from(selectedKeys),
          includeProductionCredits,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to apply discovery");
      }
      onNotify({
        title: "Song & Credit Discovery Applied",
        description: `Created ${json.createdCount ?? 0} pending artist(s), linked ${json.linkedCreditsCount ?? 0} credit(s) & ${json.linkedSongArtistsCount ?? 0} song link(s).`,
      });
      setSelectedKeys(new Set());
      await Promise.all([scanSongs(), onApplied()]);
    } catch (err) {
      onNotify({
        title: "Discovery Apply Failed",
        description: err instanceof Error ? err.message : "Could not link discovered artists",
        variant: "destructive",
      });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-[#263451] bg-[#111A32]/75 backdrop-blur-md">
        <CardHeader className="pb-3 pt-4 px-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                <Music2 className="size-4 text-cyan-300" />
                Song &amp; Credit Artist Discovery Engine
              </CardTitle>
              <p className="text-xs text-[#8291AA] mt-0.5">
                Scans songs and song_credits for primary vocalists, featured artists, producers,
                composers, lyricists, and spelling variations without treating generic labels as artists.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                size="sm"
                variant="outline"
                disabled={loading}
                onClick={() => void scanSongs()}
                className="h-8 border-cyan-500/35 bg-cyan-500/10 text-cyan-300 text-xs"
              >
                {loading ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <RefreshCw className="size-3.5 mr-1.5" />
                )}
                Re-Scan Songs &amp; Credits
              </Button>
              {selectedKeys.size > 0 && (
                <Button
                  size="sm"
                  disabled={applying}
                  onClick={() => void applySelected()}
                  className="h-8 bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs"
                >
                  {applying ? (
                    <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <UserPlus className="size-3.5 mr-1.5" />
                  )}
                  Stage / Link Selected ({selectedKeys.size})
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-4 space-y-3">
          {report && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "Songs Scanned", value: report.scannedSongsCount, tone: "text-[#F8FAFC]" },
                { label: "Credits Scanned", value: report.scannedCreditsCount, tone: "text-cyan-300" },
                { label: "Matched Existing", value: report.matchedExistingCount, tone: "text-emerald-300" },
                { label: "Unlinked Existing", value: report.unlinkedExistingCount, tone: "text-amber-300" },
                { label: "New Artist Candidates", value: report.newArtistCandidatesCount, tone: "text-indigo-300" },
                { label: "Spelling Variations", value: report.spellingVariationsCount, tone: "text-pink-300" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[#263451] bg-[#0D1224]/75 p-2.5"
                >
                  <p className={`font-mono text-lg font-bold ${stat.tone}`}>{stat.value}</p>
                  <p className="text-[10px] text-[#8291AA]">{stat.label}</p>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#263451] bg-[#0D1224]/60 px-3 py-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: "actionable", label: "Actionable" },
                  { id: "new", label: "New Candidates" },
                  { id: "variations", label: "Spelling Variations" },
                  { id: "all", label: `All (${report?.candidates.length ?? 0})` },
                ] as const
              ).map((f) => (
                <Button
                  key={f.id}
                  size="sm"
                  variant={filterMode === f.id ? "default" : "ghost"}
                  onClick={() => setFilterMode(f.id)}
                  className={
                    filterMode === f.id
                      ? "h-7 bg-[#6366F1] text-white text-xs"
                      : "h-7 text-[#B8C4D9] text-xs"
                  }
                >
                  {f.label}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="include-prod-credits"
                checked={includeProductionCredits}
                onCheckedChange={setIncludeProductionCredits}
              />
              <Label htmlFor="include-prod-credits" className="text-xs text-[#B8C4D9] cursor-pointer">
                Allow creating pending artist profiles for producer/composer/lyricist credits
              </Label>
            </div>
          </div>

          <div className="rounded-xl border border-[#263451] overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-[#263451] hover:bg-transparent">
                  <TableHead className="w-10" />
                  <TableHead className="text-cyan-300 text-xs">Contributor / Name</TableHead>
                  <TableHead className="text-cyan-300 text-xs">Roles &amp; Classification</TableHead>
                  <TableHead className="text-cyan-300 text-xs">Match / Spelling</TableHead>
                  <TableHead className="text-cyan-300 text-xs">Confidence &amp; Evidence</TableHead>
                  <TableHead className="text-cyan-300 text-xs">Sample Songs</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && !report ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-xs text-[#8291AA]">
                      Scanning songs and song_credits...
                    </TableCell>
                  </TableRow>
                ) : candidates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-xs text-emerald-300">
                      <CheckCircle2 className="inline size-4 mr-1.5" />
                      All song contributors are cleanly matched and linked.
                    </TableCell>
                  </TableRow>
                ) : (
                  candidates.slice(0, 60).map((cand) => {
                    const selectable = cand.classification !== "non_artist_label";
                    return (
                      <TableRow key={cand.key} className="border-[#263451]/70 align-top">
                        <TableCell>
                          <Checkbox
                            disabled={!selectable}
                            checked={selectedKeys.has(cand.key)}
                            onCheckedChange={(v) => {
                              setSelectedKeys((prev) => {
                                const next = new Set(prev);
                                if (v) next.add(cand.key);
                                else next.delete(cand.key);
                                return next;
                              });
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <p className="font-semibold text-xs text-[#F8FAFC]">{cand.rawName}</p>
                          <p className="font-mono text-[10px] text-[#8291AA]">{cand.normalizedName}</p>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            <Badge
                              variant="outline"
                              className={
                                cand.classification === "non_artist_label"
                                  ? "border-slate-500/40 text-slate-400 text-[10px]"
                                  : cand.classification === "production_credit"
                                    ? "border-amber-500/40 bg-amber-500/10 text-amber-300 text-[10px]"
                                    : "border-cyan-500/40 bg-cyan-500/10 text-cyan-300 text-[10px]"
                              }
                            >
                              {cand.classification.replace(/_/g, " ")}
                            </Badge>
                            {cand.roles.map((r) => (
                              <Badge
                                key={r}
                                variant="outline"
                                className="border-[#263451] text-[#B8C4D9] text-[10px]"
                              >
                                {r}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          {cand.matchedArtist ? (
                            <span className="text-emerald-300">
                              Matched: <strong>{cand.matchedArtist.name}</strong>
                            </span>
                          ) : cand.spellingVariations.length > 0 ? (
                            <div className="text-pink-300 space-y-0.5">
                              <span className="font-medium">Possible spelling variation:</span>
                              {cand.spellingVariations.map((sv) => (
                                <p key={sv.artistId} className="text-[11px]">
                                  {sv.artistName} ({Math.round(sv.similarity * 100)}%)
                                </p>
                              ))}
                            </div>
                          ) : cand.classification === "non_artist_label" ? (
                            <span className="text-[#8291AA]">Ignored generic label</span>
                          ) : (
                            <span className="text-indigo-300 inline-flex items-center gap-1">
                              <Sparkles className="size-3" /> New artist candidate
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs space-y-1">
                          <ConfidenceBadge confidence={cand.confidence} />
                          <p className="text-[11px] text-[#8291AA]">{cand.evidenceSummary}</p>
                        </TableCell>
                        <TableCell className="text-[11px] text-[#B8C4D9] max-w-[200px]">
                          {cand.sampleSongs.map((s) => s.title).join(", ")}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
