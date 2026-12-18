"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { SongCard } from "@/components/shared/SongCard";
import { ArtistCard } from "@/components/shared/ArtistCard";


const FILTERS = ["Songs", "Artists", "Albums", "Movies", "Videos", "Playlists"];

interface SectionData {
  id: string;
  title: string;
  description?: string;
  color?: string;
  items: Array<Record<string, unknown>>;
  type: string;
}

export default function ExplorePage() {
  const { user } = useUser();
  const { addToQueue: _addToQueue } = usePlayerStore();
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
      const [songsRes, artistsRes, moviesRes, playlistsRes] = await Promise.all([
        supabase.from("songs").select("*").eq("status", "active").eq("published", true).order("plays", { ascending: false }).limit(12),
        supabase.from("artists").select("*").eq("published", true).eq("is_active", true).eq("visibility", "public").order("is_featured", { ascending: false }).order("followers", { ascending: false }).limit(8),
        supabase.from("movies").select("*").eq("is_active", true).order("release_year", { ascending: false }).limit(6),
        supabase.from("playlists").select("*").eq("is_active", true).order("is_featured", { ascending: false }).limit(8),
      ]);

      if (songsRes.error) console.error("Songs fetch error:", songsRes.error);
      else if (songsRes.data) setTrendingSongs(songsRes.data);

      if (artistsRes.error) console.error("Artists fetch error:", artistsRes.error);
      else if (artistsRes.data) setTrendingArtists(artistsRes.data);

      if (moviesRes.error) console.error("Movies fetch error:", moviesRes.error);
      if (playlistsRes.error) console.error("Playlists fetch error:", playlistsRes.error);
    } catch (e) {
      console.error("Trending fetch error:", e);
    }
  }, []);

  const fetchDiscover = useCallback(async () => {
    try {
      const [newRes, gemsRes] = await Promise.all([
        supabase.from("songs").select("*").eq("status", "active").eq("published", true).eq("is_new", true).order("created_at", { ascending: false }).limit(12),
        supabase.from("songs").select("*").eq("status", "active").eq("published", true).eq("is_discover", true).limit(8),
        supabase.from("songs").select("*").eq("status", "active").eq("published", true).order("created_at", { ascending: false }).limit(12),
        supabase.from("songs").select("*").eq("status", "active").eq("published", true).order("plays", { ascending: false }).limit(12),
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
        supabase.from("artist_follows").select("artist_id").eq("user_id", user.id).limit(10),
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

  const refresh = () => {
    setLoading(true);
    Promise.all([fetchAll(), fetchTrending(), fetchDiscover(), fetchPersonalized()]).then(() => setLoading(false));
    toast.success("Discoveries refreshed");
  };

  if (loading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#090b18]">
        <div className="flex flex-col items-center gap-4">
          <div className="size-12 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
          <p className="text-sm text-violet-300/70">Preparing your universe...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#090b18]">
        <div className="flex flex-col items-center gap-4 max-w-md text-center px-6">
          <div className="size-16 grid place-items-center rounded-full bg-cyan-500/10 text-cyan-500 text-2xl">!</div>
          <h2 className="text-xl font-bold text-tx-heading">Unable to load Explore</h2>
          <p className="text-sm text-violet-300/70">{error}</p>
          <Button onClick={refresh} className="bg-gradient-to-r from-cyan-600 to-violet-600">Try Again</Button>
        </div>
      </div>
    );
  }

  const renderSongGrid = (songs: Array<Record<string, unknown>>) => (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {songs.map((song, i) => (
         <SongCard key={song.id as string} song={mapSong(song)} index={i} onPlay={() => { requestPlaySong(mapSong(song)); }} />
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
    <div className="relative min-h-full bg-[#090b18]">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      <div className="relative z-10 px-4 sm:px-6 lg:px-8 pt-8 pb-24">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-tx-heading tracking-tight">Explore</h1>
            <p className="text-sm text-violet-300/50 mt-1">Discover your next obsession</p>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={refresh} variant="outline" className="border-violet-500/20 text-tx-heading hover:bg-violet-950/40 rounded-xl">
              Refresh Discoveries
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 scrollbar-hidden">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setActiveFilter(f.toLowerCase().replace("s", ""))} className={cn("px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap", activeFilter === f.toLowerCase().replace("s", "") ? "bg-violet-500/20 text-violet-300 border border-violet-500/30" : "border border-transparent text-violet-300/70 hover:border-violet-500/20 hover:bg-violet-950/40")}>
              {f}
            </button>
          ))}
        </div>

        <div className="space-y-12">
          {sections.map((section) => (
            <section key={section.id}>
              <div className="flex items-center gap-3 mb-4">
                <div className="size-10 rounded-xl flex items-center justify-center text-tx-heading">
                  <span className="text-lg">{section.title.charAt(0)}</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-tx-heading">{section.title}</h2>
                  {section.description && <p className="text-xs text-violet-300/50">{section.description}</p>}
                </div>
              </div>
              {section.items.length > 0 ? renderSongGrid(section.items) : (
                <div className="text-center py-8 text-violet-300/50 text-sm">No content yet</div>
              )}
            </section>
          ))}

          {trendingSongs.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-tx-heading mb-4">Trending Songs</h2>
              {renderHorizontalSongs(trendingSongs)}
            </section>
          )}

          {trendingArtists.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-tx-heading mb-4">Trending Artists</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
                {trendingArtists.map((artist, i) => (
                  <ArtistCard key={artist.id as string} artist={{
                    id: artist.id as string,
                    name: (artist.name as string) || "Unknown Artist",
                    image: (artist.photo_url as string) || null,
                    followers: (artist.followers as number) || 0,
                    is_verified: (artist.is_verified as boolean) || false,
                  }} index={i} />
                ))}
              </div>
            </section>
          )}

          {newReleases.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-tx-heading mb-4">New Releases</h2>
              {renderSongGrid(newReleases)}
            </section>
          )}

          {hiddenGems.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-tx-heading mb-4">Hidden Gems</h2>
              {renderSongGrid(hiddenGems)}
            </section>
          )}

          {genres.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-tx-heading mb-4">Genres</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {genres.map((genre) => (
                  <button key={genre.id as string} onClick={() => handlePlayGenre(genre.name as string)} className="group relative overflow-hidden rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] p-4 text-left transition-all hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.06]">
                    <div className="relative z-10">
                      <div className="text-2xl mb-2">{(genre.icon as string) || "🎵"}</div>
                      <p className="text-sm font-bold text-tx-heading">{genre.name as string}</p>
                      <p className="text-xs text-violet-300/50">{genre.song_count as number} tracks</p>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-20 transition-opacity" style={{ background: `linear-gradient(135deg, ${genre.gradient_from as string}, ${genre.gradient_to as string})` }} />
                  </button>
                ))}
              </div>
            </section>
          )}

          {personalized.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-tx-heading mb-4">Made For You</h2>
              {renderSongGrid(personalized)}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
