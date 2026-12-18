"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useUser } from "@clerk/nextjs";
import {
  Search,
  Clock,
  TrendingUp,
  X,
  Music,
  Disc,
  ListMusic,
  Users,
  Film,
  Video,
  Play,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase/client";
import type { Song as PlayerSong } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { useDebounce } from "@/lib/hooks/useDebounce";
import type {
  SongRow,
  ArtistRow,
  AlbumRow,
  PlaylistRow,
  MovieRow,
  VideoRow,
} from "@/lib/search/utils";

interface GlobalSearchProps {
  query: string;
  onQueryChange: (q: string) => void;
  onClose: () => void;
}

type ResultCategory =
  | "artists"
  | "songs"
  | "albums"
  | "playlists"
  | "movies"
  | "videos";

type Tab = "all" | ResultCategory;

interface BaseHit {
  id: string;
  title: string;
  subtitle: string;
  cover_url?: string | null;
  url: string;
}

interface SongHit extends BaseHit {
  type: "songs";
  raw: SongRow | null;
}
interface ArtistHit extends BaseHit {
  type: "artists";
  raw: ArtistRow | null;
}
interface AlbumHit extends BaseHit {
  type: "albums";
  raw: AlbumRow | null;
}
interface PlaylistHit extends BaseHit {
  type: "playlists";
  raw: PlaylistRow | null;
}
interface MovieHit extends BaseHit {
  type: "movies";
  raw: MovieRow | null;
}
interface VideoHit extends BaseHit {
  type: "videos";
  raw: VideoRow | null;
}

type Hit = SongHit | ArtistHit | AlbumHit | PlaylistHit | MovieHit | VideoHit;

/** Lightweight placeholder for "recent search" rows (no underlying row data). */
interface RecentHit {
  id: string;
  title: string;
  subtitle: string;
  cover_url: null;
  url: string;
  type: "recent";
  raw: null;
}

type AnyItem = Hit | RecentHit;

interface CategoryGroup {
  key: ResultCategory;
  label: string;
  icon: typeof Music;
  hits: Hit[];
}

interface SearchApiResponse {
  query: string;
  total: number;
  results: {
    songs: SongRow[];
    artists: ArtistRow[];
    albums: AlbumRow[];
    movies: MovieRow[];
    playlists: PlaylistRow[];
    videos: VideoRow[];
  };
}

const MAX_PER_CATEGORY = 6;

// ---------------------------------------------------------------------------
// Helpers — route construction and "play song" mapping
// ---------------------------------------------------------------------------

function artistUrl(row: ArtistRow): string {
  return row.slug ? `/artists/${row.slug}` : `/artists/${row.id ?? ""}`;
}

function albumUrl(row: AlbumRow): string {
  return row.slug ? `/albums/${row.slug}` : `/albums/${row.id ?? ""}`;
}

function playlistUrl(row: PlaylistRow): string {
  return row.slug ? `/playlists/${row.slug}` : `/playlists/${row.id ?? ""}`;
}

function movieUrl(row: MovieRow): string {
  return row.slug ? `/movies/${row.slug}` : `/movies/${row.id ?? ""}`;
}

function videoUrl(row: VideoRow): string {
  return `/fusion/${row.id ?? ""}`;
}

function toArtistHit(row: ArtistRow): ArtistHit {
  const followers =
    typeof row.followers === "number" ? row.followers : Number(row.followers ?? 0);
  return {
    id: String(row.id ?? ""),
    type: "artists",
    title: row.name ?? "Unknown artist",
    subtitle: followers > 0 ? `${followers.toLocaleString()} followers` : "Artist",
    cover_url: row.photo_url ?? null,
    url: artistUrl(row),
    raw: row,
  };
}

function toSongHit(row: SongRow): SongHit {
  return {
    id: String(row.id ?? ""),
    type: "songs",
    title: row.title ?? "Untitled",
    subtitle: [row.artist, row.album].filter(Boolean).join(" • "),
    cover_url: row.cover_url ?? null,
    url: `song:${row.id}`, // sentinel — clicking a song calls playSong()
    raw: row,
  };
}

function toAlbumHit(row: AlbumRow): AlbumHit {
  return {
    id: String(row.id ?? ""),
    type: "albums",
    title: row.name ?? "Untitled",
    subtitle: row.artist_name ?? "",
    cover_url: row.cover_url ?? null,
    url: albumUrl(row),
    raw: row,
  };
}

function toPlaylistHit(row: PlaylistRow): PlaylistHit {
  const followers =
    typeof row.followers === "number" ? row.followers : Number(row.followers ?? 0);
  return {
    id: String(row.id ?? ""),
    type: "playlists",
    title: row.title ?? "Untitled",
    subtitle:
      followers > 0
        ? `${followers.toLocaleString()} followers`
        : row.description ?? "Playlist",
    cover_url: row.cover_url ?? null,
    url: playlistUrl(row),
    raw: row,
  };
}

function toMovieHit(row: MovieRow): MovieHit {
  const meta = [row.release_year, row.language].filter(Boolean).join(" • ");
  return {
    id: String(row.id ?? ""),
    type: "movies",
    title: row.name ?? "Untitled",
    subtitle: meta || row.director || "Movie",
    cover_url: row.poster_url ?? null,
    url: movieUrl(row),
    raw: row,
  };
}

function toVideoHit(row: VideoRow): VideoHit {
  return {
    id: String(row.id ?? ""),
    type: "videos",
    title: row.title ?? "Untitled",
    subtitle: row.artist ?? "",
    cover_url: row.thumbnail_url ?? null,
    url: videoUrl(row),
    raw: row,
  };
}

/** Map an API song row onto the player store Song shape. */
function toPlayerSong(row: SongRow): PlayerSong {
  return {
    id: row.id,
    title: row.title ?? "Untitled",
    artist: row.artist ?? "Unknown artist",
    image: row.cover_url ?? "/covers/default.png",
    audio: row.audio_url ?? "",
    album: row.album ?? undefined,
    genre: row.genre ?? undefined,
    duration: row.duration ?? undefined,
    videoUrl: row.video_url ?? undefined,
    videoThumbnail: row.video_thumbnail ?? row.cover_url ?? undefined,
    hasVideo: Boolean(row.has_video),
    lyrics: row.lyrics ?? undefined,
    lyricsType: (row.lyrics_type as "plain" | "lrc" | undefined) ?? undefined,
    hasLyrics: Boolean(row.has_lyrics ?? row.lyrics),
    cover_url: row.cover_url ?? undefined,
    audio_url: row.audio_url ?? undefined,
  };
}

/** Flatten the typed API response into a single list of Hit objects. */
function buildHits(data: SearchApiResponse): Hit[] {
  return [
    ...data.results.artists.map(toArtistHit),
    ...data.results.songs.map(toSongHit),
    ...data.results.albums.map(toAlbumHit),
    ...data.results.playlists.map(toPlaylistHit),
    ...data.results.movies.map(toMovieHit),
    ...data.results.videos.map(toVideoHit),
  ];
}

// ---------------------------------------------------------------------------
// Tiny in-memory cache so repeated identical queries don't hit the DB again.
// ---------------------------------------------------------------------------

const CACHE_LIMIT = 30;
const searchCache = new Map<string, { hits: Hit[]; total: number; ts: number }>();

function cacheGet(key: string) {
  const entry = searchCache.get(key);
  if (!entry) return null;
  // 60 second TTL
  if (Date.now() - entry.ts > 60_000) {
    searchCache.delete(key);
    return null;
  }
  return entry;
}

function cachePut(key: string, value: { hits: Hit[]; total: number }) {
  if (searchCache.size >= CACHE_LIMIT) {
    // evict oldest entry
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  searchCache.set(key, { ...value, ts: Date.now() });
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function GlobalSearch({
  query,
  onQueryChange,
  onClose,
}: GlobalSearchProps) {
  const router = useRouter();
  const { user } = useUser();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const debouncedQuery = useDebounce(query, 300);
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [trending, setTrending] = useState<Hit[]>([]);
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userNav, setUserNav] = useState<{ key: string; index: number }>({
    key: "",
    index: 0,
  });

  const { playSong: requestPlaySong } = usePlaybackAccess();

  // ----------------------------------------------------------------- focus
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // -------------------------------------------------- recent searches (user)
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase
          .from("search_history")
          .select("query")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(8);
        if (!cancelled && data) {
          const seen = new Set<string>();
          const unique: string[] = [];
          for (const r of data) {
            const q = (r as { query?: string }).query;
            if (q && !seen.has(q)) {
              seen.add(q);
              unique.push(q);
            }
          }
          setRecentSearches(unique);
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // ---------------------------------------------------------------- trending
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/search/trending");
        if (!res.ok) return;
        const data = (await res.json()) as {
          songs: SongRow[];
          artists: ArtistRow[];
          movies: MovieRow[];
        };
        if (cancelled) return;
        const items: Hit[] = [
          ...(data.songs ?? []).slice(0, 6).map(toSongHit),
          ...(data.artists ?? []).slice(0, 4).map(toArtistHit),
          ...(data.movies ?? []).slice(0, 4).map(toMovieHit),
        ];
        setTrending(items);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ------------------------------------------------------------- live search
  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    // For empty queries, defer the state reset to a microtask so we don't
    // synchronously trigger a cascade render from the effect body.
    if (!trimmed) {
      queueMicrotask(() => {
        setHits((prev) => (prev.length === 0 ? prev : []));
        setError((prev) => (prev === null ? prev : null));
        setLoading((prev) => (prev === false ? prev : false));
      });
      return;
    }

    const cacheKey = `${trimmed}::${activeTab}`;
    const cached = cacheGet(cacheKey);
    if (cached) {
      queueMicrotask(() => {
        setHits(cached.hits);
        setError(null);
        setLoading(false);
      });
      return;
    }

    const controller = new AbortController();
    queueMicrotask(() => {
      setLoading(true);
      setError(null);
    });

    (async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&type=${activeTab === "all" ? "all" : activeTab}&limit=24`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          throw new Error(`Search failed (${res.status})`);
        }
        const data = (await res.json()) as SearchApiResponse;
        const next = buildHits(data);
        cachePut(cacheKey, { hits: next, total: data.total ?? 0 });
        if (!controller.signal.aborted) {
          setHits(next);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : "Search failed";
        setError(message);
        setHits([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [debouncedQuery, activeTab]);

  // ------------------------------------------- group hits by category (tab=all)
  const groups = useMemo<CategoryGroup[]>(() => {
    if (activeTab !== "all") return [];
    const buckets: Record<ResultCategory, Hit[]> = {
      artists: [],
      songs: [],
      albums: [],
      playlists: [],
      movies: [],
      videos: [],
    };
    for (const h of hits) buckets[h.type].push(h);
    const order: ResultCategory[] = [
      "artists",
      "songs",
      "albums",
      "playlists",
      "movies",
      "videos",
    ];
    return order
      .filter((k) => buckets[k].length > 0)
      .map((k) => ({
        key: k,
        label: k.charAt(0).toUpperCase() + k.slice(1),
        icon: iconFor(k),
        hits: buckets[k].slice(0, MAX_PER_CATEGORY),
      }));
  }, [hits, activeTab]);

  // ----------------------------------- when a single tab is active, flatten it
  const visibleItems: AnyItem[] = useMemo(() => {
    if (!query.trim()) {
      if (activeTab === "all") return trending.slice(0, MAX_PER_CATEGORY);
      // Recent placeholder when no query and a specific tab is selected
      if (activeTab === "artists" || activeTab === "songs") {
        return recentSearches.map<RecentHit>((q, i) => ({
          id: `recent-${i}-${q}`,
          type: "recent",
          title: q,
          subtitle: "Recent search",
          cover_url: null,
          url: `/search?q=${encodeURIComponent(q)}`,
          raw: null,
        }));
      }
      return trending.slice(0, MAX_PER_CATEGORY);
    }
    if (activeTab === "all") return groups.flatMap((g) => g.hits);
    return hits.slice(0, MAX_PER_CATEGORY * 2);
  }, [query, activeTab, hits, groups, trending, recentSearches]);

  // Derive the currently highlighted index. When `visibleKey` changes (new
  // query, tab, etc.), the selection naturally resets to 0 without needing
  // an effect that calls setState synchronously.
  const visibleKey = `${activeTab}|${query}|${hits.length}|${trending.length}|${recentSearches.length}|${visibleItems.length}`;
  const derivedSelectedIndex =
    userNav.key === visibleKey
      ? Math.min(userNav.index, Math.max(visibleItems.length - 1, 0))
      : 0;

  // ---------------------------------------------------------- click handler
  const handleActivate = useCallback(
    (item: AnyItem) => {
      if (item.type === "songs" && item.raw) {
        requestPlaySong(toPlayerSong(item.raw), { openFullScreen: false });
        onClose();
        return;
      }
      if (item.url.startsWith("/search")) {
        // Recent search — set query and switch to all
        onQueryChange(item.title);
        setActiveTab("all");
        return;
      }
      if (item.url) {
        router.push(item.url);
        onClose();
      }
    },
    [requestPlaySong, onClose, onQueryChange, router],
  );

  // ------------------------------------------------------ keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const setIdx = (i: number) => {
        const clamped = Math.max(0, Math.min(i, Math.max(visibleItems.length - 1, 0)));
        setUserNav({ key: visibleKey, index: clamped });
      };
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setIdx(derivedSelectedIndex + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setIdx(derivedSelectedIndex - 1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const item = visibleItems[derivedSelectedIndex];
        if (item) handleActivate(item);
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab") {
        // Let the browser handle Tab focus naturally.
        return;
      }
    },
    [visibleItems, derivedSelectedIndex, onClose, visibleKey, handleActivate],
  );

  // keep the selected row in view
  useEffect(() => {
    if (!listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(
      `[data-index="${derivedSelectedIndex}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [derivedSelectedIndex]);

  // When the user is typing and has results, show the categorized view;
  // when there is no query, show trending + recent.
  const isTyping = query.trim().length > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 backdrop-blur-sm pt-20 px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search TuneX"
    >
      <motion.div
        initial={{ opacity: 0, y: -20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.98 }}
        className="w-full max-w-2xl rounded-[28px] border border-violet-500/15 bg-[#0f0005]/95 shadow-2xl backdrop-blur-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 p-4 border-b border-violet-500/10">
          <Search className="size-5 text-muted-text shrink-0" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search songs, artists, albums, playlists..."
            aria-label="Search query"
            className="min-w-0 flex-1 bg-transparent text-sm text-primary-text placeholder:text-muted-text outline-none"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              className="grid size-7 shrink-0 place-items-center rounded-xl text-muted-text transition hover:bg-violet-500/15 hover:text-primary-text"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
          <kbd className="hidden sm:flex items-center gap-1 rounded-lg border border-violet-500/15 bg-violet-500/10 px-2 py-1 text-[10px] text-muted-text">
            ESC
          </kbd>
        </div>

        <div className="flex items-center gap-1 px-4 py-2 border-b border-violet-500/10 overflow-x-auto scrollbar-hidden">
          {(["all", "songs", "artists", "albums", "playlists", "movies", "videos"] as Tab[]).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap",
                  activeTab === tab
                    ? "bg-violet-500/20 text-violet-300"
                    : "text-muted-text hover:text-primary-text hover:bg-violet-500/10",
                )}
              >
                {tab === "all" ? "All" : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ),
          )}
        </div>

        <div
          ref={listRef}
          className="max-h-[60vh] overflow-y-auto scrollbar-hidden"
          role="listbox"
          aria-label="Search results"
        >
          {loading && (
            <div className="space-y-2 p-3" aria-busy="true">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-xl bg-violet-500/10" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center justify-center gap-2 py-10 px-4 text-center">
              <AlertCircle className="size-6 text-violet-400" aria-hidden />
              <p className="text-sm text-muted-text">{error}</p>
              <p className="text-xs text-muted-text">Please try again in a moment.</p>
            </div>
          )}

          {!loading && !error && isTyping && activeTab === "all" && groups.length === 0 && (
            <EmptyState />
          )}

          {!loading && !error && isTyping && activeTab !== "all" && visibleItems.length === 0 && (
            <EmptyState />
          )}

          {!loading && !error && !isTyping && trending.length === 0 && recentSearches.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <Search className="size-8 text-muted-text mb-2" aria-hidden />
              <p className="text-sm text-muted-text">Search TuneX</p>
              <p className="text-xs text-muted-text">
                Songs, artists, albums, playlists and movies
              </p>
            </div>
          )}

          {!loading && !error && isTyping && activeTab === "all" && groups.length > 0 && (
            <CategorizedList groups={groups} selectedIndex={derivedSelectedIndex} onActivate={handleActivate} />
          )}

          {!loading && !error && isTyping && activeTab !== "all" && visibleItems.length > 0 && (
            <FlatList items={visibleItems} selectedIndex={derivedSelectedIndex} onActivate={handleActivate} />
          )}

          {!loading && !error && !isTyping && (
            <DefaultList
              recent={recentSearches}
              trending={trending}
              selectedIndex={derivedSelectedIndex}
              onActivate={handleActivate}
              onPickRecent={(q) => {
                onQueryChange(q);
                setActiveTab("all");
              }}
            />
          )}
        </div>

        {isTyping && !loading && !error && visibleItems.length > 0 && (
          <ViewAllLink query={query.trim()} tab={activeTab} onClick={onClose} />
        )}

        <div className="flex items-center justify-between border-t border-violet-500/10 p-3 text-[10px] text-muted-text">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-violet-500/15 bg-violet-500/10 px-1">↑↓</kbd> Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-violet-500/15 bg-violet-500/10 px-1">Enter</kbd> Select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-violet-500/15 bg-violet-500/10 px-1">Esc</kbd> Close
            </span>
          </div>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-violet-500/15 bg-violet-500/10 px-1">Ctrl</kbd>+
            <kbd className="rounded border border-violet-500/15 bg-violet-500/10 px-1">K</kbd> Command
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

const CATEGORY_ICONS = {
  artists: Users,
  songs: Music,
  albums: Disc,
  playlists: ListMusic,
  movies: Film,
  videos: Video,
} as const satisfies Record<ResultCategory, typeof Music>;

function iconFor(category: ResultCategory) {
  return CATEGORY_ICONS[category];
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <Search className="size-8 text-muted-text mb-2" aria-hidden />
      <p className="text-sm text-muted-text font-medium">No results found</p>
      <p className="text-xs text-muted-text mt-1 max-w-xs">
        Try searching for a different song, artist, album, or playlist.
      </p>
    </div>
  );
}

function HitRow({
  hit,
  index,
  isSelected,
  onActivate,
}: {
  hit: AnyItem;
  index: number;
  isSelected: boolean;
  onActivate: (h: AnyItem) => void;
}) {
  return (
    <button
      type="button"
      data-index={index}
      role="option"
      aria-selected={isSelected}
      onClick={() => onActivate(hit)}
      onMouseEnter={() => {
        /* selection handled by parent */
      }}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl p-3 text-left transition-all mx-2",
        isSelected ? "bg-violet-500/15" : "hover:bg-violet-500/10",
      )}
      style={{ width: "calc(100% - 16px)" }}
    >
      <div className="size-10 shrink-0 overflow-hidden rounded-lg bg-violet-500/10">
        {hit.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={hit.cover_url}
            alt=""
            className="size-full object-cover"
            loading="lazy"
          />
        ) : (
          <CategoryPlaceholder type={hit.type} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-primary-text">{hit.title}</p>
        <p className="truncate text-xs text-muted-text">{hit.subtitle}</p>
      </div>
      {hit.type === "songs" ? (
        <Play className="size-4 text-violet-400 shrink-0" aria-hidden />
      ) : (
        <ArrowRight className="size-3.5 text-muted-text shrink-0" aria-hidden />
      )}
    </button>
  );
}

