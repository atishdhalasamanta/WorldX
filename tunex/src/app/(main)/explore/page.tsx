"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";
import { motion } from "framer-motion";
import { Flame, Disc3, Grid2X2, ListMusic, Sparkles } from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { type Song } from "@/components/shared/SongCard";

import { Button } from "@/components/ui/button";
import { SongCard } from "@/components/shared/SongCard";
import { ArtistCard } from "@/components/shared/ArtistCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { MediaImage } from "@/components/media";

interface SectionData {
  id: string;
  title: string;
  description?: string;
  color?: string;
  items: Array<Record<string, unknown>>;
  type: string;
}

const GRID_FILTERS = ["All", "Songs", "Artists", "Albums"] as const;

function SectionHeader({ title, description, icon }: { title: string; description?: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between mb-5">
      <div>
        <div className="flex items-center gap-2.5 mb-1.5">
          <div className="grid size-8 place-items-center rounded-xl border border-cyan-500/20 bg-cyan-950/40 text-cyan-300">
            {icon || <Flame className="size-4" />}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-cyan-200 via-violet-200 to-indigo-200 bg-clip-text text-transparent">
            {title}
          </h2>
        </div>
        {description && (
          <p className="text-xs sm:text-sm text-cyan-300/50 font-normal">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function TrendingHero({ count, onRefresh }: { count: number; onRefresh: () => void; }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative rounded-[28px] border border-cyan-500/20 bg-gradient-to-br from-[#060b1c]/70 via-[#020510]/80 to-[#060b1c]/70 p-8 mb-8 overflow-hidden"
    >
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-80 h-80 bg-cyan-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "0.5s" }} />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-violet-500/5 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: "1.5s" }} />
      </div>

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Flame className="size-6 text-cyan-300 drop-shadow-[0_0_10px_rgba(6,182,212,0.5)]" />
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-cyan-50">
              Trending Now
            </h1>
          </div>
          <p className="text-sm text-cyan-200/60 max-w-xl leading-relaxed">
            The most played frequencies across the TuneX universe. Discover what&apos;s hot right now.
          </p>
          <p className="text-xs font-mono text-cyan-300/50">
            {count} {count === 1 ? "track" : "tracks"} trending
          </p>
        </div>

        <div className="flex gap-3 shrink-0">
          <Button
            onClick={onRefresh}
            variant="outline"
            className="border-cyan-500/20 text-cyan-100 hover:bg-cyan-950/40 rounded-full px-5"
          >
            Refresh
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

function TrendingTrackList({ songs, onPlaySong, mapSong }: {
  songs: Array<Record<string, unknown>>;
  onPlaySong: (song: Record<string, unknown>) => void;
  mapSong: (s: Record<string, unknown>) => Song;
}) {
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  return (
    <div className="space-y-2">
      {songs.map((song, index) => {
        const mapped = mapSong(song);
        const isCurrent = currentSong?.id === mapped.id && isPlaying;
        const artistName =
          (song as { artists?: Array<{ name: string }> }).artists?.[0]?.name ||
          mapped.artist ||
          "Unknown Artist";

        return (
          <motion.div
            key={song.id as string}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.02 }}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onPlaySong(song); }}
            className={cn(
              "group flex items-center gap-4 rounded-[20px] p-3 transition-all duration-200 cursor-pointer border",
              isCurrent
                ? "border-cyan-500/40 bg-gradient-to-r from-cyan-900/20 to-transparent shadow-[0_0_25px_rgba(6,182,212,0.15)]"
                : "border-cyan-500/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-cyan-500/20"
            )}
          >
            <div className="w-8 text-center shrink-0">
              <span
                className={cn(
                  "text-xs font-black",
                  index === 0
                    ? "text-cyan-300 drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]"
                    : index === 1
                      ? "text-cyan-300/80"
                      : index === 2
                        ? "text-cyan-300/60"
                        : "text-cyan-300/30"
                )}
              >
                {index + 1}
              </span>
            </div>

            <div className="relative aspect-square w-14 h-14 shrink-0 rounded-xl overflow-hidden border border-cyan-500/10">
              <MediaImage
                src={mapped.cover_url}
                alt={mapped.title}
                aspectRatio="custom"
                fallbackType="song"
                className="object-cover w-full h-full"
                sizes="56px"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>

            <div className="flex-1 min-w-0">
              <h3
                className={cn(
                  "text-sm font-semibold truncate transition-colors",
                  isCurrent ? "text-cyan-200" : "text-cyan-100 group-hover:text-cyan-200"
                )}
              >
                {mapped.title}
              </h3>
              <p
                className="text-xs text-cyan-300/50 truncate"
                title={artistName}
              >
                {artistName}
              </p>
            </div>

            {mapped.duration && (
              <span className="text-xs text-cyan-300/40 font-mono shrink-0">
                {Math.floor(mapped.duration / 60)}:{Math.floor(mapped.duration % 60).toString().padStart(2, "0")}
              </span>
            )}

            <div className="shrink-0">
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                onClick={(e) => { e.stopPropagation(); onPlaySong(song); }}
                className={cn(
                  "grid size-9 place-items-center rounded-full transition-all border",
                  isCurrent
                    ? "bg-cyan-500/25 text-cyan-300 border border-cyan-400/40 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                    : "border-transparent text-cyan-300/40 group-hover:text-cyan-300 group-hover:bg-cyan-500/10 hover:border-cyan-400/30"
                )}
                aria-label={`Play ${mapped.title}`}
              >
                {isCurrent ? "⏸" : "▶"}
              </motion.button>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function NoContentFallback() {
  return (
    <div className="mt-12">
      <EmptyState
        icon={Sparkles}
        title="No trending tracks"
        description="No tracks are trending right now. Check back soon for fresh frequencies."
        variant="fullscreen"
      />
    </div>
  );
}

export default function ExplorePage() {
  const { user } = useUser();
  const { playSong: requestPlaySong, playCollection: requestPlayCollection } = usePlaybackAccess();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sections, setSections] = useState<SectionData[]>([]);
  const [trendingSongs, setTrendingSongs] = useState<Array<Record<string, unknown>>>([]);
  const [newReleases, setNewReleases] = useState<Array<Record<string, unknown>>>([]);
  const [trendingArtists, setTrendingArtists] = useState<Array<Record<string, unknown>>>([]);
  const [hiddenGems, setHiddenGems] = useState<Array<Record<string, unknown>>>([]);
  const [genres, setGenres] = useState<Array<Record<string, unknown>>>([]);
  const [personalized, setPersonalized] = useState<Array<Record<string, unknown>>>([]);
  const [activeFilter, setActiveFilter] = useState("all");

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [sectionsRes, genresRes] = await Promise.all([
        fetch("/api/explore"),
        fetch("/api/explore/genres"),
      ]);

      if (sectionsRes.ok) {
        const data = await sectionsRes.json();
        const mapped = (data || []).map((s: Record<string, unknown>) => ({
          id: s.id as string,
          title: s.title as string,
          description: s.description as string | undefined,
          color: (s.color as string) || "#7c3aed",
          items: ((s.explore_section_songs as Array<{ songs: Record<string, unknown> }>) || []).map((ess) => ess.songs).filter(Boolean),
          type: (s.title as string).toLowerCase().replace(/\s+/g, "-"),
        }));
        setSections(mapped);
      }

      if (genresRes.ok) {
        setGenres(await genresRes.json());
      }
    } catch (e) {
      console.error("Explore fetch error:", e);
      setError(e instanceof Error ? e.message : "Failed to load explore data");
    }
  }, []);

  const fetchTrending = useCallback(async () => {
    try {
      const [songsRes, artistsRes] = await Promise.all([
        supabase.from("songs").select("*").eq("status", "active").eq("published", true).order("plays", { ascending: false }).limit(12),
        supabase.from("artists").select("*").eq("published", true).eq("is_active", true).eq("visibility", "public").order("is_featured", { ascending: false }).order("followers", { ascending: false }).limit(8),
      ]);

      if (songsRes.error) console.error("Songs fetch error:", songsRes.error);
      else if (songsRes.data) setTrendingSongs(songsRes.data);

      if (artistsRes.error) console.error("Artists fetch error:", artistsRes.error);
      else if (artistsRes.data) setTrendingArtists(artistsRes.data);
    } catch (e) {
      console.error("Trending fetch error:", e);
    }
  }, []);

  const fetchDiscover = useCallback(async () => {
    try {
      const [newRes, gemsRes] = await Promise.all([
        supabase.from("songs").select("*").eq("status", "active").eq("published", true).eq("is_new", true).order("created_at", { ascending: false }).limit(12),
        supabase.from("songs").select("*").eq("status", "active").eq("published", true).eq("is_discover", true).limit(8),
      ]);

      if (newRes.data) setNewReleases(newRes.data);
      if (gemsRes.data) setHiddenGems(gemsRes.data);
    } catch (e) {
      console.error("Discover fetch error:", e);
    }
  }, []);

  const fetchPersonalized = useCallback(async () => {
    if (!user) return;
    try {
      const [historyRes, favoritesRes] = await Promise.all([
        supabase.from("recently_played").select("song_id").eq("user_id", user.id).order("played_at", { ascending: false }).limit(10),
        supabase.from("favorites").select("song_id").eq("user_id", user.id).limit(10),
      ]);

      const songIds = [...(historyRes.data?.map((h: { song_id: string }) => h.song_id) || []), ...(favoritesRes.data?.map((f: { song_id: string }) => f.song_id) || [])];

      if (songIds.length > 0) {
        const { data: similarSongs } = await supabase.from("songs").select("*").in("id", songIds.slice(0, 10)).eq("status", "active");
        if (similarSongs) setPersonalized(similarSongs);
      }
    } catch (e) {
      console.error("Personalized fetch error:", e);
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      await Promise.all([fetchAll(), fetchTrending(), fetchDiscover(), fetchPersonalized()]);
      if (!cancelled) setLoading(false);
    }

    load();

    const channel = supabase
      .channel("explore-updates")
      .on("postgres_changes", { event: "*", schema: "public", table: "explore_sections" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "explore_section_songs" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "songs" }, fetchTrending)
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [fetchAll, fetchTrending, fetchDiscover, fetchPersonalized]);

  const mapSong = (s: Record<string, unknown>) => ({
    ...s,
    id: s.id as string,
    title: s.title as string,
    artist: s.artist as string,
    cover_url: s.cover_url as string,
    audio: s.audio_url as string,
    duration: s.duration as number,
    plays: (s.plays as number) || 0,
    has_video: (s.has_video as boolean) || false,
    has_lyrics: (s.has_lyrics as boolean) || false,
    genre: s.genre as string,
    mood: s.mood as string,
    album: s.album as string,
    is_featured: (s.is_featured as boolean) || false,
    is_trending: (s.is_trending as boolean) || false,
    is_new: (s.is_new as boolean) || false,
    is_discover: (s.is_discover as boolean) || false,
    image: (s.cover_url as string) || "/covers/default.png",
  });

  const handlePlayGenre = useCallback(async (genreName: string) => {
    const { data } = await supabase.from("songs").select("*").eq("status", "active").eq("published", true).ilike("genre", genreName).limit(30);
    if (data && data.length > 0) {
      const mapped = data.map(mapSong);
      requestPlayCollection(mapped, 0);
      toast.success(`Playing ${genreName}`);
    }
  }, [requestPlayCollection]);

  const handlePlayAllTrending = useCallback(() => {
    if (trendingSongs.length > 0) {
      const mapped = trendingSongs.map(mapSong);
      requestPlayCollection(mapped, 0);
      toast.success(`Playing ${trendingSongs.length} trending tracks`);
    }
  }, [trendingSongs, requestPlayCollection]);

  const refresh = () => {
    setLoading(true);
    Promise.all([fetchAll(), fetchTrending(), fetchDiscover(), fetchPersonalized()]).then(() => setLoading(false));
    toast.success("Discoveries refreshed");
  };

  if (loading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#090b18]">
        <div className="flex flex-col items-center gap-4">
          <div className="size-12 rounded-full border-2 border-cyan-500 border-t-transparent animate-spin" />
          <p className="text-sm text-cyan-300/70">Preparing your universe...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#090b18]">
        <div className="flex flex-col items-center gap-4 max-w-md text-center px-6">
          <div className="size-16 grid place-items-center rounded-full bg-cyan-500/10 text-cyan-500 text-2xl">!</div>
          <h2 className="text-xl font-bold text-cyan-100">Unable to load Explore</h2>
          <p className="text-sm text-cyan-200/60">{error}</p>
          <Button onClick={refresh} className="bg-gradient-to-r from-cyan-600 to-violet-600">Try Again</Button>
        </div>
      </div>
    );
  }

  const renderSongGrid = (songs: Array<Record<string, unknown>>) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4">
      {songs.map((song, i) => (
        <SongCard
          key={song.id as string}
          song={mapSong(song)}
          index={i}
          onPlay={() => { requestPlaySong(mapSong(song)); }}
        />
      ))}
    </div>
  );

  const renderHorizontalSongs = (songs: Array<Record<string, unknown>>) => (
    <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hidden snap-x snap-mandatory">
      {songs.map((song, i) => (
        <div key={song.id as string} className="snap-start shrink-0 w-[200px]">
          <SongCard song={mapSong(song)} index={i} onPlay={() => requestPlaySong(mapSong(song))} />
        </div>
      ))}
    </div>
  );

  return (
    <div className="relative min-h-full bg-[#090b18] text-cyan-50">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      <div className="relative z-10 px-4 sm:px-6 lg:px-8 pt-8 pb-32">
        <TrendingHero count={trendingSongs.length} onRefresh={handlePlayAllTrending} />

        {/* Relocated Special Explore Categories */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <Link
            href="/discover"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cyan-500/20 bg-cyan-950/30 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-400/40 transition-all shadow-[0_0_10px_rgba(6,182,212,0.15)]"
          >
            <Sparkles className="size-3.5 text-cyan-400" />
            <span>Genres & Moods</span>
          </Link>
          <Link
            href="/release-radar"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-violet-500/20 bg-violet-950/30 text-xs font-semibold text-violet-300 hover:bg-violet-500/20 hover:border-violet-400/40 transition-all shadow-[0_0_10px_rgba(139,92,246,0.15)]"
          >
            <Flame className="size-3.5 text-violet-400" />
            <span>New Releases</span>
          </Link>
          <Link
            href="/movies"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-500/20 bg-indigo-950/30 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 hover:border-indigo-400/40 transition-all shadow-[0_0_10px_rgba(99,102,241,0.15)]"
          >
            <Disc3 className="size-3.5 text-indigo-400" />
            <span>Soundtracks</span>
          </Link>
          <Link
            href="/music-dna"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-pink-500/20 bg-pink-950/30 text-xs font-semibold text-pink-300 hover:bg-pink-500/20 hover:border-pink-400/40 transition-all shadow-[0_0_10px_rgba(236,72,153,0.15)]"
          >
            <Sparkles className="size-3.5 text-pink-400" />
            <span>Music DNA</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-1 scrollbar-hidden">
          {GRID_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f.toLowerCase())}
              className={cn(
                "px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap border",
                activeFilter === f.toLowerCase()
                  ? "bg-gradient-to-r from-cyan-500/20 to-indigo-600/15 border-cyan-400/50 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                  : "border-cyan-500/10 text-cyan-300/60 hover:border-cyan-500/30 hover:bg-cyan-950/40 hover:text-cyan-200"
              )}
            >
              {f === "All" && <Grid2X2 className="inline size-3.5 mr-1.5" />}
              {f}
            </button>
          ))}
        </div>

        <div className="space-y-12">
          {trendingSongs.length > 0 && (activeFilter === "all" || activeFilter === "songs") && (
            <section>
              <SectionHeader
                title="Trending Tracks"
                description="Most streamed frequencies today"
                icon={<Flame className="size-4 text-cyan-400" />}
              />
              <TrendingTrackList songs={trendingSongs} onPlaySong={(song) => requestPlaySong(mapSong(song))} mapSong={mapSong} />
            </section>
          )}

          {newReleases.length > 0 && (activeFilter === "all" || activeFilter === "songs") && (
            <section>
              <SectionHeader
                title="New Releases"
                description="Recently added master tracks"
                icon={<Disc3 className="size-4 text-cyan-400" />}
              />
              {renderHorizontalSongs(newReleases)}
            </section>
          )}

          {hiddenGems.length > 0 && (activeFilter === "all" || activeFilter === "songs") && (
            <section>
              <SectionHeader
                title="Hidden Gems"
                description="Underrated tracks worth your attention"
                icon={<Sparkles className="size-4 text-cyan-400" />}
              />
              {renderHorizontalSongs(hiddenGems)}
            </section>
          )}

          {personalized.length > 0 && (activeFilter === "all" || activeFilter === "songs") && (
            <section>
              <SectionHeader
                title="Made For You"
                description="Based on your listening history"
                icon={<ListMusic className="size-4 text-cyan-400" />}
              />
              {renderSongGrid(personalized)}
            </section>
          )}

          {trendingArtists.length > 0 && (activeFilter === "all" || activeFilter === "artists") && (
            <section>
              <SectionHeader
                title="Trending Artists"
                description="The creators shaping the soundscape"
                icon={<Disc3 className="size-4 text-cyan-400" />}
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4">
                {trendingArtists.map((artist, i) => (
                  <ArtistCard
                    key={artist.id as string}
                    artist={{
                      id: artist.id as string,
                      name: (artist.name as string) || "Unknown Artist",
                      image: (artist.photo_url as string) || null,
                      followers: (artist.followers as number) || 0,
                      is_verified: (artist.is_verified as boolean) || false,
                    }}
                    index={i}
                  />
                ))}
              </div>
            </section>
          )}

          {sections.map((section) => (
            <section key={section.id}>
              <SectionHeader title={section.title} description={section.description} icon={null} />
              {section.items.length > 0 ? renderSongGrid(section.items) : (
                <div className="text-center py-8 text-cyan-300/40 text-sm">No content yet</div>
              )}
            </section>
          ))}

          {genres.length > 0 && (activeFilter === "all" || activeFilter === "songs") && (
            <section>
              <SectionHeader
                title="Genres"
                description="Explore by musical genre"
                icon={<Disc3 className="size-4 text-cyan-400" />}
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
                {genres.map((genre) => (
                  <button
                    key={genre.id as string}
                    onClick={() => handlePlayGenre(genre.name as string)}
                    className="group relative overflow-hidden rounded-2xl border border-cyan-500/15 bg-[#060a1a]/70 p-4 text-left transition-all hover:border-cyan-400/30 hover:shadow-[0_0_25px_rgba(6,182,212,0.12)]"
                  >
                    <div className="relative z-10">
                      <div className="text-3xl mb-2">{(genre.icon as string) || "🎵"}</div>
                      <p className="text-sm font-bold text-cyan-100 group-hover:text-cyan-200 transition-colors">{genre.name as string}</p>
                      <p className="text-xs text-cyan-300/50">{genre.song_count as number} tracks</p>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-30 transition-opacity" style={{ background: `linear-gradient(135deg, ${genre.gradient_from as string}, ${genre.gradient_to as string})` }} />
                  </button>
                ))}
              </div>
            </section>
          )}

          {(activeFilter === "all" || activeFilter === "artists") && !trendingArtists.length && !sections.some(s => s.type === "artists") && (
            <NoContentFallback />
          )}
        </div>
      </div>
    </div>
  );
}
