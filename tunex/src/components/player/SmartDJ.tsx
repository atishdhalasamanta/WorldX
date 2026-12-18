"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Radio, Music2, RefreshCw } from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { toast } from "sonner";

const MODE_CONFIG: { value: string; label: string; description: string; icon: typeof Sparkles }[] = [
  { value: "more_like_this", label: "More Like This", description: "Songs similar to current track", icon: Sparkles },
  { value: "less_like_this", label: "Less Like This", description: "Songs less similar to current track", icon: Music2 },
  { value: "more_discovery", label: "More Discovery", description: "Explore new genres and artists", icon: Radio },
  { value: "change_mood", label: "Change Mood", description: "Different vibe from current track", icon: Music2 },
  { value: "change_genre", label: "Change Genre", description: "Switch to a different genre", icon: Music2 },
  { value: "reset", label: "Reset", description: "Back to normal queue", icon: RefreshCw },
];

interface SmartDJProps {
  isOpen: boolean;
  onClose: () => void;
  currentSong?: { id: string; title: string; artist: string; image: string; audio: string; genre?: string };
}

export function SmartDJ({ isOpen, onClose, currentSong }: SmartDJProps) {
  const [isLoading, setIsLoading] = useState(false);
  
  const {
    smartDJEnabled,
    currentSmartDJMode,
    setSmartDJEnabled,
    setSmartDJMode,
    addToQueue,
    songs,
  } = usePlayerStore();

  const handleToggle = useCallback(async () => {
    const newEnabled = !smartDJEnabled;
    setSmartDJEnabled(newEnabled);

    if (newEnabled && currentSong) {
      setIsLoading(true);
      try {
        const response = await fetch("/api/player/smart-dj", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currentSongId: currentSong.id,
            mode: currentSmartDJMode,
            limit: 20,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to generate Smart DJ queue");
        }

        const { songs: newSongs } = (await response.json()) as { songs: typeof songs };
        
        const existingIds = new Set(songs.map((s) => String(s.id)));
        const filteredSongs = newSongs.filter((s) => !existingIds.has(String(s.id)));
        
        filteredSongs.forEach((song) => addToQueue(song));

        toast.success("Smart DJ activated", {
          description: `Generated ${filteredSongs.length} songs based on "${currentSmartDJMode.replace(/_/g, " ")}" mode`,
        });
      } catch (error) {
        console.error("Smart DJ error:", error);
        toast.error("Failed to activate Smart DJ");
        setSmartDJEnabled(false);
      } finally {
        setIsLoading(false);
      }
    }
  }, [smartDJEnabled, currentSong, currentSmartDJMode, setSmartDJEnabled, addToQueue, songs]);

  const handleModeChange = useCallback(async (mode: string) => {
    setSmartDJMode(mode);
    
    if (smartDJEnabled && currentSong) {
      setIsLoading(true);
      try {
        const response = await fetch("/api/player/smart-dj", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currentSongId: currentSong.id,
            mode,
            limit: 20,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to regenerate Smart DJ queue");
        }

        const { songs: newSongs } = (await response.json()) as { songs: typeof songs };
        
        const existingIds = new Set(songs.map((s) => String(s.id)));
        const filteredSongs = newSongs.filter((s) => !existingIds.has(String(s.id)));
        
        filteredSongs.forEach((song) => addToQueue(song));

        toast.success("Smart DJ updated", {
          description: `Switched to "${mode.replace(/_/g, " ")}" mode`,
        });
      } catch (error) {
        console.error("Smart DJ mode change error:", error);
        toast.error("Failed to update Smart DJ mode");
      } finally {
        setIsLoading(false);
      }
    }
  }, [smartDJEnabled, currentSong, setSmartDJMode, addToQueue, songs]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const activeMode = MODE_CONFIG.find((m) => m.value === currentSmartDJMode);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative w-full max-w-md bg-[#0a0508] rounded-2xl border border-violet-500/20 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Ambient Background */}
            <div className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-gradient-to-br from-violet-500/20 via-cyan-500/10 to-transparent blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 size-44 rounded-full bg-gradient-to-tr from-cyan-600/20 via-violet-500/10 to-transparent blur-3xl" />

            {/* Header */}
            <div className="relative flex items-center justify-between p-4 border-b border-violet-500/20">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-violet-500/20 to-cyan-500/20 text-violet-400 border border-violet-500/30">
                  <Sparkles className="size-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-tx-heading">Smart DJ</h2>
                  <p className="text-xs text-violet-300/70">AI-powered queue generation</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="grid size-8 place-items-center rounded-full text-violet-300/70 hover:bg-violet-950/30 hover:text-tx-hover transition"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="relative p-4 space-y-5">
              {/* Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-4">
                <div className="flex items-center gap-3">
                  <div className={`relative grid size-10 place-items-center rounded-xl transition-all ${
                    smartDJEnabled 
                      ? "bg-gradient-to-br from-violet-500/30 to-cyan-500/30 text-violet-300 border border-violet-500/40 shadow-lg shadow-violet-500/20" 
                      : "bg-violet-950/40 text-violet-300/70 border border-violet-500/20"
                  }`}>
                    <Sparkles className={`size-5 ${smartDJEnabled ? "animate-pulse" : ""}`} />
                    {smartDJEnabled && (
                      <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-violet-400 animate-ping" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-tx-primary">Smart DJ</p>
                    <p className="text-xs text-violet-300/70">
                      {smartDJEnabled ? "Active - Generating queue" : "Off - Enable to start"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleToggle}
                  disabled={isLoading}
                  className={`relative h-8 w-14 rounded-full transition-all duration-300 ${
                    smartDJEnabled
                      ? "bg-gradient-to-r from-violet-500 to-cyan-500 shadow-lg shadow-violet-500/30"
                      : "bg-[#0f021a] hover:bg-violet-950/60"
                  } disabled:opacity-50`}
                  role="switch"
                  aria-checked={smartDJEnabled}
                >
                  <span
                    className={`absolute top-1 left-1 size-6 rounded-full bg-[#0f021a] shadow-md transition-transform duration-300 ${
                      smartDJEnabled ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Mode Selector */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Mode</p>
                <div className="grid grid-cols-2 gap-2">
                  {MODE_CONFIG.map((mode) => {
                    const isActive = currentSmartDJMode === mode.value;
                    const Icon = mode.icon;
                    
                    return (
                      <button
                        key={mode.value}
                        onClick={() => handleModeChange(mode.value)}
                        disabled={isLoading}
                        className={`flex flex-col items-start gap-1 rounded-xl p-3 text-left transition-all duration-300 border ${
                          isActive
                            ? "border-violet-400 bg-violet-500/15 text-violet-300 shadow-lg shadow-violet-500/10"
                            : "border-violet-500/20 bg-[#0f021a]/[0.04] text-violet-200/90 hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.09]"
                        } disabled:opacity-50`}
                      >
                        <div className="flex items-center gap-1.5">
                          <Icon className="size-3.5" />
                          <span className="text-xs font-semibold">{mode.label}</span>
                        </div>
                        <span className="text-[10px] text-violet-300/70 leading-tight">{mode.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Status */}
              {smartDJEnabled && activeMode && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-violet-500/30 bg-gradient-to-r from-violet-500/10 via-cyan-500/10 to-violet-500/10 p-4"
                >
                  <div className="flex items-center gap-2">
                    <div className="size-2 rounded-full bg-violet-400 animate-pulse" />
                    <p className="text-xs text-violet-300 font-medium">
                      Smart DJ Active: {activeMode.description}
                    </p>
                  </div>
                  {currentSong && (
                    <p className="text-[10px] text-violet-300/70 mt-1">
                      Based on &quot;{currentSong.title}&quot; by {currentSong.artist}
                    </p>
                  )}
                </motion.div>
              )}

              {isLoading && (
                <div className="flex items-center justify-center py-4">
                  <div className="size-6 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
