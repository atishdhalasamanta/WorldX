"use client";

import { useState, useEffect, useMemo, useCallback, useRef, memo } from "react";
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import {
  Search,
  X,
  Sparkles,
  Mic2,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
  BadgeCheck,
  ChevronDown,
  Disc3,
  Headphones,
  ArrowLeft,
  Play,
  Gauge,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { isAllowedImageSrc } from "@/lib/image-hosts";

type SortKey =
  | "popular"
  | "az"
  | "za"
  | "newest"
  | "most-songs";

interface Artist {
  id: string;
  name: string;
  slug: string | null;
  display_name: string | null;
  photo_url: string | null;
  bio: string | null;
  country: string | null;
  genres: string[] | null;
  followers: number | null;
  is_featured: boolean | null;
  is_verified: boolean | null;
  created_at?: string;
  active_songs_count: number;
  total_plays: number;
  total_likes: number;
  total_favorites: number;
  total_follows: number;
  popularity_score: number;
}

interface SongAgg {
  artist_id: string;
  song_count: number;
  total_plays: number;
  latest_created_at: string | null;
}

function useDebounce<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState<T>(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

function formatCount(value: number | null | undefined): string {
  const v = Number(value || 0);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return `${v}`;
}

function getInitials(name: string | null | undefined): string {
  const safe = (name || "").trim();
  if (!safe) return "A";
  const parts = safe.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
}

function getArtistHref(artist: Artist): string {
  if (artist.slug && artist.slug.trim()) {
    return `/artists/${artist.slug}`;
  }
  return `/artists/${artist.id}`;
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "popular", label: "Most Popular" },
  { value: "az", label: "A – Z" },
  { value: "za", label: "Z – A" },
  { value: "newest", label: "Recently Added" },
  { value: "most-songs", label: "Most Songs" },
];

const PAGE_SIZE = 60;

const FALLBACK_PALETTES = [
  ["#06b6d4", "#3b82f6"],
  ["#3b82f6", "#8b5cf6"],
  ["#06b6d4", "#22d3ee"],
  ["#d946ef", "#06b6d4"],
  ["#8b5cf6", "#d946ef"],
  ["#0ea5e9", "#a855f7"],
  ["#6366f1", "#06b6d4"],
  ["#14b8a6", "#3b82f6"],
];

function getFallbackGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const idx = Math.abs(hash) % FALLBACK_PALETTES.length;
  const [a, b] = FALLBACK_PALETTES[idx];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

const ArtistImage = memo(function ArtistImage({
  src,
  alt,
  name,
}: {
  src: string | null | undefined;
  alt: string;
  name: string;
}) {
   const gradient = getFallbackGradient(name);
   if (!src || !isAllowedImageSrc(src)) {
    return (
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ background: gradient }}
        aria-hidden="true"
      >
        <span className="text-2xl md:text-3xl font-bold text-tx-primary tracking-wide">
          {getInitials(name)}
        </span>
      </div>
    );
  }

  return (
    <SafeImage
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
      className="object-cover"
      loading="lazy"
    />
  );
});

const ArtistNode = memo(function ArtistNode({
  artist,
  index,
}: {
  artist: Artist;
  index: number;
}) {
  const href = getArtistHref(artist);
  const songCount = artist.active_songs_count ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.025, 0.5) }}
      className="group relative flex flex-col items-center text-center"
    >
      <Link
        href={href}
        className="focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090b18] rounded-2xl"
        aria-label={`View ${artist.name} artist page`}
      >
        <div className="relative w-[140px] h-[140px] sm:w-[160px] sm:h-[160px] md:w-[180px] md:h-[180px]">
          {/* ambient glow */}
          <div
            className="absolute -inset-4 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle, rgba(6,182,212,0.25) 0%, rgba(6,182,212,0) 65%)",
              filter: "blur(18px)",
            }}
            aria-hidden="true"
          />

          {/* glass card */}
          <div
            className="absolute inset-0 rounded-2xl overflow-hidden bg-black/40 border border-white/[0.06] group-hover:border-cyan-400/30 transition-all duration-300"
            style={{
              boxShadow:
                "0 0 0 1px rgba(255,255,255,0.03) inset, 0 20px 50px -20px rgba(6,182,212,0.25)",
            }}
          >
            <ArtistImage
              src={artist.photo_url}
              alt={`${artist.name} portrait`}
              name={artist.name}
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              aria-hidden="true"
            />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0 pointer-events-none">
              <div className="flex items-center gap-1.5 rounded-full bg-black/60 backdrop-blur-xl border border-cyan-300/30 px-4 py-2 text-[11px] font-semibold text-cyan-50 tracking-wide">
                <Play className="w-3 h-3 fill-current" />
                Explore
                <ArrowUpRight className="w-3 h-3" />
              </div>
            </div>
          </div>
        </div>
      </Link>

      <div className="mt-4 w-full max-w-[180px]">
        <div className="flex items-center justify-center gap-1.5 min-h-[22px]">
          <h3 className="truncate text-sm md:text-base font-semibold text-cyan-50 group-hover:text-cyan-100 transition-colors">
            {artist.display_name || artist.name}
          </h3>
          {artist.is_verified && (
            <BadgeCheck className="w-3.5 h-3.5 shrink-0 text-amber-300" aria-label="Verified artist" />
          )}
        </div>
        <p className="mt-1 text-[11px] md:text-xs text-cyan-100/50 group-hover:text-cyan-100/70 transition-colors">
          {songCount} {songCount === 1 ? "song" : "songs"}
        </p>
      </div>
    </motion.div>
  );
});

