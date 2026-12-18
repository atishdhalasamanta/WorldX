"use client";

import { useState } from "react";
import { Heart, ListMusic, Clock, Star, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreatePlaylistDialog } from "@/components/playlist/CreatePlaylistDialog";

interface LibraryHeaderProps {
  stats: {
    likedSongs: number;
    playlists: number;
    recentlyPlayed: number;
    favorites: number;
  };
}

export function LibraryHeader({ stats }: LibraryHeaderProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  return (
    <>
      <CreatePlaylistDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
      />

      <div className="relative overflow-hidden rounded-[28px] border border-[#263451] bg-gradient-to-b from-[#111A32]/60 via-[#0B1020]/80 to-[#080B16] mb-8 shadow-xl">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/3 w-72 h-72 bg-cyan-500/5 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[110px]" />
        </div>

        <div className="relative px-6 py-8 md:px-8 md:py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-violet-300 to-cyan-200 bg-clip-text text-transparent">
                Your Library
              </h1>
              <p className="font-sans text-xs sm:text-sm text-[#8291AA] max-w-xl">
                All your music, saved favorites, listening history, and custom playlists — in one place.
              </p>
              <div className="pt-2">
                <Button
                  onClick={() => setIsCreateOpen(true)}
                  className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white font-semibold text-xs gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:opacity-95 transition-all"
                >
                  <Plus className="size-3.5" />
                  <span>Create Playlist</span>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-xl w-full">
              <StatCard icon={<Heart className="w-4 h-4" />} label="Liked" count={stats.likedSongs} color="cyan" />
              <StatCard icon={<Star className="w-4 h-4" />} label="Favorites" count={stats.favorites} color="violet" />
              <StatCard icon={<ListMusic className="w-4 h-4" />} label="Playlists" count={stats.playlists} color="blue" />
              <StatCard icon={<Clock className="w-4 h-4" />} label="Recent" count={stats.recentlyPlayed} color="indigo" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function StatCard({ icon, label, count, color }: {
  icon: React.ReactNode;
  label: string;
  count: number;
  color: "cyan" | "violet" | "blue" | "indigo";
}) {
  const colorMap = {
    cyan: "text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]",
    violet: "text-violet-400 shadow-[0_0_15px_rgba(139,92,246,0.3)]",
    blue: "text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.3)]",
    indigo: "text-indigo-400 shadow-[0_0_15px_rgba(99,102,246,0.3)]",
  };

  return (
    <div
      className="relative rounded-2xl border border-[#263451] bg-[#0E1528] p-3 text-center backdrop-blur-xl transition-all duration-300 hover:border-cyan-500/30 group"
    >
      <div className={`relative mx-auto mb-1.5 grid size-8 place-items-center rounded-xl bg-[#111A32] border border-[#263451] ${colorMap[color]}`}>
        {icon}
      </div>
      <p className="font-mono text-lg font-bold text-[#F8FAFC]">{count.toLocaleString()}</p>
      <p className="font-display text-[10px] text-[#8291AA] font-semibold uppercase tracking-wider">{label}</p>
    </div>
  );
}
