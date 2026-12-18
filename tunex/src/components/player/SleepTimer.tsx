"use client";

import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Moon, X, Check, Sparkles, Play, StopCircle } from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { useSleepTimer } from "@/lib/hooks/useSleepTimer";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const DURATION_OPTIONS = [
  { label: "5m", minutes: 5, description: "5 minutes" },
  { label: "10m", minutes: 10, description: "10 minutes" },
  { label: "15m", minutes: 15, description: "15 minutes" },
  { label: "30m", minutes: 30, description: "30 minutes" },
  { label: "45m", minutes: 45, description: "45 minutes" },
  { label: "60m", minutes: 60, description: "60 minutes" },
];

export interface SleepTimerProps {
  portalContainer?: HTMLDivElement | null;
  variant?: "badge" | "icon";
  className?: string;
}

export function SleepTimer({ portalContainer, variant = "badge", className = "" }: SleepTimerProps) {
  // Initialize sleep timer hook for active ticker & timestamp calculations
  useSleepTimer();

  const [isOpen, setIsOpen] = useState(false);

  const {
    sleepTimerEnabled,
    sleepTimerMode,
    sleepTimerDuration,
    sleepTimerStartedAt,
    sleepTimerEndsAt,
    sleepTimerRemaining,
    startSleepTimer,
    cancelSleepTimer,
  } = usePlayerStore();

  /**
   * Format seconds remaining into MM:SS format
   */
  const formattedCountdown = useMemo(() => {
    if (sleepTimerMode === "end_of_track") {
      return "End of Song";
    }
    if (sleepTimerRemaining === null || sleepTimerRemaining <= 0) {
      return "00:00";
    }
    const mins = Math.floor(sleepTimerRemaining / 60);
    const secs = sleepTimerRemaining % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  }, [sleepTimerMode, sleepTimerRemaining]);

  /**
   * Calculate SVG progress ring percentage (0 to 100)
   */
  const progressPercentage = useMemo(() => {
    if (!sleepTimerEnabled || sleepTimerMode !== "minutes" || !sleepTimerStartedAt || !sleepTimerEndsAt) {
      return 100;
    }
    const totalMs = sleepTimerEndsAt - sleepTimerStartedAt;
    if (totalMs <= 0) return 0;
    const remainingMs = (sleepTimerRemaining ?? 0) * 1000;
    const percent = (remainingMs / totalMs) * 100;
    return Math.max(0, Math.min(100, percent));
  }, [sleepTimerEnabled, sleepTimerMode, sleepTimerStartedAt, sleepTimerEndsAt, sleepTimerRemaining]);

  /**
   * Handle selecting duration
   */
  const handleSelectMinutes = (minutes: number) => {
    startSleepTimer(minutes, "minutes");
    toast.success("🌙 Sleep Timer set", {
      description: `Music will pause automatically in ${minutes} minutes.`,
    });
    setIsOpen(false);
  };

  /**
   * Handle selecting End of Track
   */
  const handleSelectEndTrack = () => {
    startSleepTimer(-1, "end_of_track");
    toast.success("🌙 Sleep Timer set", {
      description: "Music will pause automatically at the end of the current song.",
    });
    setIsOpen(false);
  };

  /**
   * Handle cancelling timer
   */
  const handleCancelTimer = () => {
    cancelSleepTimer();
    toast.info("Sleep Timer cancelled", {
      description: "Normal playback resumed.",
    });
    setIsOpen(false);
  };

  /**
   * Keyboard shortcut (Escape to close)
   */
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  /**
   * Click outside to close
   */
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const container = document.getElementById("tunex-sleep-timer-container");
      if (container && !container.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  return (
    <div id="tunex-sleep-timer-container" className={cn("relative inline-block", className)}>
      {/* TRIGGER BADGE / BUTTON */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "group relative flex items-center transition-all duration-300 cursor-pointer select-none",
          variant === "icon" && !sleepTimerEnabled
            ? "grid size-8 place-items-center rounded-xl text-violet-300/70 hover:bg-cyan-500/15 hover:text-white"
            : variant === "icon" && sleepTimerEnabled
              ? "gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border border-cyan-500/40 bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-cyan-500/20 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.25)] hover:border-cyan-400"
              : sleepTimerEnabled
                ? "gap-2 rounded-full px-3 py-1.5 text-xs font-medium border border-cyan-500/40 bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-cyan-500/20 text-cyan-300 shadow-lg shadow-cyan-500/10 hover:border-cyan-400"
                : "gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-violet-300/70 hover:bg-violet-950/30 hover:text-tx-hover"
        )}
        aria-label={sleepTimerEnabled ? `Sleep Timer: ${formattedCountdown} remaining` : "Set Sleep Timer"}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <div className="relative">
          <Moon
            className={cn(
              "size-4 transition-transform duration-300",
              sleepTimerEnabled
                ? "animate-pulse text-cyan-400"
                : "group-hover:rotate-12 group-hover:text-cyan-300"
            )}
          />
          {sleepTimerEnabled && (
            <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-cyan-400 animate-ping" />
          )}
        </div>

        {sleepTimerEnabled ? (
          <span className="font-mono text-xs font-semibold tracking-wider text-cyan-300">
            {formattedCountdown}
          </span>
        ) : variant === "icon" ? null : (
          <span className="hidden sm:inline">Sleep Timer</span>
        )}
      </button>

      {/* FUTURISTIC POPUP MODAL */}
      <AnimatePresence>
        {isOpen && (
          <>
            {portalContainer ? (
              createPortal(
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: 10 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  role="dialog"
                  aria-modal="true"
                  className="absolute bottom-[calc(84px+0.75rem)] right-0 z-[10002] mb-3 w-[320px] sm:w-[340px] overflow-hidden rounded-2xl border border-violet-500/25 bg-[#111A32]/95 p-5 shadow-2xl backdrop-blur-2xl ring-1 ring-violet-500/20 pointer-events-auto"
                >
            {/* Ambient Background Gradient */}
            <div className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-gradient-to-br from-cyan-500/20 via-violet-500/20 to-transparent blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 size-44 rounded-full bg-gradient-to-tr from-cyan-600/20 via-violet-500/10 to-transparent blur-3xl" />

            {/* Header */}
            <div className="relative flex items-center justify-between pb-3 border-b border-violet-500/20">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-cyan-400 border border-cyan-500/30">
                  <Moon className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-tx-heading tracking-wide flex items-center gap-1.5">
                    Sleep Timer
                    <Sparkles className="size-3 text-cyan-400" />
                  </h3>
                  <p className="text-[11px] text-violet-300/70">
                    Auto-pause playback when timer ends
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="grid size-7 place-items-center rounded-full bg-violet-950/40 text-violet-300/70 transition hover:bg-[#0f021a]/15 hover:text-tx-hover"
                aria-label="Close sleep timer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* ACTIVE TIMER DISPLAY / CIRCULAR PROGRESS */}
            {sleepTimerEnabled ? (
              <div className="relative my-4 flex flex-col items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-center">
                <div className="relative grid size-24 place-items-center">
                  {/* SVG Progress Ring */}
                  <svg className="size-full -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      className="stroke-violet-900/30"
                      strokeWidth="6"
                      fill="none"
                    />
                    <motion.circle
                      cx="50"
                      cy="50"
                      r="42"
                      className="stroke-cyan-400"
                      strokeWidth="6"
                      strokeDasharray="263.89"
                      strokeDashoffset={
                        263.89 - (263.89 * progressPercentage) / 100
                      }
                      strokeLinecap="round"
                      fill="none"
                      transition={{ duration: 0.5, ease: "easeInOut" }}
                    />
                  </svg>

                  <div className="absolute flex flex-col items-center">
                    <span className="font-mono text-lg font-bold text-cyan-300">
                      {formattedCountdown}
                    </span>
                    <span className="text-[10px] text-violet-300/70 uppercase tracking-widest">
                      Remaining
                    </span>
                  </div>
                </div>

                <p className="mt-2 text-xs text-cyan-200/80">
                  {sleepTimerMode === "end_of_track"
                    ? "Will stop after current song finishes"
                    : `Active ${sleepTimerDuration}m sleep timer`}
                </p>
              </div>
            ) : (
              <div className="my-3 text-center text-xs text-violet-300/70">
                Choose a duration to automatically pause music & video
              </div>
            )}

            {/* DURATIONS GRID */}
            <div className="grid grid-cols-3 gap-2 my-3">
              {DURATION_OPTIONS.map((opt) => {
                const isActive =
                  sleepTimerEnabled &&
                  sleepTimerMode === "minutes" &&
                  sleepTimerDuration === opt.minutes;

                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => handleSelectMinutes(opt.minutes)}
                    className={`group relative flex flex-col items-center justify-center rounded-xl p-2.5 text-xs transition-all duration-300 border ${
                      isActive
                        ? "border-cyan-400 bg-cyan-500/20 text-cyan-300 font-semibold shadow-lg shadow-cyan-500/10"
                        : "border-violet-500/20 bg-[#0f021a]/[0.04] text-violet-200/90 hover:border-violet-500/30 hover:bg-[#0f021a]/[0.09] hover:text-tx-hover"
                    }`}
                  >
                    <span className="text-sm font-bold">{opt.label}</span>
                    <span className="text-[10px] text-violet-300/70 group-hover:text-violet-200/90">
                      {opt.description}
                    </span>
                    {isActive && (
                      <span className="absolute top-1 right-1 grid size-3.5 place-items-center rounded-full bg-cyan-400 text-black">
                        <Check className="size-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* END OF CURRENT SONG OPTION */}
            <button
              type="button"
              onClick={handleSelectEndTrack}
              className={`w-full flex items-center justify-between rounded-xl px-4 py-3 text-xs transition-all duration-300 border ${
                sleepTimerEnabled && sleepTimerMode === "end_of_track"
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-300 font-semibold shadow-lg shadow-cyan-500/10"
                  : "border-violet-500/20 bg-[#0f021a]/[0.04] text-violet-200/90 hover:border-violet-500/30 hover:bg-[#0f021a]/[0.09]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="grid size-6 place-items-center rounded-md bg-violet-500/20 text-violet-400">
                  <Play className="size-3.5 fill-current" />
                </div>
                <div className="text-left">
                  <div className="font-semibold text-tx-primary">End of current song</div>
                  <div className="text-[10px] text-violet-300/70">Pause after current song finishes</div>
                </div>
              </div>

              {sleepTimerEnabled && sleepTimerMode === "end_of_track" ? (
                <span className="grid size-4 place-items-center rounded-full bg-cyan-400 text-black">
                  <Check className="size-3 stroke-[3]" />
                </span>
              ) : (
                <div className="size-4 rounded-full border border-violet-500/30" />
              )}
            </button>

            {/* CANCEL TIMER BUTTON */}
            {sleepTimerEnabled && (
              <div className="mt-3 pt-3 border-t border-violet-500/20">
                <button
                  type="button"
                  onClick={handleCancelTimer}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/15 py-2.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25 hover:text-tx-hover"
                >
                  <StopCircle className="size-4" />
                  Cancel Sleep Timer
                </button>
              </div>
            )}
          </motion.div>,
                portalContainer
              )
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: 10 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                role="dialog"
                aria-modal="true"
                className="absolute bottom-full right-0 z-50 mb-3 w-[320px] sm:w-[340px] overflow-hidden rounded-2xl border border-violet-500/25 bg-[#111A32]/95 p-5 shadow-2xl backdrop-blur-2xl ring-1 ring-violet-500/20"
              >
            {/* Ambient Background Gradient */}
            <div className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-gradient-to-br from-cyan-500/20 via-violet-500/20 to-transparent blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 size-44 rounded-full bg-gradient-to-tr from-cyan-600/20 via-violet-500/10 to-transparent blur-3xl" />

            {/* Header */}
            <div className="relative flex items-center justify-between pb-3 border-b border-violet-500/20">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-cyan-400 border border-cyan-500/30">
                  <Moon className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-tx-heading tracking-wide flex items-center gap-1.5">
                    Sleep Timer
                    <Sparkles className="size-3 text-cyan-400" />
                  </h3>
                  <p className="text-[11px] text-violet-300/70">
                    Auto-pause playback when timer ends
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="grid size-7 place-items-center rounded-full bg-violet-950/40 text-violet-300/70 transition hover:bg-[#0f021a]/15 hover:text-tx-hover"
                aria-label="Close sleep timer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* ACTIVE TIMER DISPLAY / CIRCULAR PROGRESS */}
            {sleepTimerEnabled ? (
              <div className="relative my-4 flex flex-col items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-center">
                <div className="relative grid size-24 place-items-center">
                  {/* SVG Progress Ring */}
                  <svg className="size-full -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      className="stroke-violet-900/30"
                      strokeWidth="6"
                      fill="none"
                    />
                    <motion.circle
                      cx="50"
                      cy="50"
                      r="42"
                      className="stroke-cyan-400"
                      strokeWidth="6"
                      strokeDasharray="263.89"
                      strokeDashoffset={
                        263.89 - (263.89 * progressPercentage) / 100
                      }
                      strokeLinecap="round"
                      fill="none"
                      transition={{ duration: 0.5, ease: "easeInOut" }}
                    />
                  </svg>

                  <div className="absolute flex flex-col items-center">
                    <span className="font-mono text-lg font-bold text-cyan-300">
                      {formattedCountdown}
                    </span>
                    <span className="text-[10px] text-violet-300/70 uppercase tracking-widest">
                      Remaining
                    </span>
                  </div>
                </div>

                <p className="mt-2 text-xs text-cyan-200/80">
                  {sleepTimerMode === "end_of_track"
                    ? "Will stop after current song finishes"
                    : `Active ${sleepTimerDuration}m sleep timer`}
                </p>
              </div>
            ) : (
              <div className="my-3 text-center text-xs text-violet-300/70">
                Choose a duration to automatically pause music & video
              </div>
            )}

            {/* DURATIONS GRID */}
            <div className="grid grid-cols-3 gap-2 my-3">
              {DURATION_OPTIONS.map((opt) => {
                const isActive =
                  sleepTimerEnabled &&
                  sleepTimerMode === "minutes" &&
                  sleepTimerDuration === opt.minutes;

                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => handleSelectMinutes(opt.minutes)}
                    className={`group relative flex flex-col items-center justify-center rounded-xl p-2.5 text-xs transition-all duration-300 border ${
                      isActive
                        ? "border-cyan-400 bg-cyan-500/20 text-cyan-300 font-semibold shadow-lg shadow-cyan-500/10"
                        : "border-violet-500/20 bg-[#0f021a]/[0.04] text-violet-200/90 hover:border-violet-500/30 hover:bg-[#0f021a]/[0.09] hover:text-tx-hover"
                    }`}
                  >
                    <span className="text-sm font-bold">{opt.label}</span>
                    <span className="text-[10px] text-violet-300/70 group-hover:text-violet-200/90">
                      {opt.description}
                    </span>
                    {isActive && (
                      <span className="absolute top-1 right-1 grid size-3.5 place-items-center rounded-full bg-cyan-400 text-black">
                        <Check className="size-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* END OF CURRENT SONG OPTION */}
            <button
              type="button"
              onClick={handleSelectEndTrack}
              className={`w-full flex items-center justify-between rounded-xl px-4 py-3 text-xs transition-all duration-300 border ${
                sleepTimerEnabled && sleepTimerMode === "end_of_track"
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-300 font-semibold shadow-lg shadow-cyan-500/10"
                  : "border-violet-500/20 bg-[#0f021a]/[0.04] text-violet-200/90 hover:border-violet-500/30 hover:bg-[#0f021a]/[0.09]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="grid size-6 place-items-center rounded-md bg-violet-500/20 text-violet-400">
                  <Play className="size-3.5 fill-current" />
                </div>
                <div className="text-left">
                  <div className="font-semibold text-tx-primary">End of current song</div>
                  <div className="text-[10px] text-violet-300/70">Pause after current song finishes</div>
                </div>
              </div>

              {sleepTimerEnabled && sleepTimerMode === "end_of_track" ? (
                <span className="grid size-4 place-items-center rounded-full bg-cyan-400 text-black">
                  <Check className="size-3 stroke-[3]" />
                </span>
              ) : (
                <div className="size-4 rounded-full border border-violet-500/30" />
              )}
            </button>

            {/* CANCEL TIMER BUTTON */}
            {sleepTimerEnabled && (
              <div className="mt-3 pt-3 border-t border-violet-500/20">
                <button
                  type="button"
                  onClick={handleCancelTimer}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/15 py-2.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25 hover:text-tx-hover"
                >
                  <StopCircle className="size-4" />
                  Cancel Sleep Timer
                </button>
              </div>
            )}
          </motion.div>
            )}
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
