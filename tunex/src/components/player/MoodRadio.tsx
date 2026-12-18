"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Music2, Sparkles } from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { toast } from "sonner";

interface MoodConfig {
  value: string;
  label: string;
  icon: string;
  gradient: string;
  color: string;
}

const MOODS: MoodConfig[] = [
  { value: "Chill", label: "Chill", icon: "😌", gradient: "from-cyan-500/20 to-blue-500/20", color: "cyan" },
  { value: "Focus", label: "Focus", icon: "🎯", gradient: "from-violet-500/20 to-indigo-500/20", color: "violet" },
  { value: "Party", label: "Party", icon: "🎉", gradient: "from-indigo-500/20 to-violet-500/20", color: "fuchsia" },
  { value: "Workout", label: "Workout", icon: "💪", gradient: "from-fuchsia-500/20 to-cyan-500/20", color: "fuchsia" },
  { value: "Travel", label: "Travel", icon: "✈️", gradient: "from-sky-500/20 to-cyan-500/20", color: "sky" },
  { value: "Night Drive", label: "Night Drive", icon: "🌃", gradient: "from-indigo-500/20 to-purple-500/20", color: "indigo" },
  { value: "Relax", label: "Relax", icon: "🧘", gradient: "from-emerald-500/20 to-teal-500/20", color: "emerald" },
  { value: "Happy", label: "Happy", icon: "😊", gradient: "from-cyan-500/20 to-fuchsia-500/20", color: "cyan" },
  { value: "Energetic", label: "Energetic", icon: "⚡", gradient: "from-fuchsia-500/20 to-cyan-500/20", color: "fuchsia" },
  { value: "Romantic", label: "Romantic", icon: "💕", gradient: "from-violet-500/20 to-indigo-500/20", color: "fuchsia" },
];

interface MoodRadioProps {
  isOpen: boolean;
  onClose: () => void;
  currentSong?: { id: string; title: string; artist: string; image: string; audio: string };
}

