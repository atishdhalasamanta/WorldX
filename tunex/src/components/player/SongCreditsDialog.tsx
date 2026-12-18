"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlayerStore } from "@/lib/playerStore";
import {
  getSongCredits,
  type ContributorCredit,
  type SongCreditsResponse,
} from "@/app/actions/song-credits";
import { getCreditSourceLabel } from "@/lib/credits/types";
import {
  Disc,
  Mic2,
  Music,
  Layers,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
} from "lucide-react";

export function SongCreditsDialog() {
  const isOpen = usePlayerStore((state) => state.isSongCreditsOpen);
  const closeSongCredits = usePlayerStore((state) => state.closeSongCredits);
  const selectedSong = usePlayerStore((state) => state.selectedCreditsSong);
  const currentSong = usePlayerStore((state) => state.currentSong);

  const targetSong = selectedSong || currentSong;
  const [data, setData] = useState<SongCreditsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !targetSong?.id) return;

    let mounted = true;
    queueMicrotask(() => {
      if (mounted) setIsLoading(true);
    });

    getSongCredits(String(targetSong.id))
      .then((res) => {
        if (mounted) {
          setData(res);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [isOpen, targetSong?.id]);

  const getRoleIcon = (roleCategory: string, officialRole: string) => {
    const r = `${roleCategory} ${officialRole}`.toLowerCase();
    if (
      r.includes("singer") ||
      r.includes("vocal") ||
      r.includes("performer") ||
      r.includes("featured")
    ) {
      return <Mic2 className="size-4 text-cyan-400" />;
    }
    if (
      r.includes("producer") ||
      r.includes("arranger") ||
      r.includes("remixer")
    ) {
      return <Layers className="size-4 text-violet-400" />;
    }
    if (
      r.includes("writer") ||
      r.includes("composer") ||
      r.includes("lyric")
    ) {
      return <Music className="size-4 text-amber-400" />;
    }
    return <Sparkles className="size-4 text-indigo-400" />;
  };

  const renderCreditRow = (credit: ContributorCredit, idx: number) => {
    const isVerified = credit.verification_status === "verified";
    return (
      <div
        key={credit.id || `${credit.role_category}-${credit.name}-${idx}`}
        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-cyan-500/20 hover:bg-slate-800/40 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 shrink-0">
            {getRoleIcon(credit.role_category, credit.official_role)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {credit.artist_slug ? (
                <Link
                  href={`/artists/${credit.artist_slug}`}
                  onClick={closeSongCredits}
                  className="text-xs font-semibold text-white hover:text-cyan-300 truncate transition-colors"
                >
                  {credit.name}
                </Link>
              ) : (
                <p className="text-xs font-semibold text-white truncate">
                  {credit.name}
                </p>
              )}
              {isVerified ? (
                <ShieldCheck
                  className="size-3.5 text-emerald-400 shrink-0"
                  aria-label="Verified credit"
                />
              ) : (
                <ShieldAlert
                  className="size-3.5 text-amber-400 shrink-0"
                  aria-label="Unverified credit"
                />
              )}
            </div>
            <p className="text-[10px] text-slate-400 truncate">
              {getCreditSourceLabel(credit.source)}
              {credit.notes ? ` • ${credit.notes}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {credit.source_url && (
            <a
              href={credit.source_url}
              target="_blank"
              rel="noreferrer"
              className="text-cyan-400 hover:text-cyan-300 p-1"
              title="View credit source"
            >
              <ExternalLink className="size-3" />
            </a>
          )}
          <Badge
            variant="secondary"
            className="bg-slate-800/80 text-cyan-300 border-slate-700 text-[10px] font-medium"
          >
            {credit.official_role}
          </Badge>
        </div>
      </div>
    );
  };

  const hasConfirmed = (data?.confirmedCredits?.length ?? 0) > 0;
  const hasUnverified = (data?.unverifiedCredits?.length ?? 0) > 0;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeSongCredits()}>
      <DialogContent className="sm:max-w-md md:max-w-lg bg-[#0b0f19]/95 border-[#1e293b] text-slate-100 backdrop-blur-2xl p-6 shadow-2xl shadow-cyan-950/40">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="relative size-12 rounded-xl overflow-hidden border border-slate-700 bg-slate-800 shrink-0 shadow-md">
              {targetSong?.image || targetSong?.cover_url ? (
                <SafeImage
                  src={targetSong.image || targetSong.cover_url || ""}
                  alt={targetSong.title || "Song artwork"}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="size-full flex items-center justify-center text-slate-500">
                  <Disc className="size-6" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-base font-bold text-white truncate flex items-center gap-2">
                <span className="truncate">{targetSong?.title || "Song Credits"}</span>
                {hasConfirmed && !hasUnverified ? (
                  <Badge
                    variant="outline"
                    className="border-emerald-500/35 text-emerald-300 text-[10px] uppercase font-mono shrink-0"
                  >
                    Verified Credits
                  </Badge>
                ) : hasConfirmed ? (
                  <Badge
                    variant="outline"
                    className="border-cyan-500/35 text-cyan-300 text-[10px] uppercase font-mono shrink-0"
                  >
                    Partially Verified
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-amber-500/35 text-amber-300 text-[10px] uppercase font-mono shrink-0"
                  >
                    Pending Verification
                  </Badge>
                )}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400 truncate">
                {targetSong?.artist}
                {data?.album || targetSong?.album
                  ? ` • ${data?.album || targetSong?.album}`
                  : ""}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Separator className="bg-slate-800 my-2" />

        {isLoading ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-10 w-full bg-slate-800/60 rounded-lg" />
            <Skeleton className="h-10 w-full bg-slate-800/60 rounded-lg" />
            <Skeleton className="h-10 w-full bg-slate-800/60 rounded-lg" />
          </div>
        ) : !data || data.credits.length === 0 ? (
          <div className="py-6 text-center space-y-1.5">
            <p className="text-xs font-medium text-slate-300">
              No verified contributor credits recorded yet.
            </p>
            <p className="text-[11px] text-slate-500">
              TuneX only displays official contributor information once recorded.
            </p>
          </div>
        ) : (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
            {hasConfirmed && (
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5" />
                  Confirmed Contributors ({data.confirmedCredits.length})
                </span>
                <div className="grid gap-2">
                  {data.confirmedCredits.map(renderCreditRow)}
                </div>
              </div>
            )}

            {hasUnverified && (
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <ShieldAlert className="size-3.5" />
                  Recorded (Pending Verification) ({data.unverifiedCredits.length})
                </span>
                <div className="grid gap-2">
                  {data.unverifiedCredits.map(renderCreditRow)}
                </div>
              </div>
            )}

            {data.releaseDate && (
              <div className="p-3 rounded-xl bg-gradient-to-r from-cyan-950/20 to-violet-950/20 border border-cyan-500/10 space-y-1.5">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Release Date</span>
                  <span className="text-slate-200 font-medium">
                    {data.releaseDate}
                  </span>
                </div>
                {data.movieName && (
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Soundtrack / Film</span>
                    <span className="text-slate-200 font-medium">
                      {data.movieName}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
