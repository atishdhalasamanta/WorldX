"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, CircleAlert, CircleCheck, ListMusic, Music2, Play, Star } from "lucide-react";
import { resolveTuneXTheme } from "@/lib/theme/resolver";
import { getGradientCSS } from "@/lib/theme/theme-engine";
import { PLAYLIST_TYPES, type PlaylistTypeValue } from "@/lib/playlists/studio";
import { cn } from "@/lib/utils";

const FALLBACK_THEME = { mode: "solid", primary: "#6366f1", secondary: "#a855f7", accent: "#06B6D4" };

export interface PreviewState {
  title: string;
  description: string;
  coverUrl: string | null;
  theme: Record<string, unknown> | null;
  isOfficial: boolean;
  isFeatured: boolean;
  songCount: number;
  playlistType: PlaylistTypeValue;
  language: string;
  genre: string;
  mood?: string;
  visibility: "public" | "private";
  ready: boolean;
}

export type Quality = { label: string; tone: "good" | "warn" | "neutral" };

export function evaluateQuality(state: {
  title: string;
  description: string;
  hasArtwork: boolean;
  songCount: number;
}) {
  const name = state.title.trim().length;
  const desc = state.description.trim().length;
  const nameQ: Quality =
    name === 0
      ? { label: "Missing", tone: "warn" }
      : name >= 12
        ? { label: "Excellent", tone: "good" }
        : { label: "Good", tone: "good" };
  const descQ: Quality = desc === 0 ? { label: "Missing", tone: "warn" } : { label: "Good", tone: "good" };
  const artQ: Quality = state.hasArtwork ? { label: "Ready", tone: "good" } : { label: "Missing", tone: "warn" };
  const n = state.songCount;
  const songsQ: Quality =
    n === 0
      ? { label: "0 songs", tone: "warn" }
      : n < 10
        ? { label: `${n} songs`, tone: "neutral" }
        : n < 25
          ? { label: "10+ songs", tone: "good" }
          : n < 50
            ? { label: "25+ songs", tone: "good" }
            : { label: "50+ songs", tone: "good" };
  const attention = [nameQ, descQ, artQ, songsQ].filter((q) => q.tone === "warn").length;
  return { nameQ, descQ, artQ, songsQ, attention };
}

function toneClass(tone: Quality["tone"]) {
  return tone === "good" ? "text-emerald-300" : tone === "warn" ? "text-amber-300" : "text-violet-200/80";
}

