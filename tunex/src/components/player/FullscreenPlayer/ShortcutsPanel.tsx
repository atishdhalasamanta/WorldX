"use client";

import { Keyboard, X } from "lucide-react";

type ShortcutsPanelProps = {
  onClose: () => void;
};

const GROUPS: { title: string; items: { keys: string[]; label: string }[] }[] = [
  {
    title: "Playback & Navigation",
    items: [
      { keys: ["Space"], label: "Play / pause" },
      { keys: ["←"], label: "Seek back 5s" },
      { keys: ["→"], label: "Seek forward 5s" },
      { keys: ["P"], label: "Previous track" },
      { keys: ["N"], label: "Next track" },
    ],
  },
  {
    title: "Volume Stage",
    items: [
      { keys: ["↑"], label: "Volume up +5%" },
      { keys: ["↓"], label: "Volume down -5%" },
      { keys: ["M"], label: "Mute / unmute" },
    ],
  },
  {
    title: "Modes & Panels",
    items: [
      { keys: ["C"], label: "Immersive Cinema Mode" },
      { keys: ["S"], label: "Audio Settings & Sleep Timer" },
      { keys: ["F"], label: "Browser Fullscreen" },
      { keys: ["L"], label: "Lyrics panel" },
      { keys: ["Q"], label: "Up Next & Queue" },
      { keys: ["W"], label: "Spectrum Visualizer" },
      { keys: ["I"], label: "Track Details" },
      { keys: ["Esc"], label: "Close active panel / exit player" },
    ],
  },
];

export function ShortcutsPanel({ onClose }: ShortcutsPanelProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    >
      <aside className="relative flex w-full max-w-md flex-col rounded-3xl border border-cyan-500/25 bg-gradient-to-b from-[#111A32]/98 via-[#17152e]/98 to-[#090b18]/98 p-6 text-cyan-50 shadow-2xl backdrop-blur-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-cyan-500/15 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <Keyboard className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-tx-heading">
                Keyboard Shortcuts
              </h2>
              <p className="text-xs text-cyan-200/50">
                Direct hardware controls
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close shortcuts"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-xl text-cyan-200/60 hover:bg-cyan-500/15 hover:text-tx-hover transition"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="mt-5 space-y-5 max-h-[60vh] overflow-y-auto scrollbar-hidden pr-1">
          {GROUPS.map((group) => (
            <section key={group.title}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.25em] text-cyan-400/80">
                {group.title}
              </p>
              <ul className="space-y-1.5">
                {group.items.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 border border-cyan-500/10 bg-black/30"
                  >
                    <span className="text-xs text-cyan-100/80">{item.label}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {item.keys.map((key) => (
                        <kbd
                          key={key}
                          className="rounded-lg border border-cyan-500/30 bg-cyan-950/40 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.15)]"
                        >
                          {key}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
}

export default ShortcutsPanel;
