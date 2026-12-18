"use client";

import { memo, useCallback } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { Sparkles, Clock, Flame, Radio, Play, Disc3, Users, Compass } from "lucide-react";
import { toast } from "sonner";
import { SongCard, type Song } from "@/components/shared/SongCard";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import type { DailyMixItem } from "@/app/actions/discover";

interface FeaturedSectionsProps {
  featuredSongs: Song[];
  trendingSongs: Song[];
  newReleases: Song[];
  newMusicRadar?: Song[];
  dailyMixes?: DailyMixItem[];
  discoverWeekly?: Song[];
  trendingArtists?: Array<{ id: string; name: string; slug?: string; photo_url?: string; monthly_listeners?: number }>;
  popularAlbums?: Array<{ id: string; title: string; cover_url?: string; artist_name?: string }>;
  currentMood?: string;
}

export const FeaturedSections = memo(function FeaturedSections({
  featuredSongs,
  trendingSongs,
  newReleases,
  newMusicRadar = [],
  dailyMixes = [],
  discoverWeekly = [],
  trendingArtists = [],
  popularAlbums = [],
  currentMood,
}: FeaturedSectionsProps) {
  const {
    playSong,
    playCollection,
    addToQueue,
    addToQueueNext,
  } = usePlaybackAccess();

  const handlePlay = useCallback(
    (song: Song) => {
      void playSong(mapDbSongToPlayer(song), { openFullScreen: false });
    },
    [playSong]
  );

  const handleAddToQueue = useCallback(
    (song: Song) => {
      if (addToQueue(mapDbSongToPlayer(song))) {
        toast.success(`Added "${song.title}" to queue`);
      }
    },
    [addToQueue]
  );

  const handleAddToQueueNext = useCallback(
    (song: Song) => {
      if (addToQueueNext(mapDbSongToPlayer(song))) {
        toast.success(`"${song.title}" will play next`);
      }
    },
    [addToQueueNext]
  );

  const handlePlayMix = useCallback(
    (mix: DailyMixItem) => {
      if (!mix.songs.length) return;
      const playerSongs = mix.songs.map(mapDbSongToPlayer);
      void playCollection(playerSongs, 0).then((ok) => {
        if (ok) toast.success(`Playing ${mix.title}`);
      });
    },
    [playCollection]
  );

  const handlePlayWeekly = useCallback(() => {
    if (!discoverWeekly.length) return;
    const playerSongs = discoverWeekly.map(mapDbSongToPlayer);
    void playCollection(playerSongs, 0).then((ok) => {
      if (ok) toast.success("Playing your Discover Weekly transmission");
    });
  }, [discoverWeekly, playCollection]);

  // If a mood filter is active, do not render generic featured sections to avoid duplicate or off-mood songs
  if (currentMood && currentMood.trim() !== "" && currentMood.toLowerCase() !== "all") {
    return null;
  }

  return (
    <div className="space-y-12 mb-12">
      {/* 1. Discover Weekly Personalized Showcase */}
      {discoverWeekly.length > 0 && (
        <section
          aria-label="Discover Weekly"
          className="relative overflow-hidden rounded-3xl border border-cyan-500/25 bg-gradient-to-r from-cyan-950/40 via-violet-950/30 to-[#030712]/60 p-6 sm:p-8 backdrop-blur-xl shadow-[0_0_35px_rgba(6,182,212,0.1)]"
        >
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-xs font-mono font-semibold text-cyan-300">
                <Sparkles className="size-3.5 text-cyan-400" />
                <span>Personalized Transmission</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-tx-heading">
                Discover Weekly
              </h2>
              <p className="text-sm text-cyan-200/70">
                Crafted from your genuine listening flow, favorite artists, and emerging frequencies. Refreshed weekly with non-repeating sonic gems.
              </p>
              <div className="pt-2 flex items-center gap-3">
                <button
                  onClick={handlePlayWeekly}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-cyan-500 text-black font-bold text-sm hover:bg-cyan-400 hover:shadow-[0_0_20px_rgba(6,182,212,0.5)] transition-all"
                >
                  <Play className="size-4 fill-current" />
                  <span>Stream All ({discoverWeekly.length})</span>
                </button>
              </div>
            </div>

            {/* Quick mini-track showcase */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {discoverWeekly.slice(0, 3).map((song) => (
                <div
                  key={song.id}
                  onClick={() => handlePlay(song)}
                  className="group relative cursor-pointer overflow-hidden rounded-2xl border border-cyan-500/15 bg-black/40 p-2.5 transition-all hover:border-cyan-400/40 hover:bg-black/60"
                >
                  <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-2">
                    <SafeImage
                      src={song.cover_url || "/images/default-album.png"}
                      alt={song.title}
                      fill
                      className="object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Play className="size-6 text-cyan-300 fill-current" />
                    </div>
                  </div>
                  <p className="truncate text-xs font-bold text-tx-metadata group-hover:text-cyan-300">
                    {song.title}
                  </p>
                  <p className="truncate text-[11px] text-cyan-200/60">
                    {song.artist}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2. Daily Mixes Shelf */}
      {dailyMixes.length > 0 && (
        <section aria-label="Daily Mixes">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 place-items-center rounded-xl border border-violet-500/25 bg-violet-950/40 text-violet-300">
              <Radio className="size-4" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-tx-heading">
                Daily Mix Frequencies
              </h2>
              <p className="text-xs text-violet-200/60 font-normal">
                Curated bundles tailored to distinct genres and moods
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {dailyMixes.map((mix) => (
              <div
                key={mix.id}
                className="group relative overflow-hidden rounded-2xl border border-violet-500/20 bg-gradient-to-b from-white/[0.04] to-black/40 p-4 transition-all hover:border-violet-400/40 hover:shadow-[0_0_25px_rgba(139,92,246,0.15)] flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden mb-3 border border-white/5">
                    <SafeImage
                      src={mix.coverUrl || "/images/default-album.png"}
                      alt={mix.title}
                      fill
                      className="object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <button
                      onClick={() => handlePlayMix(mix)}
                      className="absolute bottom-2.5 right-2.5 size-10 rounded-full bg-violet-500 text-tx-primary grid place-items-center shadow-lg hover:bg-violet-400 hover:scale-110 transition-all"
                      aria-label={`Play ${mix.title}`}
                    >
                      <Play className="size-4 fill-current ml-0.5" />
                    </button>
                    <div className="absolute bottom-2 left-2.5">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/60 text-violet-200 font-semibold border border-violet-500/30">
                        {mix.songs.length} Tracks
                      </span>
                    </div>
                  </div>

                  <h3 className="font-bold text-base text-tx-heading group-hover:text-violet-300 transition-colors">
                    {mix.title}
                  </h3>
                  <p className="text-xs text-violet-200/60 line-clamp-1 mt-0.5">
                    {mix.subtitle}
                  </p>
                  <p className="text-[11px] text-zinc-400 line-clamp-2 mt-1.5">
                    {mix.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-white/5">
                  {mix.genres.slice(0, 3).map((g) => (
                    <span
                      key={g}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. New Music Radar Shelf */}
      {newMusicRadar.length > 0 && (
        <section aria-label="New Music Radar">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 place-items-center rounded-xl border border-cyan-500/25 bg-cyan-950/40 text-cyan-300">
              <Compass className="size-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-tx-heading">
                New Music Radar
              </h2>
              <p className="text-xs text-cyan-200/60 font-normal">
                Directly from studio releases — fresh additions to TuneX
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4 md:gap-5">
            {newMusicRadar.map((song, index) => (
              <SongCard
                key={song.id}
                song={song}
                index={index}
                onPlay={handlePlay}
                onAddToQueue={handleAddToQueue}
                onAddToQueueNext={handleAddToQueueNext}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4. Spotlight Shelf */}
      {featuredSongs.length > 0 && (
        <section aria-label="Spotlight Songs">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 place-items-center rounded-xl border border-cyan-500/25 bg-cyan-950/40 text-cyan-300">
              <Sparkles className="size-4" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-tx-heading">
                Spotlight Transmissions
              </h2>
              <p className="text-xs text-cyan-200/60 font-normal">
                Curated highlights from the TuneX soundscape
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4 md:gap-5">
            {featuredSongs.map((song, index) => (
              <SongCard
                key={song.id}
                song={song}
                index={index}
                onPlay={handlePlay}
                onAddToQueue={handleAddToQueue}
                onAddToQueueNext={handleAddToQueueNext}
              />
            ))}
          </div>
        </section>
      )}

      {/* 5. Trending Shelf */}
      {trendingSongs.length > 0 && (
        <section aria-label="Trending Frequencies">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 place-items-center rounded-xl border border-violet-500/25 bg-violet-950/40 text-violet-300">
              <Flame className="size-4 text-violet-400" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-tx-heading">
                Trending Frequencies
              </h2>
              <p className="text-xs text-violet-200/60 font-normal">
                Most streamed signals across the community
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4 md:gap-5">
            {trendingSongs.map((song, index) => (
              <SongCard
                key={song.id}
                song={song}
                index={index}
                onPlay={handlePlay}
                onAddToQueue={handleAddToQueue}
                onAddToQueueNext={handleAddToQueueNext}
              />
            ))}
          </div>
        </section>
      )}

      {/* 6. Trending Artists Shelf */}
      {trendingArtists.length > 0 && (
        <section aria-label="Trending Artists">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 place-items-center rounded-xl border border-pink-500/25 bg-pink-950/40 text-pink-300">
              <Users className="size-4 text-pink-400" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-tx-heading">
                Trending Artists
              </h2>
              <p className="text-xs text-pink-200/60 font-normal">
                Voices and producers gaining velocity this week
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
            {trendingArtists.map((artist) => (
              <Link
                key={artist.id}
                href={`/artist/${artist.slug || artist.id}`}
                className="group flex flex-col items-center text-center p-3 rounded-2xl hover:bg-white/[0.04] transition-all"
              >
                <div className="relative size-20 sm:size-24 rounded-full overflow-hidden mb-2.5 border-2 border-pink-500/20 group-hover:border-pink-400 group-hover:shadow-[0_0_15px_rgba(244,63,94,0.3)] transition-all">
                  <SafeImage
                    src={artist.photo_url || "/images/default-avatar.png"}
                    alt={artist.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <p className="truncate w-full text-xs font-bold text-tx-metadata group-hover:text-pink-300 transition-colors">
                  {artist.name}
                </p>
                <p className="text-[10px] text-zinc-400">Artist</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 7. Popular Albums Shelf */}
      {popularAlbums.length > 0 && (
        <section aria-label="Popular Albums">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 place-items-center rounded-xl border border-indigo-500/25 bg-indigo-950/40 text-indigo-300">
              <Disc3 className="size-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-tx-heading">
                Popular Albums
              </h2>
              <p className="text-xs text-indigo-200/60 font-normal">
                Full-length conceptual records and collections
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {popularAlbums.map((album) => (
              <Link
                key={album.id}
                href={`/albums/${album.id}`}
                className="group block p-3 rounded-2xl hover:bg-white/[0.04] transition-all"
              >
                <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-2 border border-white/10 group-hover:border-indigo-400/40 transition-all">
                  <SafeImage
                    src={album.cover_url || "/images/default-album.png"}
                    alt={album.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <p className="truncate text-xs font-bold text-tx-metadata group-hover:text-indigo-300 transition-colors">
                  {album.title}
                </p>
                <p className="truncate text-[11px] text-zinc-400">
                  {album.artist_name || "Album"}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 8. Fresh Releases Shelf */}
      {newReleases.length > 0 && (
        <section aria-label="Fresh Releases">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 place-items-center rounded-xl border border-teal-500/25 bg-teal-950/40 text-teal-300">
              <Clock className="size-4 text-teal-400" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-tx-heading">
                Fresh Signals
              </h2>
              <p className="text-xs text-teal-200/60 font-normal">
                Recently added master tracks
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4 md:gap-5">
            {newReleases.map((song, index) => (
              <SongCard
                key={song.id}
                song={song}
                index={index}
                onPlay={handlePlay}
                onAddToQueue={handleAddToQueue}
                onAddToQueueNext={handleAddToQueueNext}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
});