export function MoodRadio({ isOpen, onClose }: MoodRadioProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);

  const {
    moodRadioEnabled,
    setMoodRadioEnabled,
    setCurrentMood,
    addToQueue,
    songs,
  } = usePlayerStore();

  const handleToggle = useCallback(async () => {
    const newEnabled = !moodRadioEnabled;
    setMoodRadioEnabled(newEnabled);

    if (newEnabled && selectedMood) {
      setIsLoading(true);
      try {
        const response = await fetch("/api/player/mood-radio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mood: selectedMood,
            limit: 20,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to generate mood radio queue");
        }

        const { songs: newSongs } = (await response.json()) as { songs: typeof songs };
        
        const existingIds = new Set(songs.map((s) => String(s.id)));
        const filteredSongs = newSongs.filter((s) => !existingIds.has(String(s.id)));
        
        filteredSongs.forEach((song) => addToQueue(song));

        setCurrentMood(selectedMood);

        toast.success("Mood Radio activated", {
          description: `Playing ${filteredSongs.length} songs for "${selectedMood}" mood`,
        });
      } catch (error) {
        console.error("Mood Radio error:", error);
        toast.error("Failed to activate Mood Radio");
        setMoodRadioEnabled(false);
      } finally {
        setIsLoading(false);
      }
    }
  }, [moodRadioEnabled, selectedMood, setMoodRadioEnabled, setCurrentMood, addToQueue, songs]);

  const handleMoodSelect = useCallback(async (mood: string) => {
    setSelectedMood(mood);
    
    if (moodRadioEnabled) {
      setIsLoading(true);
      try {
        const response = await fetch("/api/player/mood-radio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mood,
            limit: 20,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to regenerate mood radio queue");
        }

        const { songs: newSongs } = (await response.json()) as { songs: typeof songs };
        
        const existingIds = new Set(songs.map((s) => String(s.id)));
        const filteredSongs = newSongs.filter((s) => !existingIds.has(String(s.id)));
        
        filteredSongs.forEach((song) => addToQueue(song));

        setCurrentMood(mood);

        toast.success("Mood Radio updated", {
          description: `Switched to "${mood}" mood`,
        });
      } catch (error) {
        console.error("Mood Radio change error:", error);
        toast.error("Failed to update Mood Radio");
      } finally {
        setIsLoading(false);
      }
    }
  }, [moodRadioEnabled, setCurrentMood, addToQueue, songs]);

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

  const activeMood = MOODS.find((m) => m.value === selectedMood);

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
            {/* Dynamic Background based on selected mood */}
            {activeMood && (
              <div className={`pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-gradient-to-br ${activeMood.gradient} blur-3xl transition-all duration-500`} />
            )}
            {activeMood && (
              <div className={`pointer-events-none absolute -bottom-16 -left-16 size-44 rounded-full bg-gradient-to-tr ${activeMood.gradient} blur-3xl transition-all duration-500`} />
            )}

            {/* Header */}
            <div className="relative flex items-center justify-between p-4 border-b border-violet-500/20">
              <div className="flex items-center gap-2">
                <div className={`grid size-8 place-items-center rounded-lg bg-gradient-to-br ${activeMood?.gradient || "from-cyan-500/20 to-violet-500/20"} text-cyan-400 border border-cyan-500/30`}>
                  <Music2 className="size-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-tx-heading">Mood Radio</h2>
                  <p className="text-xs text-violet-300/70">Music that matches your vibe</p>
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
                    moodRadioEnabled && activeMood
                      ? `bg-gradient-to-br ${activeMood.gradient} text-tx-primary border border-${activeMood.color}-500/40 shadow-lg shadow-${activeMood.color}-500/20` 
                      : "bg-violet-950/40 text-violet-300/70 border border-violet-500/20"
                  }`}>
                    <Music2 className={`size-5 ${moodRadioEnabled ? "animate-pulse" : ""}`} />
                    {moodRadioEnabled && selectedMood && (
                      <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-cyan-400 animate-ping" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-tx-primary">Mood Radio</p>
                    <p className="text-xs text-violet-300/70">
                      {moodRadioEnabled && selectedMood ? `Playing: ${selectedMood}` : "Off - Select a mood to start"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleToggle}
                  disabled={isLoading || !selectedMood}
                  className={`relative h-8 w-14 rounded-full transition-all duration-300 ${
                    moodRadioEnabled && selectedMood
                      ? `bg-gradient-to-r from-cyan-500 to-violet-500 shadow-lg shadow-violet-500/30`
                      : "bg-[#0f021a] hover:bg-violet-950/60"
                  } disabled:opacity-50`}
                  role="switch"
                  aria-checked={moodRadioEnabled}
                >
                  <span
                    className={`absolute top-1 left-1 size-6 rounded-full bg-[#0f021a] shadow-md transition-transform duration-300 ${
                      moodRadioEnabled && selectedMood ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Mood Grid */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Select Mood</p>
                <div className="grid grid-cols-2 gap-2">
                  {MOODS.map((mood) => {
                    const isActive = selectedMood === mood.value;
                    
                    return (
                      <button
                        key={mood.value}
                        onClick={() => handleMoodSelect(mood.value)}
                        disabled={isLoading}
                        className={`flex items-center gap-2 rounded-xl p-3 text-left transition-all duration-300 border ${
                          isActive
                            ? `border-${mood.color}-400 bg-${mood.color}-500/15 text-${mood.color}-300 shadow-lg shadow-${mood.color}-500/10`
                            : `border-violet-500/20 bg-[#0f021a]/[0.04] text-violet-200/90 hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.09]`
                        } disabled:opacity-50`}
                      >
                        <span className="text-lg">{mood.icon}</span>
                        <span className="text-xs font-semibold">{mood.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Status */}
              {moodRadioEnabled && activeMood && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-xl border border-${activeMood.color}-500/30 bg-gradient-to-r ${activeMood.gradient} p-4`}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-3.5 text-cyan-400" />
                    <p className="text-xs text-cyan-300 font-medium">
                      Mood Radio: {activeMood.label}
                    </p>
                  </div>
                  <p className="text-[10px] text-violet-300/70 mt-1">
                    {activeMood.icon} Curated playlist for your {activeMood.label.toLowerCase()} vibe
                  </p>
                </motion.div>
              )}

              {isLoading && (
                <div className="flex items-center justify-center py-4">
                  <div className="size-6 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
