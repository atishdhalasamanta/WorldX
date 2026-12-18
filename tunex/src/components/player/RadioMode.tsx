"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Radio, Music2, Disc3, Film, ListMusic, User } from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { toast } from "sonner";

const RADIO_SOURCES = [
  { value: "song", label: "From Current Song", description: "Based on the song you are listening to", icon: Music2 },
  { value: "artist", label: "From Artist", description: "Songs by the same artist", icon: User },
  { value: "album", label: "From Album", description: "Songs from the same album", icon: Disc3 },
  { value: "movie", label: "From Movie", description: "Songs from the same movie", icon: Film },
  { value: "playlist", label: "From Playlist", description: "Similar to your playlist", icon: ListMusic },
];

interface RadioModeProps {
  isOpen: boolean;
  onClose: () => void;
  currentSong?: { id: string; title: string; artist: string; image: string; audio: string; album?: string; album_id?: string; artist_id?: string; movie_id?: string };
}

export function RadioMode({ isOpen, onClose, currentSong }: RadioModeProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSource, setSelectedSource] = useState<string>("song");

  const {
    radioEnabled,
    radioSource,
    setRadioEnabled,
    setRadioSource,
    addToQueue,
    songs,
  } = usePlayerStore();

  const handleToggle = useCallback(async () => {
    const newEnabled = !radioEnabled;
    setRadioEnabled(newEnabled);

    if (newEnabled && currentSong) {
      setIsLoading(true);
      try {
        const response = await fetch("/api/player/radio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceType: selectedSource,
            sourceId: currentSong.id,
            limit: 20,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to generate radio queue");
        }

        const { songs: newSongs } = (await response.json()) as { songs: typeof songs };
        
        const existingIds = new Set(songs.map((s) => String(s.id)));
        const filteredSongs = newSongs.filter((s) => !existingIds.has(String(s.id)));
        
        filteredSongs.forEach((song) => addToQueue(song));

        setRadioSource({ type: selectedSource as "song" | "artist" | "album" | "movie" | "playlist", id: currentSong.id });

        toast.success("Radio activated", {
          description: `Playing ${filteredSongs.length} songs based on ${RADIO_SOURCES.find(s => s.value === selectedSource)?.label}`,
        });
      } catch (error) {
        console.error("Radio error:", error);
        toast.error("Failed to activate radio");
        setRadioEnabled(false);
      } finally {
        setIsLoading(false);
      }
    }
  }, [radioEnabled, currentSong, selectedSource, setRadioEnabled, setRadioSource, addToQueue, songs]);

  const handleSourceChange = useCallback(async (source: string) => {
    setSelectedSource(source);
    
    if (radioEnabled && currentSong) {
      setIsLoading(true);
      try {
        const response = await fetch("/api/player/radio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceType: source,
            sourceId: currentSong.id,
            limit: 20,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to regenerate radio queue");
        }

        const { songs: newSongs } = (await response.json()) as { songs: typeof songs };
        
        const existingIds = new Set(songs.map((s) => String(s.id)));
        const filteredSongs = newSongs.filter((s) => !existingIds.has(String(s.id)));
        
        filteredSongs.forEach((song) => addToQueue(song));

        setRadioSource({ type: source as "song" | "artist" | "album" | "movie" | "playlist", id: currentSong.id });

        toast.success("Radio updated", {
          description: `Switched to ${RADIO_SOURCES.find(s => s.value === source)?.label} mode`,
        });
      } catch (error) {
        console.error("Radio source change error:", error);
        toast.error("Failed to update radio source");
      } finally {
        setIsLoading(false);
      }
    }
  }, [radioEnabled, currentSong, setRadioSource, addToQueue, songs]);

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

  const activeSource = RADIO_SOURCES.find((s) => s.value === selectedSource);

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
            <div className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-gradient-to-br from-indigo-500/20 via-violet-500/10 to-transparent blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 size-44 rounded-full bg-gradient-to-tr from-violet-600/20 via-indigo-500/10 to-transparent blur-3xl" />

            {/* Header */}
            <div className="relative flex items-center justify-between p-4 border-b border-violet-500/20">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-500/20 to-violet-500/20 text-indigo-400 border border-indigo-500/30">
                  <Radio className="size-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-tx-heading">Radio Mode</h2>
                  <p className="text-xs text-violet-300/70">Unlimited streaming station</p>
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
                    radioEnabled 
                      ? "bg-gradient-to-br from-indigo-500/30 to-violet-500/30 text-indigo-300 border border-indigo-500/40 shadow-lg shadow-indigo-500/20" 
                      : "bg-violet-950/40 text-violet-300/70 border border-violet-500/20"
                  }`}>
                    <Radio className={`size-5 ${radioEnabled ? "animate-pulse" : ""}`} />
                    {radioEnabled && (
                      <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-indigo-400 animate-ping" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-tx-primary">Radio Mode</p>
                    <p className="text-xs text-violet-300/70">
                      {radioEnabled ? "Radio Active" : "Off - Enable to start"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleToggle}
                  disabled={isLoading}
                  className={`relative h-8 w-14 rounded-full transition-all duration-300 ${
                    radioEnabled
                      ? "bg-gradient-to-r from-indigo-500 to-violet-500 shadow-lg shadow-indigo-500/30"
                      : "bg-[#0f021a] hover:bg-violet-950/60"
                  } disabled:opacity-50`}
                  role="switch"
                  aria-checked={radioEnabled}
                >
                  <span
                    className={`absolute top-1 left-1 size-6 rounded-full bg-[#0f021a] shadow-md transition-transform duration-300 ${
                      radioEnabled ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Source Selector */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Radio Source</p>
                <div className="space-y-2">
                  {RADIO_SOURCES.map((source) => {
                    const Icon = source.icon;
                    const isActive = selectedSource === source.value;
                    
                    return (
                      <button
                        key={source.value}
                        onClick={() => handleSourceChange(source.value)}
                        disabled={isLoading}
                        className={`w-full flex items-center gap-3 rounded-xl p-3 text-left transition-all duration-300 border ${
                          isActive
                            ? "border-indigo-400 bg-indigo-500/15 text-indigo-300 shadow-lg shadow-indigo-500/10"
                            : "border-violet-500/20 bg-[#0f021a]/[0.04] text-violet-200/90 hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.09]"
                        } disabled:opacity-50`}
                      >
                        <div className={`grid size-8 place-items-center rounded-lg ${
                          isActive ? "bg-indigo-500/30 text-indigo-300" : "bg-violet-950/40 text-violet-300/70"
                        }`}>
                          <Icon className="size-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">{source.label}</p>
                          <p className="text-[10px] text-violet-300/70 truncate">{source.description}</p>
                        </div>
                        {isActive && (
                          <div className="grid size-5 place-items-center rounded-full bg-indigo-400 text-black shrink-0">
                            <div className="size-2 rounded-full bg-black" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Status */}
              {radioEnabled && activeSource && radioSource && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-indigo-500/10 p-4"
                >
                  <div className="flex items-center gap-2">
                    <div className="size-2 rounded-full bg-indigo-400 animate-pulse" />
                    <p className="text-xs text-indigo-300 font-medium">
                      Radio Active: {activeSource.description}
                    </p>
                  </div>
                  {currentSong && (
                    <p className="text-[10px] text-violet-300/70 mt-1">
                      Playing from: {currentSong.title} by {currentSong.artist}
                    </p>
                  )}
                </motion.div>
              )}

              {isLoading && (
                <div className="flex items-center justify-center py-4">
                  <div className="size-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
