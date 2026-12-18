"use client";

import { useState, useEffect } from "react";
import { Clock, Moon, Timer, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { usePlayerStore } from "@/lib/playerStore";

type SleepTimerPanelProps = {
  onClose: () => void;
};

const PRESETS = [5, 10, 15, 30, 45, 60, 90];

function formatRemaining(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function SleepTimerPanel({ onClose }: SleepTimerPanelProps) {
  const enabled = usePlayerStore((s) => s.sleepTimerEnabled);
  const mode = usePlayerStore((s) => s.sleepTimerMode);
  const remaining = usePlayerStore((s) => s.sleepTimerRemaining);
  const endsAt = usePlayerStore((s) => s.sleepTimerEndsAt);
  const startSleepTimer = usePlayerStore((s) => s.startSleepTimer);
  const cancelSleepTimer = usePlayerStore((s) => s.cancelSleepTimer);

  /*
   * Remaining time is recomputed on a one-second tick from the stored end
   * timestamp so the panel is always accurate while it is open.
   */
  const [liveRemaining, setLiveRemaining] = useState<number | null>(null);

  useEffect(() => {
    const compute = () => {
      if (mode !== "minutes" || !endsAt) {
        setLiveRemaining(remaining ?? null);
        return;
      }
      setLiveRemaining(Math.max(0, Math.round((endsAt - Date.now()) / 1000)));
    };

    compute();

    if (mode !== "minutes" || !endsAt) return;
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [mode, endsAt, remaining]);

  return (
    <aside
      aria-label="Sleep timer"
      className="pointer-events-auto absolute inset-y-0 right-0 z-30 flex w-full max-w-[min(22rem,100vw)] flex-col border-l border-cyan-500/15 bg-[#020006]/95 shadow-[-30px_0_80px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
    >
      <header className="flex items-center justify-between gap-3 border-b border-cyan-500/15 px-5 py-4">
        <div className="flex items-center gap-2">
          <Moon className="size-4 text-cyan-400" />
          <h2 className="text-sm font-semibold uppercase tracking-[0.25em] text-tx-heading">
            Sleep Timer
          </h2>
        </div>
        <button
          type="button"
          aria-label="Close sleep timer"
          onClick={onClose}
          className="grid size-9 place-items-center rounded-xl text-cyan-200/60 transition hover:bg-cyan-500/15 hover:text-tx-hover"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 scrollbar-hidden">
        {enabled ? (
          <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/40 to-violet-950/30 p-4 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-300/80">
              {mode === "end_of_track" ? "End of track" : "Time remaining"}
            </p>
            <p className="mt-1 text-3xl font-extrabold font-mono tabular-nums text-tx-heading drop-shadow-[0_0_10px_rgba(6,182,212,0.3)]">
              {mode === "end_of_track"
                ? "This song"
                : liveRemaining !== null
                  ? formatRemaining(liveRemaining)
                  : "Active"}
            </p>
            <button
              type="button"
              onClick={() => cancelSleepTimer()}
              className="mt-4 w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-rose-300 transition hover:bg-rose-500/20 hover:border-rose-500/50 shadow-[0_0_12px_rgba(244,63,94,0.15)]"
            >
              Cancel timer
            </button>
          </div>
        ) : null}

        <section>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-400/80">
            Stop after
          </p>
          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                onClick={() => startSleepTimer(minutes, "minutes")}
                className="flex items-center justify-center gap-2 rounded-xl border border-cyan-500/15 bg-black/40 px-3 py-2.5 text-sm font-semibold text-cyan-100/85 transition hover:border-cyan-400/40 hover:bg-cyan-500/15 hover:text-tx-hover shadow-[0_0_10px_rgba(6,182,212,0.05)]"
              >
                <Clock className="size-3.5 text-cyan-400" />
                {minutes} min
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-400/80">
            Or
          </p>
          <button
            type="button"
            onClick={() => startSleepTimer(-1, "end_of_track")}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition",
              enabled && mode === "end_of_track"
                ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                : "border-cyan-500/15 bg-black/40 text-cyan-100/85 hover:border-cyan-400/40 hover:bg-cyan-500/15 hover:text-tx-hover",
            )}
          >
            <Timer className="size-3.5 text-violet-400" />
            End of this track
          </button>
        </section>
      </div>
    </aside>
  );
}

export default SleepTimerPanel;
