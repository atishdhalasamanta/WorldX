"use client";

import {
  Sparkles,
  Compass,
  Wand2,
  Play,
  ShieldCheck,
  Disc3,
} from "lucide-react";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { MediaImage } from "@/components/media/MediaImage";
import type { Song } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";

interface DnaUnauthenticatedStateProps {
  previewSongs: Song[];
}

export function DnaUnauthenticatedState({
  previewSongs,
}: DnaUnauthenticatedStateProps) {
  const { playSong } = usePlaybackAccess();

  const handlePlayPreview = (song: Song) => {
    void playSong(song);
  };

  return (
    <div className="space-y-12 py-6">
      {/* Hero Guest Showcase */}
      <div className="rounded-[36px] border border-cyan-500/30 bg-gradient-to-b from-[#0e0728] via-[#070418] to-[#02020a] p-8 sm:p-12 md:p-16 text-center relative overflow-hidden shadow-[0_0_80px_rgba(6,182,212,0.15)]">
        {/* Glow rings */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-cyan-500/10 blur-[150px] pointer-events-none" />
        <div className="absolute top-0 right-1/4 w-80 h-80 rounded-full bg-fuchsia-600/10 blur-[130px] pointer-events-none" />

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold tracking-wider uppercase mb-5">
          <Sparkles className="h-3.5 w-3.5 animate-spin-slow" />
          <span>Acoustic Identity System</span>
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-tx-heading max-w-4xl mx-auto leading-tight">
          Unveil Your Personal{" "}
          <span className="bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
            Music DNA & Taste Map
          </span>
        </h1>

        <p className="mt-4 text-sm sm:text-lg text-neutral-300 max-w-2xl mx-auto leading-relaxed">
          Experience a revolutionary, real-time visualization of your acoustic footprint.
          Discover sonic archetypes, explore tailored discovery horizons, and synthesize custom DNA playlists.
        </p>

        {/* Auth CTA Buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <SignInButton mode="modal">
            <button className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-tx-active font-bold text-sm shadow-[0_0_30px_rgba(6,182,212,0.4)] transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <span>Sign In to Unlock My DNA</span>
            </button>
          </SignInButton>

          <SignUpButton mode="modal">
            <button className="px-6 py-3.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/20 text-tx-primary font-semibold text-sm transition-all hover:scale-105 active:scale-95">
              <span>Create Free Account</span>
            </button>
          </SignUpButton>
        </div>

        {/* Feature Cards Grid */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto text-left">
          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-md">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 w-fit mb-3">
              <Disc3 className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-tx-heading text-base">Taste Map Constellation</h3>
            <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
              Interactive 3D-inspired genre bubbles and artist affinity network computed from your authentic likes and follows.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-md">
            <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 w-fit mb-3">
              <Compass className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-tx-heading text-base">3-Tier Exploration Horizon</h3>
            <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
              Switch smoothly between Familiar Favourites, Balanced 50/50, and Uncharted Discoveries matching your acoustic frequency.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] backdrop-blur-md">
            <div className="p-2.5 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-400 w-fit mb-3">
              <Wand2 className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-tx-heading text-base">DNA Playlist Generator</h3>
            <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
              Synthesize custom mixes by mood and duration, reorder tracks in the sequencer, and save directly to your TuneX library.
            </p>
          </div>
        </div>
      </div>

      {/* Catalogue Sample Preview */}
      {previewSongs.length > 0 && (
        <div className="rounded-[32px] border border-white/[0.08] bg-gradient-to-b from-white/[0.02] to-black/40 p-6 sm:p-8 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-tx-heading">Popular TuneX Catalogue Tracks</h2>
              <p className="text-xs text-neutral-400 mt-1">
                Sign in to start playing full tracks and generating your personalized DNA.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {previewSongs.slice(0, 4).map((song) => (
              <div
                key={song.id}
                className="group relative flex flex-col justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-cyan-500/30 transition-all"
              >
                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-black/60 shadow-lg mb-3">
                  <MediaImage
                    src={song.cover_url || song.image}
                    alt={song.title}
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={() => handlePlayPreview(song)}
                      className="p-3.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-tx-active shadow-xl hover:scale-110 active:scale-95 transition-all"
                    >
                      <Play className="h-5 w-5 fill-current ml-0.5" />
                    </button>
                  </div>
                </div>

                <div className="min-w-0">
                  <h4 className="font-semibold text-tx-heading text-xs truncate group-hover:text-cyan-300 transition-colors">
                    {song.title}
                  </h4>
                  <p className="text-[11px] text-neutral-400 truncate mt-0.5">{song.artist}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer Branding */}
      <div className="text-center text-xs text-neutral-500 flex items-center justify-center gap-2">
        <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
        <span>TuneX Music DNA • Powered by WorldX Team</span>
      </div>
    </div>
  );
}
