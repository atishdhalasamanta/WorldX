"use client";

import {
  Sparkles,
  Headphones,
  Heart,
  UserPlus,
  Play,
  Zap,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { MediaImage } from "@/components/media/MediaImage";
import type { Song } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import type { DnaArtist } from "@/app/actions/music-dna";
import { toast } from "sonner";

interface DnaOnboardingStateProps {
  starterSongs: Song[];
  starterArtists: DnaArtist[];
}

export function DnaOnboardingState({
  starterSongs,
  starterArtists,
}: DnaOnboardingStateProps) {
  const { playSong } = usePlaybackAccess();
  const { isLiked, toggleLike } = useLikedSongs();

  const handlePlaySong = (song: Song) => {
    void playSong(song);
  };

  const handleLikeSong = async (songId: string, title: string) => {
    try {
      await toggleLike(songId);
      toast.success(
        isLiked(songId)
          ? `Removed "${title}"`
          : `Liked "${title}"! Refresh to see your updated Music DNA.`
      );
    } catch {
      toast.error("Could not update like.");
    }
  };

  return (
    <div className="space-y-12 py-6">
      {/* Hero Activation Card */}
      <div className="rounded-[36px] border border-cyan-500/30 bg-gradient-to-b from-[#0e0728] via-[#070418] to-[#02020a] p-8 sm:p-12 text-center relative overflow-hidden shadow-[0_0_80px_rgba(6,182,212,0.12)]">
        {/* Ambient neon radial glows */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-cyan-500/10 blur-[130px] pointer-events-none" />
        <div className="absolute top-0 right-1/4 w-72 h-72 rounded-full bg-purple-600/10 blur-[120px] pointer-events-none" />

        {/* Holographic DNA Icon */}
        <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-tr from-cyan-500 via-violet-600 to-fuchsia-600 p-[2px] shadow-[0_0_40px_rgba(6,182,212,0.5)]">
          <div className="flex h-full w-full items-center justify-center rounded-[22px] bg-black/80 backdrop-blur-md">
            <Sparkles className="h-10 w-10 text-cyan-300 animate-pulse" />
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold tracking-wider uppercase mb-4">
          <Zap className="h-3.5 w-3.5" />
          <span>Acoustic Profile Calibration</span>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-tx-heading max-w-3xl mx-auto">
          Calibrate Your Personal{" "}
          <span className="bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
            Music DNA Map
          </span>
        </h1>

        <p className="mt-4 text-sm sm:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed">
          Your personal taste frequency illuminates in real-time as you stream songs, like your favourites,
          and explore artists on TuneX. Start exploring below to ignite your sonic constellation.
        </p>

        {/* Calibration Steps */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto text-left">
          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300">
                <Heart className="h-4 w-4" />
              </div>
              <span className="font-bold text-tx-metadata text-sm">1. Like Favourites</span>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Tap the heart on songs you love to establish your baseline taste profile and genre weights.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300">
                <Headphones className="h-4 w-4" />
              </div>
              <span className="font-bold text-tx-primary text-sm">2. Stream Music</span>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Listening to tracks for 30s+ logs telemetry into your streak and calculates your Sonic Archetype.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-xl bg-fuchsia-500/20 text-fuchsia-300">
                <UserPlus className="h-4 w-4" />
              </div>
              <span className="font-bold text-tx-primary text-sm">3. Follow Artists</span>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Connect with artists to map affinity clusters and receive tailored discovery recommendations.
            </p>
          </div>
        </div>
      </div>

      {/* Starter Tracks from Real Catalogue */}
      {starterSongs.length > 0 && (
        <div className="rounded-[32px] border border-white/[0.08] bg-gradient-to-b from-white/[0.02] to-black/40 p-6 sm:p-8 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-tx-heading flex items-center gap-2">
                <span>Ignite With Popular Catalogue Songs</span>
              </h2>
              <p className="text-xs text-neutral-400 mt-1">
                Play or like any track to instantly map its genre and acoustic blueprint into your DNA.
              </p>
            </div>
            <Link
              href="/"
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
            >
              Browse All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {starterSongs.map((song) => {
              const liked = isLiked(song.id);
              return (
                <div
                  key={song.id}
                  className="group relative flex flex-col justify-between p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] hover:border-cyan-500/30 transition-all"
                >
                  <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-black/60 shadow-lg mb-3">
                    <MediaImage
                      src={song.cover_url || song.image}
                      alt={song.title}
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    {/* Play button overlay */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <button
                        onClick={() => handlePlaySong(song)}
                        className="p-3.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-tx-active shadow-xl hover:scale-110 active:scale-95 transition-all"
                        title="Play song"
                      >
                        <Play className="h-5 w-5 fill-current ml-0.5" />
                      </button>
                    </div>

                    {song.genre && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-[10px] font-medium text-cyan-300 border border-white/10">
                        {song.genre}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-semibold text-tx-heading text-xs truncate group-hover:text-cyan-300 transition-colors">
                        {song.title}
                      </h4>
                      <p className="text-[11px] text-neutral-400 truncate mt-0.5">{song.artist}</p>
                    </div>

                    <button
                      onClick={() => handleLikeSong(song.id, song.title)}
                      className={`p-2 rounded-xl transition-all ${
                        liked
                          ? "bg-rose-500/20 text-rose-500"
                          : "text-neutral-400 hover:text-tx-hover hover:bg-white/10"
                      }`}
                      title={liked ? "Unlike" : "Like"}
                    >
                      <Heart className={`h-4 w-4 ${liked ? "fill-rose-500" : ""}`} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Starter Artists */}
      {starterArtists.length > 0 && (
        <div className="rounded-[32px] border border-white/[0.08] bg-gradient-to-b from-white/[0.02] to-black/40 p-6 sm:p-8 backdrop-blur-xl">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-tx-heading">Featured Catalogue Artists</h2>
            <p className="text-xs text-neutral-400 mt-1">
              Explore these artists to calibrate your artist affinity network.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {starterArtists.map((artist) => (
              <Link
                key={artist.id}
                href={`/artists/${artist.id}`}
                className="group flex flex-col items-center text-center p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.04] hover:border-violet-500/30 transition-all"
              >
                <div className="relative h-20 w-20 rounded-full overflow-hidden bg-black/60 shadow-lg border-2 border-white/10 group-hover:border-violet-500/60 transition-colors mb-3">
                  <MediaImage
                    src={artist.photoUrl}
                    alt={artist.name}
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="font-semibold text-tx-metadata text-xs truncate w-full group-hover:text-violet-300 transition-colors">
                  {artist.name}
                </div>
                <div className="text-[10px] text-neutral-400 truncate w-full mt-0.5">
                  {artist.genres[0] || "Artist"}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Footer Branding */}
      <div className="text-center text-xs text-neutral-500">
        TuneX Music DNA • Powered by WorldX Team
      </div>
    </div>
  );
}
