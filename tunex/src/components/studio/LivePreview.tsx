"use client";

import React from "react";
import Image from "next/image";
import { Play, Heart, MoreVertical, Music2, Shuffle, SkipBack, SkipForward, Repeat } from "lucide-react";
import { isAllowedImageSrc } from "@/lib/image-hosts";
import type { AppearanceDraft } from "./types";

const PREVIEW_MODES = ["Full Experience", "Desktop", "Mobile", "Card", "Detail", "Player", "Homepage", "SongCards"] as const;
type PreviewMode = typeof PREVIEW_MODES[number];

interface LivePreviewProps {
  mode: PreviewMode;
  draft: AppearanceDraft;
  title?: string;
  subtitle?: string;
  album?: string;
  genre?: string;
  mood?: string;
  language?: string;
  coverUrl?: string;
  isExplicit?: boolean;
  visibility?: "public" | "private" | "unlisted";
  duration?: number | null;
  _isLoading?: boolean;
  _trackCount?: number;
  _bio?: string;
  _movieName?: string;
  _year?: string;
}

function formatDuration(seconds: number | null | undefined): string {
  const numeric = Number(seconds);
  if (!Number.isFinite(numeric) || numeric < 0) return "0:00";
  const totalSeconds = Math.round(numeric);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hours > 0) return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function LivePreview({
  mode,
  draft,
  title = "Song Title",
  subtitle = "Artist Name",
  album = "",
  genre = "",
  mood = "",
  language = "",
  coverUrl,
  isExplicit = false,
  visibility = "public",
  duration,
  _isLoading = false,
  _trackCount,
  _bio,
  _movieName,
  _year,
}: LivePreviewProps) {
  const tokens = draft.tokens;
  const gradient = draft.gradient;
  const backgroundStyle: React.CSSProperties = gradient
    ? { background: `linear-gradient(${gradient.angle || 135}deg, ${gradient.stops.map((s) => `${s.color} ${s.position}%`).join(", ")})` }
    : { background: "var(--tunex-background)" };

  const cardStyle: React.CSSProperties = {
    "--tunex-primary": tokens.primary,
    "--tunex-secondary": tokens.secondary,
    "--tunex-accent": tokens.accent,
    "--tunex-background": tokens.background,
    "--tunex-surface": tokens.surface,
    "--tunex-surface-elevated": tokens.surfaceElevated,
    "--tunex-card": tokens.card,
    "--tunex-text": tokens.text,
    "--tunex-text-secondary": tokens.textSecondary,
    "--tunex-muted-text": tokens.muted,
    "--tunex-border": tokens.border,
    "--tunex-button": tokens.button,
    "--tunex-button-text": tokens.buttonText,
    "--tunex-hover": tokens.hover,
    "--tunex-active": tokens.active,
    "--tunex-selected": tokens.selected,
    "--tunex-focus": tokens.focus,
    "--tunex-glow": tokens.glow,
    "--tunex-progress": tokens.progress,
    "--tunex-visualizer": tokens.visualizer,
    "--tunex-divider": tokens.divider,
    "--tunex-icon": tokens.icon,
    "--tunex-overlay": tokens.overlay || "rgba(0,0,0,0.6)",
    "--tunex-success": tokens.success || "#10b981",
    "--tunex-warning": tokens.warning || "#f59e0b",
    "--tunex-error": tokens.error || "#ef4444",
    "--tunex-info": tokens.info || "#3b82f6",
    "--tunex-inverse-text": tokens.inverseText || tokens.background,
  } as React.CSSProperties;

  if (mode === "Player") {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-3xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-background)]/90 p-6" style={{ ...cardStyle, ...backgroundStyle }}>
          <div className="flex flex-col items-center gap-4">
            <div className="relative size-48 overflow-hidden rounded-2xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-surface-elevated)]">
              {coverUrl && isAllowedImageSrc(coverUrl) ? (
                <Image src={coverUrl} alt={title} fill className="object-cover" sizes="192px" />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Music2 className="size-16" style={{ color: "var(--tunex-muted-text)" }} />
                </div>
              )}
            </div>
            <div className="w-full text-center">
              <h3 className="truncate text-lg font-semibold" style={{ color: "var(--tunex-text)" }}>{title}</h3>
              <p className="truncate text-sm" style={{ color: "var(--tunex-muted-text)" }}>{subtitle}</p>
              {(genre || mood || language) && (
                <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
                  {language && <span className="rounded-full px-2 py-0.5 text-[10px] border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text-secondary)" }}>🌐 {language}</span>}
                  {genre && <span className="rounded-full px-2 py-0.5 text-[10px]" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}>{genre}</span>}
                  {mood && <span className="rounded-full px-2 py-0.5 text-[10px] border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text)" }}>✨ {mood}</span>}
                </div>
              )}
            </div>
            <div className="w-full">
              <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--tunex-surface)" }}>
                <div className="h-full w-2/3 rounded-full" style={{ backgroundColor: "var(--tunex-progress)" }} />
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px]" style={{ color: "var(--tunex-muted-text)" }}>
                <span>1:24</span>
                <span>{duration ? formatDuration(duration) : "3:45"}</span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-6">
              <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]" style={{ color: "var(--tunex-text)" }}>
                <Shuffle className="size-5" />
              </button>
              <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]" style={{ color: "var(--tunex-text)" }}>
                <SkipBack className="size-5" />
              </button>
              <button className="rounded-full p-3 transition hover:bg-[var(--tunex-hover)]" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}>
                <Play className="size-6 fill-current" />
              </button>
              <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]" style={{ color: "var(--tunex-text)" }}>
                <SkipForward className="size-5" />
              </button>
              <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]" style={{ color: "var(--tunex-text)" }}>
                <Repeat className="size-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "Homepage") {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="w-full max-w-xs rounded-2xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-background)]/90 p-3" style={{ ...cardStyle, ...backgroundStyle }}>
          <div className="relative aspect-square overflow-hidden rounded-xl bg-[var(--tunex-surface-elevated)]">
            {coverUrl && isAllowedImageSrc(coverUrl) ? (
              <Image src={coverUrl} alt={title} fill className="object-cover" sizes="300px" />
            ) : (
              <div className="flex size-full items-center justify-center">
                <Music2 className="size-16" style={{ color: "var(--tunex-muted-text)" }} />
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/60 to-transparent p-3 opacity-0 hover:opacity-100 transition-opacity">
              <button className="rounded-full bg-[var(--tunex-button)] p-2 text-[var(--tunex-button-text)] hover:scale-105 transition">
                <Play className="size-4 fill-current" />
              </button>
              <div className="flex gap-2">
                <button className="rounded-full bg-white/10 p-1.5 text-tx-primary hover:bg-white/20 transition">
                  <Heart className="size-3.5" />
                </button>
                <button className="rounded-full bg-white/10 p-1.5 text-tx-primary hover:bg-white/20 transition">
                  <MoreVertical className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="truncate text-sm font-semibold" style={{ color: "var(--tunex-text)" }}>{title}</h3>
            <p className="truncate text-xs" style={{ color: "var(--tunex-muted-text)" }}>{subtitle}</p>
            {(genre || mood || language) && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                {language && <span className="rounded px-1.5 py-0.5 text-[9px] border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text-secondary)" }}>🌐 {language}</span>}
                {genre && <span className="rounded px-1.5 py-0.5 text-[9px]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text-secondary)" }}>{genre}</span>}
                {mood && <span className="rounded px-1.5 py-0.5 text-[9px] border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface-elevated)", color: "var(--tunex-accent, var(--tunex-text))" }}>✨ {mood}</span>}
              </div>
            )}
            <div className="flex items-center gap-2 pt-1">
              <button className="rounded-full bg-[var(--tunex-button)] p-1.5 text-[var(--tunex-button-text)] hover:scale-105 transition">
                <Play className="size-3 fill-current" />
              </button>
              <div className="flex-1 h-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--tunex-surface)" }}>
                <div className="h-full w-1/2 rounded-full" style={{ backgroundColor: "var(--tunex-progress)" }} />
              </div>
              <span className="text-[10px]" style={{ color: "var(--tunex-muted-text)" }}>{formatDuration(duration) || "3:45"}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "SongCards") {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-background)]/90 p-2" style={{ ...cardStyle, ...backgroundStyle }}>
              <div className="relative aspect-square overflow-hidden rounded-lg bg-[var(--tunex-surface-elevated)]">
{coverUrl && isAllowedImageSrc(coverUrl) ? (
                   <Image src={coverUrl} alt={title} fill className="object-cover" sizes="120px" />
                 ) : (
                   <div className="flex size-full items-center justify-center">
                     <Music2 className="size-8" style={{ color: "var(--tunex-muted-text)" }} />
                   </div>
                 )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/20 transition-colors">
                  <button className="rounded-full bg-[var(--tunex-button)] p-2 text-[var(--tunex-button-text)] opacity-0 hover:opacity-100 transition-opacity shadow-lg">
                    <Play className="size-3 fill-current" />
                  </button>
                </div>
              </div>
              <div className="mt-2 space-y-0.5">
                <p className="truncate text-xs font-semibold" style={{ color: "var(--tunex-text)" }}>{title}</p>
                <div className="flex items-center justify-between text-[10px]" style={{ color: "var(--tunex-muted-text)" }}>
                  <span className="truncate">{subtitle}</span>
                  {(mood || language) && (
                    <span className="shrink-0 text-[9px] font-medium opacity-80">
                      {language ? `· ${language}` : ""} {mood ? `· ${mood}` : ""}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === "Card") {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="w-full max-w-xs rounded-2xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-background)]/90 p-4" style={{ ...cardStyle, ...backgroundStyle }}>
          <div className="flex gap-3">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl" style={{ backgroundColor: "var(--tunex-surface-elevated)" }}>
{coverUrl && isAllowedImageSrc(coverUrl) ? (
                 <Image src={coverUrl} alt={title} fill className="object-cover" sizes="80px" />
               ) : (
                 <div className="flex size-full items-center justify-center">
                   <Music2 className="size-8" style={{ color: "var(--tunex-muted-text)" }} />
                 </div>
               )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center">
              <h3 className="truncate text-sm font-semibold" style={{ color: "var(--tunex-text)" }}>{title}</h3>
              <p className="truncate text-xs" style={{ color: "var(--tunex-muted-text)" }}>{subtitle}</p>
              {album && <p className="truncate text-[10px]" style={{ color: "var(--tunex-muted-text)" }}>{album}</p>}
              {(genre || mood || language) && (
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  {language && <span className="rounded px-1.5 py-0.5 text-[9px] border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text-secondary)" }}>🌐 {language}</span>}
                  {genre && <span className="rounded px-1.5 py-0.5 text-[9px]" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}>{genre}</span>}
                  {mood && <span className="rounded px-1.5 py-0.5 text-[9px] border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text)" }}>✨ {mood}</span>}
                </div>
              )}
            </div>
            <div className="flex flex-col items-end justify-between">
              <button className="rounded-lg p-1.5 transition hover:bg-[var(--tunex-hover)]">
                <MoreVertical className="size-4" style={{ color: "var(--tunex-muted-text)" }} />
              </button>
              <button className="rounded-lg p-1.5 transition hover:bg-[var(--tunex-hover)]">
                <Heart className="size-4" style={{ color: "var(--tunex-muted-text)" }} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "Mobile") {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="w-full max-w-[320px] rounded-[32px] border-8 border-[var(--tunex-border)] shadow-2xl" style={{ ...cardStyle, ...backgroundStyle }}>
          <div className="flex flex-col items-center gap-4 p-6">
            <div className="relative size-64 overflow-hidden rounded-3xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-surface-elevated)]">
{coverUrl && isAllowedImageSrc(coverUrl) ? (
                 <Image src={coverUrl} alt={title} fill className="object-cover" sizes="256px" />
               ) : (
                 <div className="flex size-full items-center justify-center">
                   <Music2 className="size-24" style={{ color: "var(--tunex-muted-text)" }} />
                 </div>
               )}
            </div>
            <div className="w-full text-center">
              <h3 className="truncate text-xl font-bold" style={{ color: "var(--tunex-text)" }}>{title}</h3>
              <p className="truncate text-sm" style={{ color: "var(--tunex-muted-text)" }}>{subtitle}</p>
              {(genre || mood || language) && (
                <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
                  {language && <span className="inline-block rounded-full px-2 py-0.5 text-[10px] border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text-secondary)" }}>🌐 {language}</span>}
                  {genre && <span className="inline-block rounded-full px-2 py-0.5 text-[10px]" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}>{genre}</span>}
                  {mood && <span className="inline-block rounded-full px-2 py-0.5 text-[10px] border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text)" }}>✨ {mood}</span>}
                </div>
              )}
            </div>
            <div className="flex items-center justify-center gap-6">
              <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]" style={{ color: "var(--tunex-text)" }}>
                <Heart className="size-6" />
              </button>
              <button className="rounded-full p-4 transition hover:bg-[var(--tunex-hover)]" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}>
                <Play className="size-8 fill-current" />
              </button>
              <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]" style={{ color: "var(--tunex-text)" }}>
                <MoreVertical className="size-6" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "Desktop") {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="w-full max-w-2xl rounded-2xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-background)]/90 p-6" style={{ ...cardStyle, ...backgroundStyle }}>
          <div className="flex gap-6">
            <div className="relative size-48 shrink-0 overflow-hidden rounded-xl" style={{ backgroundColor: "var(--tunex-surface-elevated)" }}>
              {coverUrl && isAllowedImageSrc(coverUrl) ? (
                <Image src={coverUrl} alt={title} fill className="object-cover" sizes="192px" />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Music2 className="size-20" style={{ color: "var(--tunex-muted-text)" }} />
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-center">
              <h3 className="truncate text-2xl font-bold" style={{ color: "var(--tunex-text)" }}>{title}</h3>
              <p className="truncate text-base" style={{ color: "var(--tunex-muted-text)" }}>{subtitle}</p>
              {album && <p className="truncate text-sm" style={{ color: "var(--tunex-muted-text)" }}>{album}</p>}
              {(genre || mood || language) && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {language && <span className="inline-block w-fit rounded-full px-3 py-1 text-xs border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text-secondary)" }}>🌐 {language}</span>}
                  {genre && <span className="inline-block w-fit rounded-full px-3 py-1 text-xs" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}>{genre}</span>}
                  {mood && <span className="inline-block w-fit rounded-full px-3 py-1 text-xs border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text)" }}>✨ {mood}</span>}
                </div>
              )}
              <div className="mt-4 flex items-center gap-3">
                <button className="rounded-full px-6 py-2 text-sm font-semibold transition hover:bg-[var(--tunex-hover)]" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}>
                  Play
                </button>
                <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]">
                  <Heart className="size-5" style={{ color: "var(--tunex-muted-text)" }} />
                </button>
                <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]">
                  <MoreVertical className="size-5" style={{ color: "var(--tunex-muted-text)" }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "Detail") {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="w-full max-w-2xl rounded-2xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-background)]/90 p-6" style={{ ...cardStyle, ...backgroundStyle }}>
          <div className="flex flex-col items-center gap-4">
           <div className="relative size-64 overflow-hidden rounded-2xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-surface-elevated)]">
             {coverUrl && isAllowedImageSrc(coverUrl) ? (
               <Image src={coverUrl} alt={title} fill className="object-cover" sizes="256px" />
             ) : (
               <div className="flex size-full items-center justify-center">
                 <Music2 className="size-24" style={{ color: "var(--tunex-muted-text)" }} />
               </div>
             )}
           </div>
            <div className="w-full text-center">
              <h3 className="truncate text-2xl font-bold" style={{ color: "var(--tunex-text)" }}>{title}</h3>
              <p className="truncate text-base" style={{ color: "var(--tunex-muted-text)" }}>{subtitle}</p>
              {album && <p className="truncate text-sm" style={{ color: "var(--tunex-muted-text)" }}>{album}</p>}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {language && <span className="rounded-full px-3 py-1 text-xs border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text-secondary)" }}>🌐 {language}</span>}
                {genre && <span className="rounded-full px-3 py-1 text-xs" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}>{genre}</span>}
                {mood && <span className="rounded-full px-3 py-1 text-xs border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text)" }}>✨ {mood}</span>}
                {isExplicit && <span className="rounded-full px-3 py-1 text-xs" style={{ backgroundColor: "var(--tunex-active)", color: "var(--tunex-text)" }}>Explicit</span>}
                <span className="rounded-full px-3 py-1 text-xs capitalize" style={{ backgroundColor: "var(--tunex-hover)", color: "var(--tunex-text)" }}>{visibility}</span>
              </div>
            </div>
            <div className="w-full">
              <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--tunex-surface)" }}>
                <div className="h-full w-2/3 rounded-full" style={{ backgroundColor: "var(--tunex-progress)" }} />
              </div>
            </div>
            <div className="flex items-center justify-center gap-6">
              <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]"><Shuffle className="size-5" style={{ color: "var(--tunex-text)" }} /></button>
              <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]"><SkipBack className="size-5" style={{ color: "var(--tunex-text)" }} /></button>
              <button className="rounded-full p-3 transition hover:bg-[var(--tunex-hover)]" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}><Play className="size-6 fill-current" /></button>
              <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]"><SkipForward className="size-5" style={{ color: "var(--tunex-text)" }} /></button>
              <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]"><Repeat className="size-5" style={{ color: "var(--tunex-text)" }} /></button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-background)]/90 p-6" style={{ ...cardStyle, ...backgroundStyle }}>
        <div className="flex flex-col items-center gap-4">
          <div className="relative size-64 overflow-hidden rounded-2xl border border-[var(--tunex-border)]/40 bg-[var(--tunex-surface-elevated)]">
{coverUrl && isAllowedImageSrc(coverUrl) ? (
                <Image src={coverUrl} alt={title} fill className="object-cover" sizes="192px" />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Music2 className="size-20" style={{ color: "var(--tunex-muted-text)" }} />
                </div>
              )}
          </div>
          <div className="w-full text-center">
            <h3 className="truncate text-2xl font-bold" style={{ color: "var(--tunex-text)" }}>{title}</h3>
            <p className="truncate text-base" style={{ color: "var(--tunex-muted-text)" }}>{subtitle}</p>
            {album && <p className="truncate text-sm" style={{ color: "var(--tunex-muted-text)" }}>{album}</p>}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {language && <span className="rounded-full px-3 py-1 text-xs border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text-secondary)" }}>🌐 {language}</span>}
              {genre && <span className="rounded-full px-3 py-1 text-xs" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}>{genre}</span>}
              {mood && <span className="rounded-full px-3 py-1 text-xs border border-[var(--tunex-border)]" style={{ backgroundColor: "var(--tunex-surface)", color: "var(--tunex-text)" }}>✨ {mood}</span>}
              {isExplicit && <span className="rounded-full px-3 py-1 text-xs" style={{ backgroundColor: "var(--tunex-active)", color: "var(--tunex-text)" }}>Explicit</span>}
              <span className="rounded-full px-3 py-1 text-xs capitalize" style={{ backgroundColor: "var(--tunex-hover)", color: "var(--tunex-text)" }}>{visibility}</span>
            </div>
          </div>
          <div className="w-full">
            <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--tunex-surface)" }}>
              <div className="h-full w-2/3 rounded-full" style={{ backgroundColor: "var(--tunex-progress)" }} />
            </div>
          </div>
          <div className="flex items-center justify-center gap-6">
            <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]"><Shuffle className="size-5" style={{ color: "var(--tunex-text)" }} /></button>
            <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]"><SkipBack className="size-5" style={{ color: "var(--tunex-text)" }} /></button>
            <button className="rounded-full p-3 transition hover:bg-[var(--tunex-hover)]" style={{ backgroundColor: "var(--tunex-button)", color: "var(--tunex-button-text)" }}><Play className="size-6 fill-current" /></button>
            <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]"><SkipForward className="size-5" style={{ color: "var(--tunex-text)" }} /></button>
            <button className="rounded-full p-2 transition hover:bg-[var(--tunex-hover)]"><Repeat className="size-5" style={{ color: "var(--tunex-text)" }} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

export { PREVIEW_MODES };
