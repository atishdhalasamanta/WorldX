"use client";

import { usePlayerStore, type RecommendationExplanation, type Song } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import {
  Sparkles,
  Radio,
  Loader2,
  Music2,
  Info,
  Disc,
  Mic2,
  Globe,
  Flame,
  UserCheck,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { motion } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface TuneXFlowButtonProps {
  song: Song | (Record<string, unknown> & { id: string | number; title?: string });
  userId?: string;
  variant?: "icon" | "button" | "text" | "pill";
  size?: "sm" | "md" | "lg";
  actionType?: "flow" | "radio";
  startPlayback?: boolean;
  className?: string;
  showTooltip?: boolean;
  onFlowStarted?: () => void;
}

export function TuneXFlowButton({
  song,
  userId,
  variant = "icon",
  size = "md",
  actionType = "radio",
  startPlayback = false,
  className,
  showTooltip = true,
  onFlowStarted,
}: TuneXFlowButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { startTuneXFlow } = usePlaybackAccess();
  const tuneXFlowEnabled = usePlayerStore((state) => state.tuneXFlowEnabled);
  const tuneXFlowSource = usePlayerStore((state) => state.tuneXFlowSource);

  const isCurrentlyFlowing =
    tuneXFlowEnabled && tuneXFlowSource?.id === String(song?.id);

  const handleStartFlow = async (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (isLoading || !song) return;

    setIsLoading(true);
    try {
      const playerSong = (song as Song).audio
        ? (song as Song)
        : mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
      const started = await startTuneXFlow(playerSong, { userId, startPlayback });
      if (started) {
        const label = actionType === "radio" ? "Song Radio" : "TuneX Flow";
        toast.success(`Started ${label}`, {
          description: `Discovered recommendations based on "${song.title}"`,
        });
        onFlowStarted?.();
      }
    } catch (error) {
      console.error("[TuneXFlowButton] Error starting flow:", error);
      toast.error("Unable to start discovery flow. Please retry.");
    } finally {
      setIsLoading(false);
    }
  };

  const Icon = actionType === "radio" ? Radio : Sparkles;
  const actionLabel = actionType === "radio" ? "Start Song Radio" : "Start TuneX Flow";
  const activeLabel = actionType === "radio" ? "Song Radio Active" : "TuneX Flow Active";

  if (variant === "icon") {
    const buttonElement = (
      <motion.button
        type="button"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        onClick={handleStartFlow}
        disabled={isLoading}
        className={cn(
          "grid place-items-center rounded-full transition-all border",
          isCurrentlyFlowing
            ? "border-cyan-400/60 bg-cyan-500/25 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.4)]"
            : "border-cyan-500/20 bg-black/40 text-cyan-200/80 hover:border-cyan-400/40 hover:bg-cyan-950/40 hover:text-cyan-100",
          size === "sm" ? "size-8" : size === "lg" ? "size-12" : "size-10",
          className
        )}
        aria-label={actionLabel}
      >
        {isLoading ? (
          <Loader2 className={cn("animate-spin", size === "sm" ? "size-3.5" : size === "lg" ? "size-5" : "size-4")} />
        ) : (
          <Icon className={cn(size === "sm" ? "size-3.5" : size === "lg" ? "size-5" : "size-4", isCurrentlyFlowing && "animate-pulse")} />
        )}
      </motion.button>
    );

    if (!showTooltip) return buttonElement;

    return (
      <Tooltip>
        <TooltipTrigger asChild>{buttonElement}</TooltipTrigger>
        <TooltipContent side="top" className="bg-[#0c0d19] border border-cyan-500/20 text-cyan-100 text-xs">
          <p>{isCurrentlyFlowing ? activeLabel : actionLabel}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  if (variant === "button") {
    return (
      <Button
        type="button"
        onClick={handleStartFlow}
        disabled={isLoading}
        variant={isCurrentlyFlowing ? "default" : "outline"}
        size={size === "sm" ? "sm" : size === "lg" ? "lg" : "default"}
        className={cn(
          "gap-2 font-medium transition-all",
          isCurrentlyFlowing
            ? "border-cyan-400 bg-cyan-500/20 text-cyan-100 shadow-[0_0_20px_rgba(6,182,212,0.3)]"
            : "border-cyan-500/30 bg-cyan-950/20 text-cyan-200 hover:bg-cyan-500/15 hover:border-cyan-400/50",
          className
        )}
      >
        {isLoading ? (
          <Loader2 className="size-4 animate-spin text-cyan-300" />
        ) : (
          <Icon className={cn("size-4", isCurrentlyFlowing ? "text-cyan-300 animate-pulse" : "text-cyan-400")} />
        )}
        <span>{isCurrentlyFlowing ? activeLabel : actionLabel}</span>
      </Button>
    );
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleStartFlow}
        disabled={isLoading}
        className={cn(
          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border",
          isCurrentlyFlowing
            ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-100 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
            : "border-white/10 bg-white/[0.04] text-tx-muted hover:border-cyan-500/30 hover:bg-cyan-950/30 hover:text-cyan-200",
          isLoading && "opacity-60 cursor-not-allowed",
          className
        )}
      >
        {isLoading ? (
          <Loader2 className="size-3 animate-spin text-cyan-300" />
        ) : (
          <Icon className="size-3 text-cyan-400" />
        )}
        <span>{isCurrentlyFlowing ? "Flow Active" : "Start Radio"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleStartFlow}
      disabled={isLoading}
      className={cn(
        "flex items-center gap-1.5 text-xs font-medium transition-colors",
        isCurrentlyFlowing ? "text-cyan-300" : "text-tx-muted hover:text-cyan-200",
        isLoading && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      {isLoading ? (
        <Loader2 className="size-3 animate-spin text-cyan-300" />
      ) : (
        <Icon className="size-3.5 text-cyan-400" />
      )}
      <span>{isCurrentlyFlowing ? activeLabel : actionLabel}</span>
    </button>
  );
}

/**
 * "Why this song?" metadata explanation badge and interactive popover
 */
interface WhyThisSongBadgeProps {
  explanation?: RecommendationExplanation;
  compact?: boolean;
  className?: string;
}

export function WhyThisSongBadge({
  explanation,
  compact = false,
  className,
}: WhyThisSongBadgeProps) {
  if (!explanation) return null;

  const getBadgeVisuals = () => {
    switch (explanation.matchType) {
      case "artist":
        return {
          icon: <Mic2 className="size-3 text-violet-400" />,
          label: explanation.matchedValue ? `By ${explanation.matchedValue}` : "Artist Match",
          border: "border-violet-500/30",
          bg: "bg-violet-950/30",
          text: "text-violet-200",
          glow: "rgba(139,92,246,0.2)",
        };
      case "album":
        return {
          icon: <Disc className="size-3 text-indigo-400" />,
          label: explanation.matchedValue ? `Album: ${explanation.matchedValue}` : "Album Match",
          border: "border-indigo-500/30",
          bg: "bg-indigo-950/30",
          text: "text-indigo-200",
          glow: "rgba(99,102,241,0.2)",
        };
      case "genre":
        return {
          icon: <Music2 className="size-3 text-cyan-400" />,
          label: explanation.matchedValue ? `${explanation.matchedValue} Style` : "Genre Match",
          border: "border-cyan-500/30",
          bg: "bg-cyan-950/30",
          text: "text-cyan-200",
          glow: "rgba(6,182,212,0.2)",
        };
      case "language":
        return {
          icon: <Globe className="size-3 text-emerald-400" />,
          label: explanation.matchedValue ? `${explanation.matchedValue} Language` : "Language Match",
          border: "border-emerald-500/30",
          bg: "bg-emerald-950/30",
          text: "text-emerald-200",
          glow: "rgba(16,185,129,0.2)",
        };
      case "similar":
        return {
          icon: <UserCheck className="size-3 text-amber-400" />,
          label: "Your Listening Taste",
          border: "border-amber-500/30",
          bg: "bg-amber-950/30",
          text: "text-amber-200",
          glow: "rgba(245,158,11,0.2)",
        };
      case "trending":
      default:
        return {
          icon: <Flame className="size-3 text-rose-400" />,
          label: "Trending in Flow",
          border: "border-rose-500/30",
          bg: "bg-rose-950/30",
          text: "text-rose-200",
          glow: "rgba(244,63,94,0.2)",
        };
    }
  };

  const visuals = getBadgeVisuals();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "group inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium tracking-wide transition-all border backdrop-blur-md",
            visuals.border,
            visuals.bg,
            visuals.text,
            "hover:scale-105 hover:border-cyan-400/50",
            className
          )}
          title="Why this song was recommended"
        >
          {visuals.icon}
          {!compact && <span className="truncate max-w-[120px]">{visuals.label}</span>}
          <Info className="size-2.5 opacity-60 group-hover:opacity-100 ml-0.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="center"
        onClick={(e) => e.stopPropagation()}
        className="w-72 rounded-2xl border border-cyan-500/20 bg-[#070814]/95 p-3.5 text-tx-primary shadow-[0_12px_40px_rgba(0,0,0,0.8),0_0_25px_rgba(6,182,212,0.15)] backdrop-blur-2xl"
      >
        <div className="flex items-start gap-2.5">
          <div className="grid size-7 shrink-0 place-items-center rounded-lg bg-cyan-500/15 border border-cyan-500/30">
            <Sparkles className="size-3.5 text-cyan-400" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400/80">
                Why this song?
              </span>
              <span className="text-[9px] font-semibold text-tx-muted uppercase">
                TuneX Flow
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-tx-primary leading-snug">
              {explanation.reason}
            </p>
            {explanation.matchedValue && (
              <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-white/[0.04] px-2 py-1 text-[10px] text-cyan-200/70 border border-white/5">
                <span className="text-tx-muted">Matched:</span>
                <span className="font-semibold text-cyan-300 truncate">{explanation.matchedValue}</span>
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Control Bar displayed in Queue Panel / Fullscreen player for TuneX Flow
 */
export function TuneXFlowControlBanner({ className }: { className?: string }) {
  const tuneXFlowEnabled = usePlayerStore((s) => s.tuneXFlowEnabled);
  const tuneXFlowRecommendations = usePlayerStore((s) => s.tuneXFlowRecommendations);
  const tuneXFlowLoading = usePlayerStore((s) => s.tuneXFlowLoading);
  const clearTuneXFlowRecommendations = usePlayerStore((s) => s.clearTuneXFlowRecommendations);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const startTuneXFlow = usePlayerStore((s) => s.startTuneXFlow);
  const personalizedEnabled = usePlayerStore((s) => s.personalizedRecommendationsEnabled);

  if (!tuneXFlowEnabled && tuneXFlowRecommendations.length === 0) {
    if (!currentSong) return null;
    return (
      <div className={cn("flex items-center justify-between rounded-xl border border-cyan-500/20 bg-cyan-950/20 px-3 py-2", className)}>
        <div className="flex items-center gap-2">
          <Radio className="size-4 text-cyan-400" />
          <div>
            <p className="text-xs font-semibold text-cyan-100">Smart Song Radio</p>
            <p className="text-[10px] text-cyan-300/60">Generate infinite discovery matching current sound</p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            if (currentSong) {
              startTuneXFlow(currentSong);
              toast.success("Starting TuneX Flow Radio", { description: `Finding music like "${currentSong.title}"` });
            }
          }}
          className="h-7 text-xs border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
        >
          <Sparkles className="size-3 mr-1" /> Start Radio
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-cyan-950/40 via-violet-950/30 to-[#070814] p-3 shadow-[0_0_20px_rgba(6,182,212,0.1)]", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="grid size-7 place-items-center rounded-lg bg-cyan-500/20 border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.3)]">
            {tuneXFlowLoading ? (
              <Loader2 className="size-3.5 animate-spin text-cyan-300" />
            ) : (
              <Sparkles className="size-3.5 text-cyan-300 animate-pulse" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-200">
                TuneX Flow Active
              </span>
              <span className="rounded-full bg-cyan-500/20 px-1.5 py-0.2 text-[9px] font-mono text-cyan-300 border border-cyan-400/30">
                {tuneXFlowRecommendations.length} queued
              </span>
            </div>
            <p className="text-[10px] text-cyan-200/60">
              {personalizedEnabled ? "Tuned to your listening profile" : "Tuned to track attributes"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {currentSong && (
            <button
              type="button"
              onClick={() => {
                startTuneXFlow(currentSong);
                toast.success("Refreshed discovery flow");
              }}
              disabled={tuneXFlowLoading}
              className="grid size-7 place-items-center rounded-full text-cyan-300/70 hover:bg-cyan-500/20 hover:text-cyan-200 transition"
              title="Refresh flow recommendations"
              aria-label="Refresh flow"
            >
              <RefreshCw className={cn("size-3.5", tuneXFlowLoading && "animate-spin")} />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              clearTuneXFlowRecommendations();
              toast.info("TuneX Flow paused and recommendations cleared from queue");
            }}
            className="grid size-7 place-items-center rounded-full text-tx-muted hover:bg-white/10 hover:text-tx-hover transition"
            title="Stop TuneX Flow"
            aria-label="Stop Flow"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Useful loading, empty, and error states when there are insufficient matching songs
 */
export function TuneXFlowLoadingState() {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
      <div className="relative">
        <div className="size-12 rounded-full border border-cyan-500/30 bg-cyan-950/40 grid place-items-center animate-pulse">
          <Sparkles className="size-6 text-cyan-400" />
        </div>
        <div className="absolute inset-0 rounded-full border border-cyan-400/40 animate-ping opacity-30" />
      </div>
      <p className="text-sm font-semibold text-cyan-100">Harmonizing recommendations...</p>
      <p className="text-xs text-cyan-300/60 max-w-xs">
        TuneX Flow is scanning artist relations, genres, and audio metadata to find your next favorite sound.
      </p>
    </div>
  );
}

export function TuneXFlowEmptyState({
  onRetry,
  onExplore,
}: {
  onRetry?: () => void;
  onExplore?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-cyan-500/15 bg-white/[0.02] p-6 text-center space-y-3">
      <div className="size-10 rounded-full bg-cyan-950/40 border border-cyan-500/20 grid place-items-center mx-auto text-cyan-400">
        <Radio className="size-5 opacity-70" />
      </div>
      <div>
        <h4 className="text-sm font-semibold text-cyan-100">No additional matching songs</h4>
        <p className="text-xs text-cyan-300/60 mt-1 max-w-sm mx-auto">
          We’ve reached the edge of this specific sound nebula. You can broaden your discovery or start a new radio station.
        </p>
      </div>
      <div className="flex items-center justify-center gap-2 pt-1">
        {onRetry && (
          <Button
            type="button"
            size="sm"
            onClick={onRetry}
            className="h-8 text-xs bg-cyan-500/20 border border-cyan-400/40 text-cyan-100 hover:bg-cyan-500/30"
          >
            <RefreshCw className="size-3 mr-1.5" /> Retry Flow
          </Button>
        )}
        {onExplore && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onExplore}
            className="h-8 text-xs text-tx-muted hover:text-tx-hover"
          >
            Explore All Songs
          </Button>
        )}
      </div>
    </div>
  );
}
