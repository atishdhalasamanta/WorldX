"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { usePlayerStore } from "@/lib/playerStore";
import { Keyboard, Music2, Sparkles, Volume2, ListMusic } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ShortcutGroup {
  category: string;
  icon: React.ReactNode;
  shortcuts: {
    keys: string[];
    description: string;
  }[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    category: "Playback Controls",
    icon: <Music2 className="size-4 text-cyan-400" />,
    shortcuts: [
      { keys: ["Space"], description: "Play / Pause current track" },
      { keys: ["N"], description: "Next track" },
      { keys: ["P"], description: "Previous track" },
      { keys: ["R"], description: "Cycle repeat modes (Off → All → One)" },
      { keys: ["S"], description: "Toggle shuffle mode" },
      { keys: ["←"], description: "Rewind 5 seconds" },
      { keys: ["→"], description: "Fast forward 5 seconds" },
    ],
  },
  {
    category: "Volume & Audio",
    icon: <Volume2 className="size-4 text-violet-400" />,
    shortcuts: [
      { keys: ["↑"], description: "Increase volume 5%" },
      { keys: ["↓"], description: "Decrease volume 5%" },
      { keys: ["M"], description: "Toggle mute / unmute" },
    ],
  },
  {
    category: "View & Navigation",
    icon: <ListMusic className="size-4 text-emerald-400" />,
    shortcuts: [
      { keys: ["F"], description: "Toggle Fullscreen Player" },
      { keys: ["L"], description: "Toggle Synced Lyrics Panel" },
      { keys: ["Q"], description: "Toggle Queue Panel" },
      { keys: ["/"], description: "Quick Search" },
      { keys: ["Ctrl", "K"], description: "Command Palette / Global Search" },
      { keys: ["?"], description: "Open Keyboard Shortcuts" },
    ],
  },
];

export function KeyboardShortcutsModal() {
  const isOpen = usePlayerStore((state) => state.isKeyboardShortcutsOpen);
  const setIsOpen = usePlayerStore((state) => state.setIsKeyboardShortcutsOpen);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-xl bg-[#0b0f19]/95 border-[#1e293b] text-slate-100 backdrop-blur-2xl p-6 shadow-2xl shadow-cyan-950/40">
        <DialogHeader className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-violet-500/20 border border-cyan-500/30 text-cyan-400">
              <Keyboard className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                TuneX Keyboard Shortcuts
                <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 text-[10px] uppercase font-mono">
                  Pro Hotkeys
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Master playback and navigation without touching your mouse
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 pt-3 max-h-[60vh] overflow-y-auto pr-1">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.category} className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 uppercase tracking-wider">
                {group.icon}
                <span>{group.category}</span>
              </div>

              <div className="grid gap-2">
                {group.shortcuts.map((shortcut, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-800/80 hover:border-cyan-500/20 hover:bg-slate-800/40 transition-colors"
                  >
                    <span className="text-xs text-slate-300 font-medium">{shortcut.description}</span>
                    <div className="flex items-center gap-1">
                      {shortcut.keys.map((k, ki) => (
                        <kbd
                          key={ki}
                          className="px-2 py-1 text-[11px] font-mono font-bold bg-[#141d2f] text-cyan-300 border border-slate-700/80 rounded-md shadow-sm"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <Sparkles className="size-3 text-cyan-400" />
            Press <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">?</kbd> anywhere to reopen
          </span>
          <span>TuneX Quantum Engine v2.0</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