const FeaturedTile = memo(function FeaturedTile({
  artist,
  index,
}: {
  artist: Artist;
  index: number;
}) {
  const href = getArtistHref(artist);
  const songCount = artist.active_songs_count ?? 0;
  const primaryGenre = artist.genres?.[0] ?? "Artist";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1 + index * 0.08 }}
      className="snap-start shrink-0 w-[280px] sm:w-[320px] md:w-[360px]"
    >
      <Link
        href={href}
        className="group block relative aspect-[4/5] rounded-3xl overflow-hidden border border-cyan-500/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
        aria-label={`Explore ${artist.name} in the spotlight`}
        style={{
          boxShadow:
            "0 30px 60px -30px rgba(6,182,212,0.3), 0 0 0 1px rgba(255,255,255,0.03) inset",
        }}
      >
        <div className="absolute inset-0">
          <ArtistImage
            src={artist.photo_url}
            alt={`${artist.name} spotlight`}
            name={artist.name}
          />
        </div>

        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              "linear-gradient(180deg, rgba(2,3,10,0.0) 20%, rgba(2,3,10,0.5) 50%, rgba(2,3,10,0.95) 100%)",
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{
            background:
              "linear-gradient(180deg, rgba(6,182,212,0.12) 0%, rgba(2,3,10,0.95) 100%)",
          }}
          aria-hidden="true"
        />

        <div className="absolute top-4 left-4 flex items-center gap-1.5 rounded-full bg-black/50 backdrop-blur-xl border border-cyan-300/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-100">
          <Sparkles className="w-3 h-3 text-amber-300" />
          Spotlight
        </div>

        {artist.is_verified && (
          <div className="absolute top-4 right-4 inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-400/90 text-amber-950 shadow-lg">
            <BadgeCheck className="w-4 h-4" />
          </div>
        )}

        <div
          className="absolute -inset-px rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
          style={{
            background:
              "linear-gradient(135deg, rgba(6,182,212,0.6), rgba(59,130,246,0.35) 50%, rgba(139,92,246,0.35))",
            WebkitMask:
              "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
            padding: "1px",
          }}
          aria-hidden="true"
        />

        <div className="absolute inset-x-0 bottom-0 p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-cyan-200/80 mb-1.5">
            {primaryGenre}
          </p>
          <h3 className="text-2xl font-bold text-cyan-50 leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
            {artist.display_name || artist.name}
          </h3>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-xs text-cyan-100/70">
              {songCount} {songCount === 1 ? "song" : "songs"} • {formatCount(artist.total_plays)} plays
            </p>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-cyan-100 opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all duration-300">
              Explore
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
});