function CategoryPlaceholder({ type }: { type: ResultCategory | "recent" }) {
  if (type === "artists") return <Users className="size-4 text-muted-text" aria-hidden />;
  if (type === "songs") return <Music className="size-4 text-muted-text" aria-hidden />;
  if (type === "albums") return <Disc className="size-4 text-muted-text" aria-hidden />;
  if (type === "playlists") return <ListMusic className="size-4 text-muted-text" aria-hidden />;
  if (type === "movies") return <Film className="size-4 text-muted-text" aria-hidden />;
  if (type === "recent") return <Clock className="size-4 text-muted-text" aria-hidden />;
  return <Video className="size-4 text-muted-text" aria-hidden />;
}

function CategorizedList({
  groups,
  selectedIndex,
  onActivate,
}: {
  groups: CategoryGroup[];
  selectedIndex: number;
  onActivate: (h: AnyItem) => void;
}) {
  // Compute a flat list with absolute indices so keyboard selection works
  // across all categories. Use a pure-functional accumulator (no `let`
  // reassignment during render).
  const flat = groups.map((group, i) => {
    const start = groups
      .slice(0, i)
      .reduce((sum, g) => sum + g.hits.length, 0);
    return { group, start, end: start + group.hits.length };
  });
  const total = groups.reduce((sum, g) => sum + g.hits.length, 0);

  return (
    <div className="py-2">
      {flat.map(({ group, start }) => (
        <div key={group.key} className="mb-1">
          <div className="flex items-center gap-2 px-4 py-2 text-[11px] uppercase tracking-wider text-muted-text">
            <group.icon className="size-3.5" aria-hidden />
            {group.label}
            <span className="ml-1 text-muted-text">({group.hits.length})</span>
          </div>
          <div>
            {group.hits.map((hit, i) => {
              const absoluteIndex = start + i;
              return (
                <HitRow
                  key={`${hit.type}-${hit.id}`}
                  hit={hit}
                  index={absoluteIndex}
                  isSelected={absoluteIndex === selectedIndex}
                  onActivate={onActivate}
                />
              );
            })}
          </div>
        </div>
      ))}
      {total === 0 && <EmptyState />}
    </div>
  );
}

