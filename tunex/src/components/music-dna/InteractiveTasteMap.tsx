"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, ListPlus, Radio, Sparkles, UserCheck, Users, Disc3, X } from "lucide-react";
import { MediaImage } from "@/components/media/MediaImage";
import type { Song } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { toast } from "sonner";
import type { DnaGenre, DnaArtist } from "@/app/actions/music-dna";

interface InteractiveTasteMapProps {
  genres: DnaGenre[];
  artists: DnaArtist[];
  catalogueSongs: Song[];
}

export function InteractiveTasteMap({
  genres,
  artists,
  catalogueSongs,
}: InteractiveTasteMapProps) {
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [selectedArtist, setSelectedArtist] = useState<DnaArtist | null>(null);

  const { playSong, addToQueue, startTuneXFlow } = usePlaybackAccess();

  // Filter songs based on selected genre or artist
  const matchingSongs = catalogueSongs.filter((song) => {
    if (selectedArtist) {
      if (song.artist_id && song.artist_id === selectedArtist.id) return true;
      if (song.artist.toLowerCase().includes(selectedArtist.name.toLowerCase())) return true;
      return false;
    }
    if (selectedGenre) {
      return song.genre?.toLowerCase().includes(selectedGenre.toLowerCase());
    }
    return false;
  });

  const handlePlaySong = (song: Song) => {
    void playSong(song);
  };

  const handleAddToQueue = (song: Song) => {
    if (addToQueue(song, { isManual: true })) {
      toast.success(`Added "${song.title}" to queue`);
    }
  };

  const handleStartRadio = (song: Song) => {
    void startTuneXFlow(song, { startPlayback: true }).then((ok) => {
      if (ok) toast.success(`Starting TuneX Flow Radio from "${song.title}"`);
    });
  };

  return (
    <div className="space-y-8">
      {/* 1. Genre Constellation Bubbles */}
      <div className="rounded-[30px] border border-violet-500/20 bg-gradient-to-b from-[#080518]/90 via-[#050312]/95 to-[#02020a] p-6 sm:p-8 backdrop-blur-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cyan-400 mb-1">
              <Sparkles className="size-3.5" />
              <span>Genre Constellation</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-tx-heading">
              Your Acoustic Frequency Map
            </h2>
            <p className="text-xs sm:text-sm text-violet-300/60 mt-0.5">
              Interactive style bubbles sized by affinity. Tap any genre to reveal and stream matching tracks.
            </p>
          </div>

          {selectedGenre && (
            <button
              type="button"
              onClick={() => setSelectedGenre(null)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-950/40 px-3 py-1 text-xs text-violet-200 hover:text-tx-hover transition-colors"
            >
              <span>Clear Filter</span>
              <X className="size-3" />
            </button>
          )}
        </div>

        {/* Dynamic Bubble Cloud */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 p-4 rounded-2xl bg-[#04020e]/60 border border-violet-500/10">
          {genres.map((genre) => {
            const isSelected = selectedGenre === genre.name;
            const sizeScale =
              genre.weight >= 30 ? "text-base py-3 px-6" : genre.weight >= 15 ? "text-sm py-2.5 px-5" : "text-xs py-2 px-4";

            return (
              <motion.button
                key={genre.name}
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setSelectedArtist(null);
                  setSelectedGenre(isSelected ? null : genre.name);
                }}
                className={`relative rounded-full transition-all duration-300 font-bold tracking-wide flex items-center gap-2.5 shadow-lg ${sizeScale} ${
                  isSelected
                    ? "bg-gradient-to-r from-cyan-500 via-violet-500 to-fuchsia-500 text-tx-primary shadow-[0_0_25px_rgba(6,182,212,0.6)] border-2 border-cyan-300"
                    : "border border-violet-500/25 bg-white/[0.04] text-tx-metadata hover:border-cyan-400/50 hover:bg-white/[0.08]"
                }`}
              >
                <span>{genre.name}</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full ${
                    isSelected ? "bg-black/30 text-cyan-200" : "bg-violet-950/60 text-violet-300"
                  }`}
                >
                  {genre.weight}%
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* 2. Top Artist Affinity Grid */}
      <div className="rounded-[30px] border border-violet-500/20 bg-gradient-to-b from-[#080518]/90 via-[#050312]/95 to-[#02020a] p-6 sm:p-8 backdrop-blur-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-fuchsia-400 mb-1">
              <Users className="size-3.5" />
              <span>Artist Affinity Network</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-tx-heading">
              Top Artists Shaping Your DNA
            </h2>
            <p className="text-xs sm:text-sm text-violet-300/60 mt-0.5">
              Calculated from your verified likes, follows, and heavy rotation tracks.
            </p>
          </div>

          {selectedArtist && (
            <button
              type="button"
              onClick={() => setSelectedArtist(null)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-950/40 px-3 py-1 text-xs text-violet-200 hover:text-tx-hover transition-colors"
            >
              <span>Clear Artist Filter</span>
              <X className="size-3" />
            </button>
          )}
        </div>

        {/* Artist Cards Horizontal / Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {artists.map((artist) => {
            const isSelected = selectedArtist?.id === artist.id;
            return (
              <motion.div
                key={artist.id}
                whileHover={{ y: -4 }}
                onClick={() => {
                  setSelectedGenre(null);
                  setSelectedArtist(isSelected ? null : artist);
                }}
                className={`group cursor-pointer rounded-2xl border p-4 text-center transition-all duration-300 backdrop-blur-xl ${
                  isSelected
                    ? "border-cyan-400 bg-cyan-950/30 shadow-[0_0_25px_rgba(6,182,212,0.3)]"
                    : "border-violet-500/15 bg-white/[0.02] hover:border-violet-500/40 hover:bg-white/[0.05]"
                }`}
              >
                {/* Artist Photo */}
                <div className="relative mx-auto size-20 sm:size-24 rounded-full overflow-hidden border-2 border-violet-500/20 group-hover:border-cyan-400 transition-colors shadow-lg">
                  <MediaImage
                    src={artist.photoUrl}
                    alt={artist.name}
                    aspectRatio="square"
                    fallbackType="artist"
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {artist.isFollowed && (
                    <div className="absolute top-1 right-1 rounded-full bg-cyan-500 p-1 text-black shadow-md" title="Followed Artist">
                      <UserCheck className="size-2.5" />
                    </div>
                  )}
                </div>

                {/* Artist Info */}
                <h4 className="mt-3 text-sm font-bold text-tx-heading truncate px-1 group-hover:text-cyan-300 transition-colors">
                  {artist.name}
                </h4>

                <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] text-violet-300/70">
                  <span className="font-semibold text-cyan-400">{artist.affinityScore}%</span>
                  <span>affinity</span>
                </div>

                <div className="mt-2 text-[10px] text-violet-400/60 truncate">
                  {artist.genres.slice(0, 2).join(" • ") || "TuneX Artist"}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* 3. Filtered Matching Songs Drawer / Panel (when genre or artist selected) */}
      <AnimatePresence>
        {(selectedGenre || selectedArtist) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-[30px] border border-cyan-500/30 bg-gradient-to-b from-[#090724] to-[#040212] p-6 sm:p-8 backdrop-blur-2xl shadow-[0_0_40px_rgba(6,182,212,0.2)] overflow-hidden"
          >
            <div className="flex items-center justify-between pb-4 border-b border-violet-500/15 mb-4">
              <div className="flex items-center gap-3">
                <Disc3 className="size-5 text-cyan-400 animate-spin-slow" />
                <h3 className="text-lg font-bold text-tx-heading">
                  Matching Catalogue Tracks for{" "}
                  <span className="text-cyan-400">
                    {selectedArtist ? selectedArtist.name : selectedGenre}
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedGenre(null);
                  setSelectedArtist(null);
                }}
                className="rounded-full p-1.5 text-violet-400 hover:bg-white/10 hover:text-tx-hover transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            {matchingSongs.length === 0 ? (
              <div className="py-8 text-center text-violet-300/60 text-sm">
                No published tracks in the current catalogue specifically tagged with this selection.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {matchingSongs.map((song) => (
                  <div
                    key={song.id}
                    className="flex items-center gap-3 rounded-xl border border-violet-500/15 bg-white/[0.03] p-3 hover:border-cyan-400/40 hover:bg-white/[0.06] transition-all group"
                  >
                    <div className="relative size-12 rounded-lg overflow-hidden shrink-0 border border-violet-500/20">
                      <MediaImage
                        src={song.cover_url || song.image}
                        alt={song.title}
                        aspectRatio="square"
                        fallbackType="song"
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-tx-metadata truncate group-hover:text-cyan-300 transition-colors">
                        {song.title}
                      </div>
                      <div className="text-xs text-violet-300/70 truncate">
                        {song.artist}
                      </div>
                    </div>
                    {/* Controls */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handlePlaySong(song)}
                        className="rounded-lg p-2 bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500 hover:text-black transition-colors"
                        title="Play Track"
                      >
                        <Play className="size-3.5 fill-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddToQueue(song)}
                        className="rounded-lg p-2 text-violet-400 hover:bg-white/10 hover:text-tx-hover transition-colors"
                        title="Add to Queue"
                      >
                        <ListPlus className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartRadio(song)}
                        className="rounded-lg p-2 text-fuchsia-400 hover:bg-white/10 hover:text-tx-hover transition-colors"
                        title="Start Song Radio"
                      >
                        <Radio className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
