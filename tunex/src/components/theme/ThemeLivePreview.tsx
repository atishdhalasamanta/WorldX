"use client";

import { motion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import { Play, Heart, MoreVertical, Music2 } from "lucide-react";
import type { TuneXTheme } from "@/lib/theme/types";
import { getGradientCSS, getThemeVariables } from "@/lib/theme/theme-engine";

export interface ThemeLivePreviewProps {
  theme: TuneXTheme;
  mode: "song" | "playlist" | "artist" | "movie";
  title?: string;
  subtitle?: string;
  coverUrl?: string;
}

export default function ThemeLivePreview({ theme, mode, title = "Song Title", subtitle = "Artist Name", coverUrl }: ThemeLivePreviewProps) {
  const gradient = getGradientCSS(theme);
  const themeVars = getThemeVariables(theme);

  return (
    <div
      className="space-y-3"
      style={themeVars as React.CSSProperties}
    >
      {mode === "song" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="group relative overflow-hidden rounded-2xl border"
          style={{
            background: gradient,
            borderColor: theme.border,
            boxShadow: `0 0 20px ${theme.glow}`,
          }}
        >
          <div className="flex gap-3 p-3">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl" style={{ backgroundColor: theme.surface }}>
              {coverUrl ? (
                <SafeImage src={coverUrl} alt={title} fill className="object-cover" sizes="80px" />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Music2 className="size-8" style={{ color: theme.mutedText }} />
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                <div className="flex size-10 items-center justify-center rounded-full" style={{ backgroundColor: theme.button }}>
                  <Play className="size-5 fill-current" style={{ color: theme.buttonText }} />
                </div>
              </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center">
              <h3 className="truncate text-sm font-semibold" style={{ color: theme.text }}>{title}</h3>
              <p className="truncate text-xs" style={{ color: theme.mutedText }}>{subtitle}</p>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full" style={{ backgroundColor: theme.surface }}>
                <div className="h-full w-2/3 rounded-full" style={{ backgroundColor: theme.progress }} />
              </div>
            </div>
            <div className="flex flex-col items-end justify-between">
              <button className="rounded-lg p-1.5 transition hover:bg-white/10">
                <MoreVertical className="size-4" style={{ color: theme.mutedText }} />
              </button>
              <button className="rounded-lg p-1.5 transition hover:bg-white/10">
                <Heart className="size-4" style={{ color: theme.mutedText }} />
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {mode === "playlist" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="group relative overflow-hidden rounded-2xl border"
          style={{
            background: gradient,
            borderColor: theme.border,
            boxShadow: `0 0 20px ${theme.glow}`,
          }}
        >
          <div className="flex gap-3 p-3">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl" style={{ backgroundColor: theme.surface }}>
              {coverUrl ? (
                <SafeImage src={coverUrl} alt={title} fill className="object-cover" sizes="80px" />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Music2 className="size-8" style={{ color: theme.mutedText }} />
                </div>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center">
              <h3 className="truncate text-sm font-semibold" style={{ color: theme.text }}>{title}</h3>
              <p className="truncate text-xs" style={{ color: theme.mutedText }}>{subtitle}</p>
              <div className="mt-2">
                <span className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium" style={{ backgroundColor: theme.button, color: theme.buttonText }}>
                  <Play className="size-3" /> Play
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {mode === "artist" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl border"
          style={{
            background: gradient,
            borderColor: theme.border,
            boxShadow: `0 0 20px ${theme.glow}`,
          }}
        >
          <div className="flex flex-col items-center gap-3 p-4">
            <div className="relative size-24 overflow-hidden rounded-full border-2" style={{ borderColor: theme.border }}>
              {coverUrl ? (
                <SafeImage src={coverUrl} alt={title} fill className="object-cover" sizes="96px" />
              ) : (
                <div className="flex size-full items-center justify-center" style={{ backgroundColor: theme.surface }}>
                  <Music2 className="size-10" style={{ color: theme.mutedText }} />
                </div>
              )}
            </div>
            <div className="text-center">
              <h3 className="text-base font-semibold" style={{ color: theme.text }}>{title}</h3>
              <p className="text-xs" style={{ color: theme.mutedText }}>{subtitle}</p>
            </div>
            <button
              className="w-full rounded-xl py-2 text-xs font-semibold transition hover:opacity-90"
              style={{ backgroundColor: theme.button, color: theme.buttonText }}
            >
              Follow
            </button>
          </div>
        </motion.div>
      )}

      {mode === "movie" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="group relative overflow-hidden rounded-2xl border"
          style={{
            background: gradient,
            borderColor: theme.border,
            boxShadow: `0 0 20px ${theme.glow}`,
          }}
        >
          <div className="flex gap-3 p-3">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl" style={{ backgroundColor: theme.surface }}>
              {coverUrl ? (
                <SafeImage src={coverUrl} alt={title} fill className="object-cover" sizes="80px" />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Music2 className="size-8" style={{ color: theme.mutedText }} />
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                <div className="flex size-10 items-center justify-center rounded-full" style={{ backgroundColor: theme.button }}>
                  <Play className="size-5 fill-current" style={{ color: theme.buttonText }} />
                </div>
              </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center">
              <h3 className="truncate text-sm font-semibold" style={{ color: theme.text }}>{title}</h3>
              <p className="truncate text-xs" style={{ color: theme.mutedText }}>{subtitle}</p>
              <p className="mt-1 truncate text-[10px]" style={{ color: theme.mutedText }}>Movie Song</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