function FlatList({
  items,
  selectedIndex,
  onActivate,
}: {
  items: AnyItem[];
  selectedIndex: number;
  onActivate: (h: AnyItem) => void;
}) {
  return (
    <div className="py-2">
      {items.map((hit, i) => (
        <HitRow
          key={`${hit.type}-${hit.id}`}
          hit={hit}
          index={i}
          isSelected={i === selectedIndex}
          onActivate={onActivate}
        />
      ))}
    </div>
  );
}

function DefaultList({
  recent,
  trending,
  selectedIndex,
  onActivate,
  onPickRecent,
}: {
  recent: string[];
  trending: Hit[];
  selectedIndex: number;
  onActivate: (h: AnyItem) => void;
  onPickRecent: (q: string) => void;
}) {
  const recentSlice = recent.slice(0, 5);
  const recentCount = recentSlice.length;
  return (
    <div className="py-2">
      {recentCount > 0 && (
        <div className="mb-2">
          <div className="flex items-center gap-2 px-4 py-2 text-[11px] uppercase tracking-wider text-muted-text">
            <Clock className="size-3.5" aria-hidden /> Recent
          </div>
          {recentSlice.map((q, i) => {
            const idx = i;
            return (
              <button
                key={`recent-${q}`}
                type="button"
                data-index={idx}
                role="option"
                aria-selected={idx === selectedIndex}
                onClick={() => onPickRecent(q)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl p-3 text-left transition-all mx-2",
                  idx === selectedIndex ? "bg-violet-500/15" : "hover:bg-violet-500/10",
                )}
                style={{ width: "calc(100% - 16px)" }}
              >
                <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-violet-500/10 text-muted-text">
                  <Clock className="size-4" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-primary-text">{q}</p>
                  <p className="truncate text-xs text-muted-text">Recent search</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {trending.length > 0 && (
        <div>
          <div className="flex items-center gap-2 px-4 py-2 text-[11px] uppercase tracking-wider text-muted-text">
            <TrendingUp className="size-3.5" aria-hidden /> Trending
          </div>
          {trending.slice(0, 8).map((hit, i) => {
            const idx = recentCount + i;
            return (
              <HitRow
                key={`trending-${hit.type}-${hit.id}`}
                hit={hit}
                index={idx}
                isSelected={idx === selectedIndex}
                onActivate={onActivate}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function ViewAllLink({
  query,
  tab,
  onClick,
}: {
  query: string;
  tab: Tab;
  onClick: () => void;
}) {
  const params = new URLSearchParams();
  params.set("q", query);
  if (tab !== "all") params.set("type", tab);
  const href = `/search?${params.toString()}`;
  return (
    <button
      type="button"
      onClick={() => {
        // Use the link to navigate
        window.location.href = href;
        onClick();
      }}
      className="flex w-full items-center justify-center gap-2 border-t border-violet-500/10 p-3 text-xs text-violet-300 hover:bg-violet-500/10 transition-colors"
    >
      View all results for &ldquo;{query}&rdquo;
      <ArrowRight className="size-3.5" aria-hidden />
    </button>
  );
}

// (no-op: kept for tree-shake honesty; nothing else to clean up here)