function ArtistUniverseSkeleton() {
  return (
    <div className="space-y-12" aria-hidden="true">
      <div className="space-y-4">
        <div className="h-3 w-32 rounded-full bg-gradient-to-r from-cyan-500/10 via-cyan-400/15 to-cyan-500/10 animate-pulse" />
        <div className="h-12 w-80 max-w-full rounded-2xl bg-gradient-to-r from-cyan-500/8 via-cyan-400/12 to-cyan-500/8 animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded-full bg-cyan-500/8 animate-pulse" />
      </div>

      <div className="h-12 w-full rounded-2xl border border-cyan-500/10 bg-cyan-500/5 animate-pulse" />

      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="snap-start shrink-0 w-[280px] sm:w-[320px] md:w-[360px] aspect-[4/5] rounded-3xl bg-gradient-to-br from-cyan-950/30 via-blue-900/15 to-black/30 border border-cyan-500/10 animate-pulse"
          />
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-10">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center">
            <div className="w-[140px] h-[140px] sm:w-[160px] sm:h-[160px] md:w-[180px] md:h-[180px] rounded-2xl bg-gradient-to-br from-cyan-950/30 via-blue-900/15 to-black/20 border border-cyan-500/10 animate-pulse" />
            <div className="mt-3.5 h-3 w-24 rounded-full bg-cyan-500/8 animate-pulse" />
            <div className="mt-2 h-2.5 w-16 rounded-full bg-cyan-500/5 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

function UniverseBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% -10%, rgba(6,182,212,0.18) 0%, rgba(2,3,10,0) 55%), radial-gradient(ellipse at 90% 110%, rgba(59,130,246,0.14) 0%, rgba(2,3,10,0) 60%), radial-gradient(ellipse at 0% 80%, rgba(139,92,246,0.10) 0%, rgba(2,3,10,0) 55%), #090b18",
        }}
      />

      <div
        className="absolute inset-0 opacity-[0.12] mix-blend-screen motion-reduce:hidden"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 12% 18%, rgba(34,211,238,0.9), transparent 60%), radial-gradient(1px 1px at 28% 72%, rgba(34,211,238,0.6), transparent 60%), radial-gradient(1.2px 1.2px at 55% 32%, rgba(103,232,249,0.8), transparent 60%), radial-gradient(1px 1px at 70% 85%, rgba(34,211,238,0.7), transparent 60%), radial-gradient(1px 1px at 88% 12%, rgba(103,232,249,0.6), transparent 60%), radial-gradient(1.2px 1.2px at 40% 55%, rgba(34,211,238,0.5), transparent 60%), radial-gradient(1px 1px at 5% 90%, rgba(103,232,249,0.7), transparent 60%), radial-gradient(1px 1px at 92% 50%, rgba(34,211,238,0.5), transparent 60%)",
        }}
      />

      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[80vw] max-w-[900px] h-[80vw] max-h-[900px] rounded-full opacity-40"
        style={{
          background:
            "radial-gradient(circle, rgba(6,182,212,0.15) 0%, rgba(6,182,212,0) 60%)",
          filter: "blur(40px)",
        }}
      />
    </div>
  );
}

