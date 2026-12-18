"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  Copy,
  GitMerge,
  Loader2,
  Music2,
  ShieldAlert,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import SafeImage from "@/components/ui/SafeImage";
import { StatusBadge } from "./status-badge";
import type { DuplicateArtistSnapshot, DuplicatePairSummary } from "./types";

export function DuplicateMergeSection({
  pairs,
  onDismissDistinct,
  onMerged,
  onNotify,
}: {
  pairs: DuplicatePairSummary[];
  onDismissDistinct: (artistId: string) => Promise<void>;
  onMerged: () => Promise<void>;
  onNotify: (opts: { title: string; description: string; variant?: "default" | "destructive" }) => void;
}) {
  const [selectedPair, setSelectedPair] = useState<DuplicatePairSummary | null>(null);
  const [swapped, setSwapped] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [merging, setMerging] = useState(false);

  const primary: DuplicateArtistSnapshot | null = selectedPair
    ? swapped
      ? selectedPair.duplicate
      : selectedPair.primary
    : null;
  const duplicate: DuplicateArtistSnapshot | null = selectedPair
    ? swapped
      ? selectedPair.primary
      : selectedPair.duplicate
    : null;

  const openComparison = (pair: DuplicatePairSummary) => {
    setSelectedPair(pair);
    setSwapped(false);
    setConfirmChecked(false);
  };

  const executeMerge = async () => {
    if (!primary || !duplicate) return;
    setMerging(true);
    try {
      const res = await fetch("/api/admin/artists/auto-detection/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryId: primary.id,
          duplicateId: duplicate.id,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Merge failed");
      }
      const sum = json.summary || {};
      onNotify({
        title: "Artists Safely Merged",
        description: `Kept "${primary.name}", archived "${duplicate.name}". Preserved ${sum.movedSongArtists ?? 0} song links, ${sum.mergedSongArtists ?? 0} merged links, and ${sum.movedSongCredits ?? 0} credits.`,
      });
      setConfirmDialogOpen(false);
      setSelectedPair(null);
      await onMerged();
    } catch (err) {
      onNotify({
        title: "Merge Failed",
        description: err instanceof Error ? err.message : "Could not merge artists",
        variant: "destructive",
      });
    } finally {
      setMerging(false);
    }
  };

  const renderArtistCol = (a: DuplicateArtistSnapshot, roleLabel: "KEEP PRIMARY" | "ARCHIVE DUPLICATE") => (
    <div
      className={`rounded-xl border p-3.5 space-y-3 ${
        roleLabel === "KEEP PRIMARY"
          ? "border-emerald-500/40 bg-emerald-500/5"
          : "border-rose-500/35 bg-rose-500/5"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <Badge
          variant="outline"
          className={
            roleLabel === "KEEP PRIMARY"
              ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300 text-[10px]"
              : "border-rose-500/45 bg-rose-500/15 text-rose-300 text-[10px]"
          }
        >
          {roleLabel}
        </Badge>
        <StatusBadge status={a.verification_status} />
      </div>

      <div className="flex items-center gap-3">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-[#263451] bg-[#0D1224]">
          {a.photo_url ? (
            <SafeImage src={a.photo_url} alt={a.name} fill className="object-cover" sizes="56px" />
          ) : (
            <div className="grid size-full place-items-center text-xs font-bold text-[#8291AA]">
              {a.name.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-[#F8FAFC] truncate">{a.name}</p>
          <p className="text-[11px] text-[#8291AA] truncate">/{a.slug || "—"}</p>
          <p className="text-[11px] text-cyan-300 inline-flex items-center gap-1 mt-0.5">
            <Music2 className="size-3" /> {a.songs_count} linked song(s)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-lg border border-[#263451] bg-[#0D1224]/70 p-2">
          <span className="text-[#8291AA] block text-[10px]">Country</span>
          <span className="text-[#F8FAFC]">{a.country || "—"}</span>
        </div>
        <div className="rounded-lg border border-[#263451] bg-[#0D1224]/70 p-2">
          <span className="text-[#8291AA] block text-[10px]">Genres</span>
          <span className="text-[#F8FAFC] truncate block">
            {a.genres.length > 0 ? a.genres.join(", ") : "—"}
          </span>
        </div>
      </div>

      <div className="text-[11px] space-y-1">
        <span className="text-[#8291AA] text-[10px] uppercase tracking-wider">Bio</span>
        <p className="text-[#B8C4D9] line-clamp-3">{a.bio || "—"}</p>
      </div>

      <div className="text-[11px] space-y-1">
        <span className="text-[#8291AA] text-[10px] uppercase tracking-wider">Social URLs</span>
        <div className="space-y-0.5 text-[11px] text-cyan-300/90 break-all">
          <p>IG: {a.instagram_url || "—"}</p>
          <p>YT: {a.youtube_url || "—"}</p>
          <p>X: {a.twitter_url || "—"}</p>
          <p>FB: {a.facebook_url || "—"}</p>
          <p>Web: {a.website_url || "—"}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="relative h-14 overflow-hidden rounded-lg border border-[#263451] bg-[#0D1224]">
          {a.banner_url ? (
            <SafeImage src={a.banner_url} alt="Banner" fill className="object-cover" sizes="140px" />
          ) : (
            <span className="grid size-full place-items-center text-[10px] text-[#8291AA]">No Banner</span>
          )}
        </div>
        <div className="relative h-14 overflow-hidden rounded-lg border border-[#263451] bg-[#0D1224]">
          {a.cover_image_url ? (
            <SafeImage src={a.cover_image_url} alt="Cover" fill className="object-cover" sizes="140px" />
          ) : (
            <span className="grid size-full place-items-center text-[10px] text-[#8291AA]">No Cover</span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <Card className="border-[#263451] bg-[#111A32]/75 backdrop-blur-md">
        <CardHeader className="pb-3 pt-4 px-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                <Copy className="size-4 text-pink-400" />
                Duplicate Detection &amp; Merge Protection ({pairs.length})
              </CardTitle>
              <p className="text-xs text-[#8291AA] mt-0.5">
                Identifies exact case/diacritic duplicates and similar spellings. Artists are never
                auto-merged without explicit side-by-side confirmation.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          {pairs.length === 0 ? (
            <div className="rounded-xl border border-[#263451] bg-[#0D1224]/60 py-10 text-center">
              <p className="text-sm font-medium text-emerald-300">No Duplicate Candidates Found</p>
              <p className="text-xs text-[#8291AA] mt-1">
                All active artist records have distinct normalized names under the current threshold.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {pairs.map((pair) => (
                <div
                  key={pair.pairKey}
                  className="flex flex-col gap-3 rounded-xl border border-[#263451] bg-[#0D1224]/75 p-3.5 md:flex-row md:items-center md:justify-between"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant="outline"
                        className={
                          pair.matchKind === "exact_normalized"
                            ? "border-rose-500/45 bg-rose-500/15 text-rose-300 text-[10px]"
                            : "border-amber-500/45 bg-amber-500/15 text-amber-300 text-[10px]"
                        }
                      >
                        {pair.matchKind.replace("_", " ")} • {Math.round(pair.similarity * 100)}%
                      </Badge>
                      <span className="text-xs text-[#B8C4D9]">{pair.reason}</span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-sm">
                      <span className="font-semibold text-[#F8FAFC]">{pair.primary.name}</span>
                      <span className="text-[11px] text-[#8291AA]">
                        ({pair.primary.songs_count} songs)
                      </span>
                      <span className="text-cyan-400 font-mono text-xs">↔</span>
                      <span className="font-semibold text-pink-300">{pair.duplicate.name}</span>
                      <span className="text-[11px] text-[#8291AA]">
                        ({pair.duplicate.songs_count} songs)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openComparison(pair)}
                      className="h-8 border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs"
                    >
                      <GitMerge className="size-3.5 mr-1.5" />
                      Compare &amp; Merge
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void onDismissDistinct(pair.duplicate.id)}
                      className="h-8 text-xs text-[#B8C4D9] hover:text-white"
                    >
                      <Check className="size-3.5 mr-1" />
                      Distinct
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Side-by-Side Comparison Dialog */}
      <Dialog open={Boolean(selectedPair)} onOpenChange={(o) => !o && setSelectedPair(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-[#080B16] border-[#263451] text-[#F8FAFC]">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-400" />
              Side-by-Side Duplicate Comparison
            </DialogTitle>
            <DialogDescription className="text-[#8291AA]">
              Review profile details, social links, images, and song relationships before merging.
              All song credits, song links, albums, and followers will be transferred safely.
            </DialogDescription>
          </DialogHeader>

          {primary && duplicate && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-[#263451] bg-[#111A32] px-3 py-2">
                <span className="text-xs text-[#B8C4D9]">
                  Primary stays active; Duplicate is archived and added to aliases.
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSwapped((s) => !s)}
                  className="h-7 border-cyan-500/35 bg-cyan-500/10 text-cyan-300 text-xs"
                >
                  <ArrowLeftRight className="size-3.5 mr-1.5" />
                  Swap Primary
                </Button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {renderArtistCol(primary, "KEEP PRIMARY")}
                {renderArtistCol(duplicate, "ARCHIVE DUPLICATE")}
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200 cursor-pointer">
                <Checkbox
                  checked={confirmChecked}
                  onCheckedChange={(v) => setConfirmChecked(Boolean(v))}
                  className="mt-0.5"
                />
                <span>
                  I have verified these two records represent the same artist and want to merge{" "}
                  <strong>{duplicate.name}</strong> into <strong>{primary.name}</strong>.
                </span>
              </label>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setSelectedPair(null)}>
              Cancel
            </Button>
            <Button
              disabled={!confirmChecked || merging}
              onClick={() => setConfirmDialogOpen(true)}
              className="bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white"
            >
              <GitMerge className="size-4 mr-1.5" />
              Merge Artists Safely
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent className="bg-[#0D1224] border-[#263451] text-[#F8FAFC]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldAlert className="size-4 text-amber-400" />
              Confirm Artist Merge
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#B8C4D9]">
              This will move all song relationships, credits, albums, and followers from{" "}
              <strong>{duplicate?.name}</strong> to <strong>{primary?.name}</strong> and archive
              the duplicate profile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={merging}
              onClick={(e) => {
                e.preventDefault();
                void executeMerge();
              }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              {merging && <Loader2 className="size-3.5 mr-1.5 animate-spin" />}
              Confirm &amp; Execute Merge
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