export function PlaylistLivePreview({ state }: { state: PreviewState }) {
  const resolved = useMemo(() => resolveTuneXTheme(state.theme ?? FALLBACK_THEME), [state.theme]);
  const gradient = useMemo(() => getGradientCSS(resolved), [resolved]);
  const typeLabel = PLAYLIST_TYPES.find((t) => t.value === state.playlistType)?.label ?? "Official";

  return (
    <div className="space-y-3">
      <motion.div
        layout
        className="group relative rounded-2xl border border-violet-500/15 bg-[#0e0420] p-3"
        style={{ boxShadow: `0 0 28px ${resolved.glow}` }}
      >
        <div
          className="relative mb-3 aspect-square overflow-hidden rounded-xl border border-violet-500/15"
          style={{ background: gradient }}
        >
          <AnimatePresence mode="wait" initial={false}>
            {state.coverUrl ? (
              <motion.img
                key={state.coverUrl}
                src={state.coverUrl}
                alt={state.title ? `${state.title} artwork` : "Playlist artwork preview"}
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 size-full object-cover"
              />
            ) : (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <ListMusic className="size-12 text-tx-muted" />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <div className="absolute left-2 top-2 flex flex-wrap gap-1">
            <span className="rounded-md bg-black/50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-tx-primary backdrop-blur">
              PLAYLIST
            </span>
            {state.language && (
              <span className="rounded-md bg-violet-950/80 border border-violet-400/30 px-1.5 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur">
                🌐 {state.language}
              </span>
            )}
            {state.mood && (
              <span className="rounded-md bg-violet-950/80 border border-cyan-400/30 px-1.5 py-0.5 text-[10px] font-medium text-cyan-200 backdrop-blur">
                ✨ {state.mood}
              </span>
            )}
          </div>
          <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
            <AnimatePresence>
              {state.isOfficial && (
                <motion.span
                  key="official"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="inline-flex items-center gap-1 rounded-md bg-cyan-400/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#06121a]"
                >
                  <BadgeCheck className="size-3" /> OFFICIAL
                </motion.span>
              )}
              {state.isFeatured && (
                <motion.span
                  key="featured"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="inline-flex items-center gap-1 rounded-md bg-amber-300/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#1c1200]"
                >
                  <Star className="size-3" /> FEATURED
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <div
            className="absolute bottom-2 right-2 flex size-10 items-center justify-center rounded-full opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 motion-reduce:transition-none"
            style={{ backgroundColor: resolved.button }}
            aria-hidden
          >
            <Play className="size-4 fill-current" style={{ color: resolved.buttonText }} />
          </div>
        </div>

        <div className="px-0.5">
          <p className="text-[10px] font-medium uppercase tracking-wider text-cyan-300/80">{typeLabel} Playlist</p>
          <h3 className="mt-0.5 truncate text-sm font-semibold text-tx-heading">
            {state.title.trim() || "Untitled playlist"}
          </h3>
          <p className="mt-0.5 line-clamp-2 min-h-[2rem] text-xs text-violet-300/60">
            {state.description.trim() || "Add a description to tell listeners what this is about."}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-violet-300/60">
            <span className="inline-flex items-center gap-1">
              <Music2 className="size-3" />
              {state.songCount} {state.songCount === 1 ? "Song" : "Songs"}
            </span>
            <span className="capitalize">{state.visibility}</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function PlaylistPublishSummary({ state }: { state: PreviewState }) {
  const rows: [string, string][] = [
    ["Playlist", state.title.trim() || "—"],
    ["Songs", String(state.songCount)],
    ["Language", state.language || "—"],
    ["Genre", state.genre || "—"],
    ...(state.mood ? [["Mood", state.mood] as [string, string]] : []),
    ["Visibility", state.visibility === "public" ? "Public" : "Private"],
  ];
  return (
    <dl className="divide-y divide-violet-500/10 rounded-xl border border-violet-500/15 bg-violet-950/20 text-xs">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between gap-3 px-3 py-2">
          <dt className="text-violet-300/60">{k}</dt>
          <dd className="truncate text-right font-medium text-tx-primary">{v}</dd>
        </div>
      ))}
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <dt className="text-violet-300/60">Status</dt>
        <dd
          className={cn(
            "inline-flex items-center gap-1 font-medium",
            state.ready ? "text-emerald-300" : "text-amber-300"
          )}
        >
          {state.ready ? <CircleCheck className="size-3.5" /> : <CircleAlert className="size-3.5" />}
          {state.ready ? "Ready" : "Needs attention"}
        </dd>
      </div>
    </dl>
  );
}

export function PlaylistQualityList({
  quality,
}: {
  quality: ReturnType<typeof evaluateQuality>;
}) {
  const items: [string, Quality][] = [
    ["Name", quality.nameQ],
    ["Description", quality.descQ],
    ["Artwork", quality.artQ],
    ["Songs", quality.songsQ],
  ];
  return (
    <ul className="grid grid-cols-2 gap-2 text-xs">
      {items.map(([k, q]) => (
        <li key={k} className="rounded-lg border border-violet-500/10 bg-violet-950/20 px-2.5 py-1.5">
          <span className="block text-[10px] uppercase tracking-wider text-violet-300/50">{k}</span>
          <span className={cn("font-medium", toneClass(q.tone))}>{q.label}</span>
        </li>
      ))}
    </ul>
  );
}