export default function ArtistsPage() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [songAggregates, setSongAggregates] = useState<Record<string, SongAgg>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("popular");
  const [genreFilter, setGenreFilter] = useState<string>("all");
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [sortOpen, setSortOpen] = useState(false);
  const [genreOpen, setGenreOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 220);
  const sortRef = useRef<HTMLDivElement | null>(null);
  const genreRef = useRef<HTMLDivElement | null>(null);
  const countryRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const loadArtists = useCallback(async () => {
    try {
      const { data: standard, error: standardError } = await supabase
        .from("artists")
        .select(
          "id, name, slug, display_name, photo_url, bio, country, genres, followers, is_featured, is_verified, created_at"
        )
        .eq("published", true)
        .eq("is_active", true)
        .is("deleted_at", null)
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(500);

      if (standardError) {
        throw standardError;
      }

      const artistList = (standard || []) as Artist[];

      const songMap: Record<string, SongAgg> = {};
      const followMap: Record<string, number> = {};

      if (artistList.length > 0) {
        const ids = artistList.map((a) => a.id);
        const idStrings = ids.map((id) => String(id));

        const [songResult, followResult] = await Promise.all([
          supabase
            .from("song_artists")
            .select(`
              artist_id,
              songs!inner (
                plays,
                created_at,
                published,
                deleted_at
              )
            `)
            .in("artist_id", ids)
            .eq("songs.published", true)
            .is("songs.deleted_at", null),
          supabase
            .from("artist_follows")
            .select("artist_id")
            .in("artist_id", idStrings),
        ]);

        for (const row of (songResult.data || []) as unknown as Array<{
          artist_id: string;
          songs: Array<{ plays: number | null; created_at: string | null }>;
        }>) {
          const song = row.songs[0];
          if (!song) continue;
          const id = String(row.artist_id);
          const existing = songMap[id] || {
            artist_id: id,
            song_count: 0,
            total_plays: 0,
            latest_created_at: null,
          };
          existing.song_count += 1;
          existing.total_plays += Number(song.plays || 0);
          if (
            song.created_at &&
            (!existing.latest_created_at ||
              new Date(song.created_at).getTime() >
                new Date(existing.latest_created_at).getTime())
          ) {
            existing.latest_created_at = song.created_at;
          }
          songMap[id] = existing;
        }

        for (const row of (followResult.data || []) as Array<{
          artist_id: string;
        }>) {
          const id = row.artist_id;
          if (!id) continue;
          followMap[id] = (followMap[id] || 0) + 1;
        }
      }

      const enriched: Artist[] = artistList.map((a) => {
        const songs = songMap[a.id] || {
          artist_id: a.id,
          song_count: 0,
          total_plays: 0,
          latest_created_at: null,
        };
        const follows = followMap[a.id] || 0;
        const songCount = songs.song_count;
        const totalPlays = songs.total_plays;
        const popularityScore =
          totalPlays * 2 +
          (a.followers || 0) * 3 +
          follows * 5 +
          songCount * 2;

        return {
          ...a,
          active_songs_count: songCount,
          total_plays: totalPlays,
          total_likes: 0,
          total_favorites: 0,
          total_follows: follows,
          popularity_score: popularityScore,
        };
      });

      setArtists(enriched);
      setSongAggregates(songMap);
    } catch (err) {
      console.error("Failed to load artists:", err);
      setError("Unable to load the Artist Universe");
      setArtists([]);
      setSongAggregates({});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadArtists();
  }, [loadArtists]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (sortRef.current && !sortRef.current.contains(target)) {
        setSortOpen(false);
      }
      if (genreRef.current && !genreRef.current.contains(target)) {
        setGenreOpen(false);
      }
      if (countryRef.current && !countryRef.current.contains(target)) {
        setCountryOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const allGenres = useMemo(() => {
    const set = new Set<string>();
    for (const a of artists) {
      for (const g of a.genres || []) {
        if (g && g.trim()) set.add(g);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [artists]);

  const allCountries = useMemo(() => {
    const set = new Set<string>();
    for (const a of artists) {
      if (a.country && a.country.trim()) set.add(a.country);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [artists]);

  const filteredArtists = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    let list = artists.filter((a) => {
      if (term) {
        const name = (a.display_name || a.name || "").toLowerCase();
        const bio = (a.bio || "").toLowerCase();
        if (!name.includes(term) && !bio.includes(term)) {
          return false;
        }
      }
      if (genreFilter !== "all") {
        if (!a.genres?.includes(genreFilter)) return false;
      }
      if (countryFilter !== "all") {
        if (a.country !== countryFilter) return false;
      }
      return true;
    });

    const cmpName = (a: Artist, b: Artist) =>
      (a.display_name || a.name || "").localeCompare(
        b.display_name || b.name || ""
      );

    switch (sortBy) {
      case "popular":
        list = list.sort((a, b) => {
          const sa = Number(a.popularity_score || 0);
          const sb = Number(b.popularity_score || 0);
          if (sb !== sa) return sb - sa;
          if (a.is_featured && !b.is_featured) return -1;
          if (!a.is_featured && b.is_featured) return 1;
          return cmpName(a, b);
        });
        break;
      case "az":
        list = list.sort(cmpName);
        break;
      case "za":
        list = list.sort((a, b) => -cmpName(a, b));
        break;
      case "newest": {
        list = list.sort((a, b) => {
          const ta = a.created_at
            ? new Date(a.created_at).getTime()
            : 0;
          const tb = b.created_at
            ? new Date(b.created_at).getTime()
            : 0;
          const songA = songAggregates[a.id]?.latest_created_at
            ? new Date(songAggregates[a.id].latest_created_at!).getTime()
            : 0;
          const songB = songAggregates[b.id]?.latest_created_at
            ? new Date(songAggregates[b.id].latest_created_at!).getTime()
            : 0;
          const finalA = Math.max(ta, songA);
          const finalB = Math.max(tb, songB);
          return finalB - finalA;
        });
        break;
      }
      case "most-songs":
        list = list.sort((a, b) => {
          const ca = Number(a.active_songs_count || 0);
          const cb = Number(b.active_songs_count || 0);
          if (cb !== ca) return cb - ca;
          return cmpName(a, b);
        });
        break;
    }
    return list;
  }, [artists, debouncedSearch, genreFilter, countryFilter, sortBy, songAggregates]);

  const featuredArtists = useMemo(() => {
    const seen = new Set<string>();
    const result: Artist[] = [];
    for (const a of filteredArtists) {
      if (a.is_featured && !seen.has(a.id)) {
        result.push(a);
        seen.add(a.id);
        if (result.length >= 6) break;
      }
    }
    if (result.length < 6) {
      for (const a of filteredArtists) {
        if (seen.has(a.id)) continue;
        if ((a.active_songs_count || 0) > 0 || (a.popularity_score || 0) > 0) {
          result.push(a);
          seen.add(a.id);
          if (result.length >= 6) break;
        }
      }
    }
    return result;
  }, [filteredArtists]);

  const totalArtists = artists.length;
  const hasActiveFilters =
    debouncedSearch.trim() !== "" ||
    genreFilter !== "all" ||
    countryFilter !== "all" ||
    sortBy !== "popular";

  const clearFilters = () => {
    setSearch("");
    setGenreFilter("all");
    setCountryFilter("all");
    setSortBy("popular");
  };

  const currentSortLabel =
    SORT_OPTIONS.find((o) => o.value === sortBy)?.label || "Most Popular";

  const filterKey = `${debouncedSearch}|${sortBy}|${genreFilter}|${countryFilter}`;

  return (
    <div className="relative w-full text-cyan-50 overflow-x-hidden">
      <UniverseBackground />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 md:px-8 pt-6 pb-28 md:pb-24">
        {loading ? (
          <ArtistUniverseSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={loadArtists} />
        ) : (
          <>
            <div className="mb-8">
              <Button
                variant="ghost"
                onClick={() => router.push('/')}
                className="group relative overflow-hidden rounded-full border border-cyan-500/20 bg-black/30 backdrop-blur-md px-5 py-2.5 text-sm font-medium text-cyan-100 transition-all duration-300 hover:border-cyan-400/50 hover:bg-cyan-500/10 hover:text-cyan-50"
              >
                <ArrowLeft className="mr-2 h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
                Back
              </Button>
            </div>
            <HeroHeader total={totalArtists} />

            <SearchAndFilters
              search={search}
              setSearch={setSearch}
              sortBy={sortBy}
              setSortBy={setSortBy}
              genreFilter={genreFilter}
              setGenreFilter={setGenreFilter}
              countryFilter={countryFilter}
              setCountryFilter={setCountryFilter}
              allGenres={allGenres}
              allCountries={allCountries}
              sortOpen={sortOpen}
              setSortOpen={setSortOpen}
              genreOpen={genreOpen}
              setGenreOpen={setGenreOpen}
              countryOpen={countryOpen}
              setCountryOpen={setCountryOpen}
              sortRef={sortRef}
              genreRef={genreRef}
              countryRef={countryRef}
              currentSortLabel={currentSortLabel}
            />

            {hasActiveFilters && (
              <div className="mt-4 flex items-center gap-3 text-xs text-cyan-100/55">
                <span className="hidden sm:inline">Active filters applied</span>
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 rounded-full border border-cyan-500/25 bg-cyan-500/5 px-3 py-1 text-cyan-100/80 hover:bg-cyan-500/10 hover:border-cyan-400/40 transition-colors"
                >
                  <X className="w-3 h-3" />
                  Reset Universe
                </button>
              </div>
            )}

            {!prefersReduced && featuredArtists.length > 0 && (
              <section className="mt-12 md:mt-14" aria-label="Featured artists">
                <SectionTitle
                  eyebrow="Spotlight"
                  title="Featured Artists"
                  description="Hand-picked voices lighting up the TuneX universe."
                />
                <div
                  className="mt-7 -mx-4 sm:-mx-6 md:-mx-8 px-4 sm:px-6 md:px-8 flex gap-4 md:gap-5 overflow-x-auto pb-2 snap-x snap-mandatory"
                  style={{ scrollbarWidth: "thin" }}
                >
                  {featuredArtists.map((a, i) => (
                    <FeaturedTile key={a.id} artist={a} index={i} />
                  ))}
                </div>
              </section>
            )}

            <section
              key={filterKey}
              className="mt-14 md:mt-16"
              aria-label="All artists in the universe"
            >
              <SectionTitle
                eyebrow="Artist Universe"
                title={
                  debouncedSearch.trim()
                    ? "Search Results"
                    : "The Entire Constellation"
                }
                description={
                  debouncedSearch.trim()
                    ? `Matches for "${debouncedSearch.trim()}" across the TuneX universe.`
                    : "Explore every artist broadcasting from the TuneX cosmos."
                }
              />

              <div className="mt-6 mb-6 flex items-center gap-2 text-xs text-cyan-100/55">
                <Headphones className="w-3.5 h-3.5 text-cyan-300/60" />
                <span>
                  {filteredArtists.length}{" "}
                  {filteredArtists.length === 1 ? "artist" : "artists"} in view
                </span>
              </div>

              {filteredArtists.length === 0 ? (
                <EmptyState onReset={hasActiveFilters ? clearFilters : null} />
              ) : (
                <ArtistGrid artists={filteredArtists} />
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function HeroHeader({ total }: { total: number }) {
  const prefersReduced = useReducedMotion();
  return (
    <header className="relative">
      <div
        className="absolute -top-10 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full opacity-60 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse, rgba(6,182,212,0.22) 0%, rgba(6,182,212,0) 70%)",
          filter: "blur(40px)",
        }}
        aria-hidden="true"
      />

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative flex flex-col items-center text-center"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-500/5 backdrop-blur-md px-3.5 py-1.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-500" />
          </span>
          <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.25em] text-cyan-100/85">
            TuneX • Artist Universe
          </span>
        </div>

        <h1 className="mt-5 text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.05]">
          <span className="bg-gradient-to-br from-cyan-50 via-cyan-200 to-blue-300 bg-clip-text text-transparent">
            Artist
          </span>{" "}
          <span className="bg-gradient-to-br from-blue-300 via-cyan-300 to-cyan-500 bg-clip-text text-transparent">
            Universe
          </span>
        </h1>

        <p className="mt-4 max-w-xl text-sm md:text-base text-cyan-100/60 leading-relaxed">
          Discover the voices behind your favorite sounds — a cinematic collection
          of artists broadcasting across the TuneX multiverse.
        </p>

        <div className="mt-5 flex items-center gap-2 text-[11px] sm:text-xs text-cyan-200/50">
          <Mic2 className="w-3.5 h-3.5 text-cyan-300/70" />
          <span className="tabular-nums">
            {total.toLocaleString()}{" "}
            {total === 1 ? "artist" : "artists"} on the radar
          </span>
        </div>
      </motion.div>
    </header>
  );
}

function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.3em] text-cyan-300/70">
        <span className="h-px w-6 bg-gradient-to-r from-cyan-500/0 to-cyan-400/80" />
        {eyebrow}
      </div>
      <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-cyan-50">
        {title}
      </h2>
      {description && (
        <p className="mt-1.5 text-sm text-cyan-100/50 max-w-2xl">
          {description}
        </p>
      )}
    </div>
  );
}

function SearchAndFilters({
  search,
  setSearch,
  sortBy,
  setSortBy,
  genreFilter,
  setGenreFilter,
  countryFilter,
  setCountryFilter,
  allGenres,
  allCountries,
  sortOpen,
  setSortOpen,
  genreOpen,
  setGenreOpen,
  countryOpen,
  setCountryOpen,
  sortRef,
  genreRef,
  countryRef,
  currentSortLabel,
}: {
  search: string;
  setSearch: (v: string) => void;
  sortBy: SortKey;
  setSortBy: (v: SortKey) => void;
  genreFilter: string;
  setGenreFilter: (v: string) => void;
  countryFilter: string;
  setCountryFilter: (v: string) => void;
  allGenres: string[];
  allCountries: string[];
  sortOpen: boolean;
  setSortOpen: (v: boolean) => void;
  genreOpen: boolean;
  setGenreOpen: (v: boolean) => void;
  countryOpen: boolean;
  setCountryOpen: (v: boolean) => void;
  sortRef: React.MutableRefObject<HTMLDivElement | null>;
  genreRef: React.MutableRefObject<HTMLDivElement | null>;
  countryRef: React.MutableRefObject<HTMLDivElement | null>;
  currentSortLabel: string;
}) {
  return (
    <div className="mt-10 md:mt-12 space-y-3.5">
      <div className="relative group">
        <div
          className="absolute -inset-0.5 rounded-2xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500 pointer-events-none"
          style={{
            background:
              "linear-gradient(135deg, rgba(6,182,212,0.5), rgba(59,130,246,0.3) 50%, rgba(139,92,246,0.3))",
            filter: "blur(8px)",
          }}
          aria-hidden="true"
        />
        <div className="relative flex items-center rounded-2xl border border-cyan-500/12 bg-black/35 backdrop-blur-xl px-4 h-12 md:h-14">
          <Search className="w-4 h-4 text-cyan-200/60 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search artists..."
            aria-label="Search artists"
            className="flex-1 ml-3 bg-transparent text-sm md:text-base text-cyan-50 placeholder:text-cyan-100/30 outline-none border-none"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full text-cyan-100/60 hover:text-cyan-50 hover:bg-cyan-500/15 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1" style={{ scrollbarWidth: "none" }}>
        <div ref={sortRef} className="relative shrink-0">
          <button
            onClick={() => {
              setSortOpen(!sortOpen);
              setGenreOpen(false);
              setCountryOpen(false);
            }}
            aria-haspopup="listbox"
            aria-expanded={sortOpen}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-cyan-500/12 bg-black/30 backdrop-blur-md text-xs text-cyan-100/80 hover:border-cyan-400/30 hover:bg-cyan-500/5 transition-colors"
          >
            <Gauge className="w-3 h-3 text-cyan-300/70" />
            <span className="font-medium">{currentSortLabel}</span>
            <ChevronDown
              className={`w-3 h-3 text-cyan-200/60 transition-transform ${
                sortOpen ? "rotate-180" : ""
              }`}
            />
          </button>
          <AnimatePresence>
            {sortOpen && (
              <motion.ul
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                role="listbox"
                className="absolute z-30 mt-2 min-w-[180px] rounded-2xl border border-cyan-500/15 bg-[#090b18]/95 backdrop-blur-xl py-1.5 shadow-2xl"
              >
                {SORT_OPTIONS.map((opt) => (
                  <li key={opt.value}>
                    <button
                      onClick={() => {
                        setSortBy(opt.value);
                        setSortOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${
                        sortBy === opt.value
                          ? "bg-cyan-500/10 text-cyan-100"
                          : "text-cyan-100/70 hover:bg-cyan-500/5 hover:text-cyan-50"
                      }`}
                      role="option"
                      aria-selected={sortBy === opt.value}
                    >
                      {opt.label}
                    </button>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>

        {allGenres.length > 0 && (
          <div ref={genreRef} className="relative shrink-0">
            <button
              onClick={() => {
                setGenreOpen(!genreOpen);
                setSortOpen(false);
                setCountryOpen(false);
              }}
              aria-haspopup="listbox"
              aria-expanded={genreOpen}
              className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border backdrop-blur-md text-xs transition-colors ${
                genreFilter !== "all"
                  ? "border-cyan-400/30 bg-cyan-500/10 text-cyan-50"
                  : "border-cyan-500/12 bg-black/30 text-cyan-100/80 hover:border-cyan-400/30 hover:bg-cyan-500/5"
              }`}
            >
              <span className="font-medium">
                {genreFilter === "all" ? "Genre" : genreFilter}
              </span>
              <ChevronDown
                className={`w-3 h-3 text-cyan-200/60 transition-transform ${
                  genreOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence>
              {genreOpen && (
                <motion.ul
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  role="listbox"
                  className="absolute z-30 mt-2 max-h-72 min-w-[180px] overflow-y-auto rounded-2xl border border-cyan-500/15 bg-[#090b18]/95 backdrop-blur-xl py-1.5 shadow-2xl"
                >
                  <li>
                    <button
                      onClick={() => {
                        setGenreFilter("all");
                        setGenreOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${
                        genreFilter === "all"
                          ? "bg-cyan-500/10 text-cyan-100"
                          : "text-cyan-100/70 hover:bg-cyan-500/5"
                      }`}
                    >
                      All Genres
                    </button>
                  </li>
                  {allGenres.map((g) => (
                    <li key={g}>
                      <button
                        onClick={() => {
                          setGenreFilter(g);
                          setGenreOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${
                          genreFilter === g
                            ? "bg-cyan-500/10 text-cyan-100"
                            : "text-cyan-100/70 hover:bg-cyan-500/5"
                        }`}
                      >
                        {g}
                      </button>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        )}

        {allCountries.length > 0 && (
          <div ref={countryRef} className="relative shrink-0">
            <button
              onClick={() => {
                setCountryOpen(!countryOpen);
                setSortOpen(false);
                setGenreOpen(false);
              }}
              aria-haspopup="listbox"
              aria-expanded={countryOpen}
              className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border backdrop-blur-md text-xs transition-colors ${
                countryFilter !== "all"
                  ? "border-cyan-400/30 bg-cyan-500/10 text-cyan-50"
                  : "border-cyan-500/12 bg-black/30 text-cyan-100/80 hover:border-cyan-400/30 hover:bg-cyan-500/5"
              }`}
            >
              <span className="font-medium">
                {countryFilter === "all" ? "Country" : countryFilter}
              </span>
              <ChevronDown
                className={`w-3 h-3 text-cyan-200/60 transition-transform ${
                  countryOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence>
              {countryOpen && (
                <motion.ul
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  role="listbox"
                  className="absolute z-30 mt-2 max-h-72 min-w-[180px] overflow-y-auto rounded-2xl border border-cyan-500/15 bg-[#090b18]/95 backdrop-blur-xl py-1.5 shadow-2xl right-0"
                >
                  <li>
                    <button
                      onClick={() => {
                        setCountryFilter("all");
                        setCountryOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${
                        countryFilter === "all"
                          ? "bg-cyan-500/10 text-cyan-100"
                          : "text-cyan-100/70 hover:bg-cyan-500/5"
                      }`}
                    >
                      All Countries
                    </button>
                  </li>
                  {allCountries.map((c) => (
                    <li key={c}>
                      <button
                        onClick={() => {
                          setCountryFilter(c);
                          setCountryOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${
                          countryFilter === c
                            ? "bg-cyan-500/10 text-cyan-100"
                            : "text-cyan-100/70 hover:bg-cyan-500/5"
                        }`}
                      >
                        {c}
                      </button>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState({ onReset }: { onReset: (() => void) | null }) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative mt-6 flex flex-col items-center justify-center text-center py-20 md:py-24 rounded-3xl border border-cyan-500/12 bg-gradient-to-b from-cyan-950/15 to-transparent overflow-hidden"
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 30%, rgba(6,182,212,0.15) 0%, rgba(2,3,10,0) 60%)",
        }}
        aria-hidden="true"
      />
      <div className="relative">
        <div
          className={`mx-auto mb-6 w-24 h-24 rounded-full ${
            prefersReduced ? "" : "animate-pulse"
          }`}
          style={{
            background:
              "radial-gradient(circle at 35% 35%, rgba(34,211,238,0.9) 0%, rgba(6,182,212,0.5) 40%, rgba(8,47,73,0.2) 70%, transparent 100%)",
            filter: "blur(0.5px)",
            boxShadow:
              "0 0 60px -10px rgba(6,182,212,0.45), inset 0 0 30px rgba(34,211,238,0.25)",
          }}
          aria-hidden="true"
        />
        <h3 className="text-2xl md:text-3xl font-bold tracking-tight bg-gradient-to-br from-cyan-50 via-cyan-200 to-blue-300 bg-clip-text text-transparent">
          The Universe Is Quiet
        </h3>
        <p className="mt-3 text-sm md:text-base text-cyan-100/50 max-w-sm">
          No artists have matched your search. Try a different signal, or reset
          the universe filters to keep exploring.
        </p>
        {onReset && (
          <button
            onClick={onReset}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/8 px-5 py-2.5 text-sm font-medium text-cyan-100 hover:bg-cyan-500/15 hover:border-cyan-400/40 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        )}
      </div>
    </motion.div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mt-16 flex flex-col items-center text-center">
      <div
        className="mb-6 w-20 h-20 rounded-full flex items-center justify-center"
        style={{
          background:
            "radial-gradient(circle, rgba(6,182,212,0.22) 0%, rgba(2,3,10,0) 70%)",
          boxShadow: "inset 0 0 20px rgba(6,182,212,0.18)",
        }}
      >
        <AlertTriangle className="w-8 h-8 text-cyan-300" />
      </div>
      <h2 className="text-2xl md:text-3xl font-bold text-cyan-50">
        Unable to load the Artist Universe
      </h2>
      <p className="mt-3 max-w-md text-sm md:text-base text-cyan-100/55">
        We hit a cosmic disturbance while reaching for the artists. Please try
        again in a moment.
      </p>
      <p className="mt-1 text-xs text-cyan-200/35 italic">{message}</p>
      <button
        onClick={onRetry}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-cyan-50 hover:from-cyan-500 hover:to-blue-500 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        style={{
          boxShadow: "0 10px 30px -10px rgba(6,182,212,0.4)",
        }}
      >
        <RefreshCw className="w-4 h-4" />
        Try Again
      </button>
    </div>
  );
}

const ArtistGrid = memo(function ArtistGrid({
  artists,
}: {
  artists: Artist[];
}) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visibleArtists = artists.slice(0, visibleCount);
  const canLoadMore = artists.length > visibleCount;

  return (
    <>
      <div
        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-10"
        role="list"
      >
        {visibleArtists.map((a, i) => (
          <div key={a.id} role="listitem">
            <ArtistNode artist={a} index={i} />
          </div>
        ))}
      </div>

      {canLoadMore && (
        <div className="mt-12 flex justify-center">
          <button
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="group relative inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-gradient-to-r from-cyan-950/30 via-blue-900/20 to-cyan-950/30 px-6 py-3 text-sm font-medium text-cyan-100/80 hover:border-cyan-400/40 hover:from-cyan-900/40 hover:via-blue-800/30 hover:to-cyan-900/40 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
            style={{
              boxShadow:
                "0 10px 30px -10px rgba(6,182,212,0.2), 0 0 0 1px rgba(255,255,255,0.02) inset",
            }}
          >
            <Disc3 className="w-4 h-4 text-cyan-300 group-hover:rotate-180 transition-transform duration-700" />
            Load More Artists
          </button>
        </div>
      )}
    </>
  );
});
