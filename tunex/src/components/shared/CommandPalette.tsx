"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Search,
  X,
  Play,
  Music,
  Users,
  Disc3,
  Film,
  ListMusic,
  Clock,
  TrendingUp,
  Trash2,
  ArrowRight,
  Loader2,
  Compass,
  Heart,
  SlidersHorizontal,
  CheckCircle2,
  HeartPulse,
  FileSpreadsheet,
  FolderSync,
  Shield,
  Activity,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SafeImage } from "@/components/ui/SafeImage";
import { Kbd } from "@/components/ui/kbd";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import type { Song as PlayerSong } from "@/lib/playerStore";
import { cn } from "@/lib/utils";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export interface SongItem {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  movie_name?: string | null;
  cover_url?: string | null;
  audio_url?: string | null;
  duration?: number | null;
  genre?: string | null;
  likes?: number | null;
  plays?: number | null;
  has_video?: boolean | null;
  lyrics?: string | null;
  video_url?: string | null;
}

export interface ArtistItem {
  id: string;
  name: string;
  display_name?: string | null;
  slug?: string | null;
  photo_url?: string | null;
  followers?: number | null;
  is_verified?: boolean | null;
  genres?: string[] | null;
}

export interface AlbumItem {
  id: string;
  name: string;
  slug?: string | null;
  artist_name?: string | null;
  cover_url?: string | null;
  release_date?: string | null;
}

export interface MovieItem {
  id: string;
  name: string;
  slug?: string | null;
  poster_url?: string | null;
  release_year?: number | null;
  language?: string | null;
  genre?: string | null;
  director?: string | null;
  cast?: string | null;
  song_count?: number;
  has_soundtrack?: boolean;
}

export interface PlaylistItem {
  id: string;
  title: string;
  slug?: string | null;
  description?: string | null;
  cover_url?: string | null;
  followers?: number | null;
}

type CategoryTab = "all" | "tracks" | "artists" | "albums" | "playlists" | "movies";

interface FlatResultItem {
  key: string;
  globalIndex: number;
  type: "track" | "artist" | "movie" | "album" | "playlist" | "navigation";
  categoryLabel: string;
  title: string;
  subtitle: string;
  duration?: string | null;
  imageUrl?: string | null;
  badge?: string;
  isVerified?: boolean;
  url?: string;
  songData?: SongItem;
}

const NAVIGATION_DESTINATIONS = [
  { title: "Home", subtitle: "Main music discovery feed", url: "/", keywords: ["home", "main", "discover", "feed"] },
  { title: "Your Library", subtitle: "Saved music, liked songs, & history", url: "/library", keywords: ["library", "saved", "collection"] },
  { title: "Liked Songs", subtitle: "Your personal favorite tracks", url: "/favorites", keywords: ["liked", "favorites", "heart", "love"] },
  { title: "Playlists", subtitle: "Curated mixes and custom soundscapes", url: "/playlists", keywords: ["playlists", "mixes"] },
  { title: "Create Playlist", subtitle: "Start a new custom audio mix in Studio", url: "/create-playlist", keywords: ["create", "new playlist", "make playlist"] },
  { title: "Genres & Moods", subtitle: "Explore musical vibes and sonic styles", url: "/discover", keywords: ["genres", "moods", "explore", "vibe"] },
  { title: "New Releases", subtitle: "Fresh musical drops and radar releases", url: "/release-radar", keywords: ["new", "releases", "drops", "radar", "latest"] },
  { title: "Movie Soundtracks", subtitle: "Original motion picture scores & tracks", url: "/movies", keywords: ["movies", "soundtracks", "cinema", "films", "ost"] },
  { title: "Music DNA", subtitle: "Your personal taste map and acoustic profile", url: "/music-dna", keywords: ["dna", "taste", "profile", "insights", "analytics"] },
  { title: "Listening Party", subtitle: "Real-time group listening sessions", url: "/listening-party", keywords: ["party", "room", "sync", "listen together"] },
  { title: "Party Mix", subtitle: "High energy party tracks and DJ mixes", url: "/party-mix", keywords: ["party mix", "club", "dance", "dj"] },
  { title: "Settings", subtitle: "Audio quality, theme, & account preferences", url: "/settings", keywords: ["settings", "preferences", "audio quality", "crossfade"] },
  { title: "Support Center", subtitle: "Help desk, FAQs, and ticket submission", url: "/support", keywords: ["support", "help", "contact", "faq", "tickets"] },
  { title: "Admin Dashboard", subtitle: "System metrics, catalogue management", url: "/admin/dashboard", keywords: ["admin", "dashboard", "manage"] },
];

const ADMIN_QUICK_ACTIONS = [
  { title: "System Health Center", subtitle: "Inspect Supabase, Clerk, Cloudinary & SMTP health", url: "/admin/system-health", keywords: ["health", "status", "system", "uptime", "supabase", "clerk", "smtp"] },
  { title: "Audit & Activity Center", subtitle: "View admin audit trail, logins & security events", url: "/admin/activity-logs", keywords: ["audit", "logs", "activity", "security", "history", "login"] },
  { title: "Import & Export Center", subtitle: "CSV catalog import and collision detection", url: "/admin/import-export", keywords: ["import", "export", "csv", "json", "migrate", "upload"] },
  { title: "Media Asset Manager", subtitle: "Cloudinary asset inspection & safe replacement", url: "/admin/media", keywords: ["media", "assets", "cloudinary", "broken", "covers", "replacement"] },
  { title: "Appearance & Color Studio", subtitle: "Customize theme tokens, contrast & layouts", url: "/admin/color-studio", keywords: ["appearance", "studio", "theme", "colors", "tokens", "contrast"] },
  { title: "Upload New Song", subtitle: "Add master audio and album artwork to catalogue", url: "/admin/upload-song", keywords: ["upload", "new song", "add song", "track"] },
  { title: "Manage Artists", subtitle: "Verify artists, edit bios and roster photos", url: "/admin/artists", keywords: ["artists", "roster", "bio"] },
  { title: "Manage Users", subtitle: "Inspect registered listeners and account permissions", url: "/admin/users", keywords: ["users", "listeners", "accounts"] },
  { title: "Storage Buckets", subtitle: "Inspect storage buckets and bucket capacities", url: "/admin/storage", keywords: ["storage", "buckets", "capacity"] },
];

const RECENT_KEY = "tunex_recent_searches";

function getLocalRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function saveLocalRecent(term: string) {
  if (typeof window === "undefined") return;
  const cleaned = term.trim();
  if (!cleaned) return;
  try {
    const current = getLocalRecent();
    const next = [cleaned, ...current.filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(0, 8);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function removeSingleRecent(term: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const current = getLocalRecent();
    const next = current.filter((item) => item.toLowerCase() !== term.toLowerCase());
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

function clearLocalRecent() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    // ignore
  }
}

function formatDuration(seconds?: number | null): string | null {
  if (!seconds || isNaN(seconds) || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function sanitizeUrl(prefix: string, slugOrId?: string | null): string {
  if (!slugOrId) return prefix;
  if (slugOrId.startsWith("/")) return slugOrId;
  return `${prefix}/${slugOrId}`;
}

export function CommandPalette({ isOpen, onClose, initialQuery = "" }: CommandPaletteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const isAdminContext = Boolean(pathname?.startsWith("/admin"));
  const { playSong } = usePlaybackAccess();

  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<CategoryTab>("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [trendingSongs, setTrendingSongs] = useState<SongItem[]>([]);
  const [trendingArtists, setTrendingArtists] = useState<ArtistItem[]>([]);
  const [trendingMovies, setTrendingMovies] = useState<MovieItem[]>([]);

  const [results, setResults] = useState<{
    songs: SongItem[];
    artists: ArtistItem[];
    albums: AlbumItem[];
    movies: MovieItem[];
    playlists: PlaylistItem[];
  }>({
    songs: [],
    artists: [],
    albums: [],
    movies: [],
    playlists: [],
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);
  const activeRequestIdRef = useRef<number>(0);
  // Debounce ~250ms for responsive yet throttled typing
  const debouncedQuery = useDebounce(query.trim(), 250);

  // Clear in-memory search results immediately when query is modified
  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    setSelectedIndex(0);
    if (!nextQuery.trim() || nextQuery.trim().length < 2) {
      setResults({
        songs: [],
        artists: [],
        albums: [],
        movies: [],
        playlists: [],
      });
      setLoading(false);
    }
  };

  // Load recent searches & trending data on open
  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => {
        setRecentSearches(getLocalRecent());
        if (initialQuery) {
          setQuery(initialQuery);
        }
      });
      setTimeout(() => inputRef.current?.focus(), 60);

      // Fetch trending catalogue
      fetch("/api/search/trending")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data?.songs)) setTrendingSongs(data.songs);
          if (Array.isArray(data?.artists)) setTrendingArtists(data.artists);
          if (Array.isArray(data?.movies)) setTrendingMovies(data.movies);
        })
        .catch(() => {
          // ignore
        });
    } else {
      queueMicrotask(() => {
        setQuery("");
        setActiveTab("all");
        setSelectedIndex(0);
        setResults({
          songs: [],
          artists: [],
          albums: [],
          movies: [],
          playlists: [],
        });
      });
    }
  }, [isOpen, initialQuery]);

  // Execute Search with AbortController and Request Sequencing for stale-request cancellation
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      queueMicrotask(() => {
        setResults({
          songs: [],
          artists: [],
          albums: [],
          movies: [],
          playlists: [],
        });
        setLoading(false);
      });
      return;
    }

    const requestId = ++activeRequestIdRef.current;
    const controller = new AbortController();
    queueMicrotask(() => {
      setLoading(true);
    });

    fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}&limit=15`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error("Search failed");
        return res.json();
      })
      .then((data) => {
        if (requestId !== activeRequestIdRef.current) {
          // Stale asynchronous response: discard so it cannot overwrite newer results
          return;
        }
        const payload = data.results || data;
        setResults({
          songs: Array.isArray(payload.songs) ? payload.songs : [],
          artists: Array.isArray(payload.artists) ? payload.artists : [],
          albums: Array.isArray(payload.albums) ? payload.albums : [],
          movies: Array.isArray(payload.movies) ? payload.movies : [],
          playlists: Array.isArray(payload.playlists) ? payload.playlists : [],
        });
        setSelectedIndex(0);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          console.warn("[CommandPalette] Search error:", err);
          if (requestId === activeRequestIdRef.current) {
            setResults({
              songs: [],
              artists: [],
              albums: [],
              movies: [],
              playlists: [],
            });
          }
        }
      })
      .finally(() => {
        if (requestId === activeRequestIdRef.current) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [debouncedQuery]);

  // Flattened results for keyboard navigation and grouped rendering
  const flatItems: FlatResultItem[] = useMemo(() => {
    const items: FlatResultItem[] = [];
    let currentIndex = 0;

    const showTracks = activeTab === "all" || activeTab === "tracks";
    const showArtists = activeTab === "all" || activeTab === "artists";
    const showMovies = activeTab === "all" || activeTab === "movies";
    const showAlbums = activeTab === "all" || activeTab === "albums";
    const showPlaylists = activeTab === "all" || activeTab === "playlists";

    if (showTracks) {
      results.songs.forEach((song) => {
        const verifiedMeta = [song.album, song.movie_name].filter(Boolean).join(" • ");
        const subtitle = verifiedMeta ? `${song.artist} • ${verifiedMeta}` : (song.artist || "Song");

        items.push({
          key: `track-${song.id}`,
          globalIndex: currentIndex++,
          type: "track",
          categoryLabel: "Songs",
          title: song.title,
          subtitle,
          duration: formatDuration(song.duration),
          imageUrl: song.cover_url,
          badge: "Song",
          songData: song,
        });
      });
    }

    if (showArtists) {
      results.artists.forEach((artist) => {
        items.push({
          key: `artist-${artist.id}`,
          globalIndex: currentIndex++,
          type: "artist",
          categoryLabel: "Artists",
          title: artist.display_name || artist.name,
          subtitle: artist.followers ? `${artist.followers.toLocaleString()} followers` : "Artist",
          imageUrl: artist.photo_url,
          badge: artist.is_verified ? "Verified" : "Artist",
          isVerified: Boolean(artist.is_verified),
          url: sanitizeUrl("/artists", artist.slug || artist.id),
        });
      });
    }

    if (showMovies) {
      results.movies.forEach((movie) => {
        const meta = [movie.release_year, movie.language, movie.genre].filter(Boolean).join(" • ");
        const subtitle = movie.has_soundtrack && movie.song_count
          ? `${meta ? `${meta} • ` : ""}${movie.song_count} track${movie.song_count === 1 ? "" : "s"}`
          : (meta || movie.director || "Movie");

        items.push({
          key: `movie-${movie.id}`,
          globalIndex: currentIndex++,
          type: "movie",
          categoryLabel: movie.has_soundtrack ? "Soundtracks" : "Movies",
          title: movie.name,
          subtitle,
          imageUrl: movie.poster_url,
          badge: movie.has_soundtrack ? "Soundtrack" : "Movie",
          url: sanitizeUrl("/movies", movie.slug || movie.id),
        });
      });
    }

    if (showAlbums) {
      results.albums.forEach((album) => {
        items.push({
          key: `album-${album.id}`,
          globalIndex: currentIndex++,
          type: "album",
          categoryLabel: "Albums",
          title: album.name,
          subtitle: album.artist_name ? `Album by ${album.artist_name}` : "Album",
          imageUrl: album.cover_url,
          badge: "Album",
          url: sanitizeUrl("/albums", album.slug || album.id),
        });
      });
    }

    if (showPlaylists) {
      results.playlists.forEach((pl) => {
        items.push({
          key: `pl-${pl.id}`,
          globalIndex: currentIndex++,
          type: "playlist",
          categoryLabel: "Playlists",
          title: pl.title,
          subtitle: pl.description || "Public Playlist",
          imageUrl: pl.cover_url,
          badge: "Playlist",
          url: sanitizeUrl("/playlists", pl.slug || pl.id),
        });
      });
    }

    if (activeTab === "all") {
      const q = debouncedQuery.toLowerCase().trim();
      const destinations = isAdminContext
        ? [...ADMIN_QUICK_ACTIONS, ...NAVIGATION_DESTINATIONS]
        : NAVIGATION_DESTINATIONS;

      const matchingNav = destinations.filter((dest) => {
        if (!q) return false;
        return (
          dest.title.toLowerCase().includes(q) ||
          dest.keywords.some((kw) => kw.includes(q))
        );
      }).slice(0, 6);

      matchingNav.forEach((dest) => {
        items.push({
          key: `nav-${dest.url}`,
          globalIndex: currentIndex++,
          type: "navigation",
          categoryLabel: dest.url.startsWith("/admin") ? "Admin Action" : "Navigation",
          title: dest.title,
          subtitle: dest.subtitle,
          badge: dest.url.startsWith("/admin") ? "Action" : "Go to",
          url: dest.url,
        });
      });
    }

    return items;
  }, [results, activeTab, debouncedQuery, isAdminContext]);

  // Handle Play Song with full Player metadata
  const handlePlaySong = useCallback(
    (song: SongItem) => {
      saveLocalRecent(song.title);
      onClose();
      const playerSong: PlayerSong = {
        id: song.id,
        title: song.title,
        artist: song.artist,
        image: song.cover_url || "/covers/default.png",
        audio: song.audio_url || "",
        audio_url: song.audio_url || undefined,
        cover_url: song.cover_url || undefined,
        album: song.album || undefined,
        duration: song.duration || undefined,
        genre: song.genre || undefined,
        lyrics: song.lyrics || undefined,
        hasLyrics: Boolean(song.lyrics),
        videoUrl: song.video_url || undefined,
        hasVideo: Boolean(song.has_video && song.video_url),
      };
      playSong(playerSong);
    },
    [onClose, playSong]
  );

  // Handle Item Activation (song play or navigation)
  const handleActivate = useCallback(
    (item: FlatResultItem) => {
      if (item.type === "track" && item.songData) {
        handlePlaySong(item.songData);
      } else if (item.url) {
        saveLocalRecent(item.title);
        onClose();
        router.push(item.url);
      }
    },
    [handlePlaySong, onClose, router]
  );

  // Full Search Navigation
  const handleViewAll = useCallback(() => {
    const q = query.trim();
    if (!q) return;
    saveLocalRecent(q);
    onClose();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }, [query, onClose, router]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (flatItems.length > 0 ? (prev + 1) % flatItems.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (flatItems.length > 0 ? (prev - 1 + flatItems.length) % flatItems.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (flatItems.length > 0 && flatItems[selectedIndex]) {
        handleActivate(flatItems[selectedIndex]);
      } else if (query.trim()) {
        handleViewAll();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  // Scroll active item into view
  useEffect(() => {
    if (resultsContainerRef.current) {
      const activeElement = resultsContainerRef.current.querySelector('[data-active="true"]');
      if (activeElement) {
        activeElement.scrollIntoView({ block: "nearest" });
      }
    }
  }, [selectedIndex]);

  const hasResults = flatItems.length > 0;
  const isQuerying = query.trim().length >= 2;

  const counts = {
    tracks: results.songs.length,
    artists: results.artists.length,
    movies: results.movies.length,
    albums: results.albums.length,
    playlists: results.playlists.length,
  };

  // Grouped items by section when "all" tab is active
  const groupedSections = useMemo<Array<{ title: string; icon?: React.ReactNode; items: FlatResultItem[] }>>(() => {
    if (activeTab !== "all") {
      return [{ title: "", items: flatItems }];
    }
    const sections: Array<{ title: string; icon?: React.ReactNode; items: FlatResultItem[] }> = [];
    
    const trackItems = flatItems.filter((i) => i.type === "track");
    if (trackItems.length > 0) {
      sections.push({ title: "Songs", icon: <Music className="size-3.5 text-cyan-400" />, items: trackItems });
    }

    const artistItems = flatItems.filter((i) => i.type === "artist");
    if (artistItems.length > 0) {
      sections.push({ title: "Artists", icon: <Users className="size-3.5 text-cyan-300" />, items: artistItems });
    }

    const movieItems = flatItems.filter((i) => i.type === "movie");
    if (movieItems.length > 0) {
      sections.push({ title: "Movies & Soundtracks", icon: <Film className="size-3.5 text-amber-400" />, items: movieItems });
    }

    const albumItems = flatItems.filter((i) => i.type === "album");
    if (albumItems.length > 0) {
      sections.push({ title: "Albums", icon: <Disc3 className="size-3.5 text-violet-300" />, items: albumItems });
    }

    const playlistItems = flatItems.filter((i) => i.type === "playlist");
    if (playlistItems.length > 0) {
      sections.push({ title: "Playlists", icon: <ListMusic className="size-3.5 text-indigo-400" />, items: playlistItems });
    }

    return sections;
  }, [activeTab, flatItems]);

  const TABS: { id: CategoryTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: flatItems.length },
    { id: "tracks", label: "Songs", count: counts.tracks },
    { id: "artists", label: "Artists", count: counts.artists },
    { id: "movies", label: "Soundtracks & Movies", count: counts.movies },
    { id: "albums", label: "Albums", count: counts.albums },
    { id: "playlists", label: "Playlists", count: counts.playlists },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="w-[calc(100vw-1.5rem)] sm:w-full sm:max-w-3xl max-h-[90vh] sm:max-h-[85vh] p-0 overflow-hidden border border-[#263451] bg-[#080B16]/98 backdrop-blur-3xl shadow-[0_0_60px_rgba(6,182,212,0.22),0_25px_70px_rgba(0,0,0,0.98)] rounded-2xl sm:rounded-3xl text-tx-primary top-[5%] sm:top-[8%] translate-y-0"
      >
        <DialogTitle className="sr-only">TuneX Music Search & Command Center</DialogTitle>
        <DialogDescription className="sr-only">
          Search songs, artists, albums, movie soundtracks, and playlists
        </DialogDescription>

        {/* Ambient top neon cyber glow bar */}
        <div className="h-1 w-full bg-gradient-to-r from-[#6366F1] via-[#06B6D4] to-[#8B5CF6] shadow-[0_0_16px_rgba(6,182,212,0.9)]" />

        {/* 1. Futuristic Search Input Bar */}
        <div className="relative flex items-center px-3.5 py-3 sm:px-5 sm:py-3.5 border-b border-[#263451] gap-3 bg-[#0D1426]/95">
          <div className="grid size-9 sm:size-10 place-items-center rounded-xl bg-gradient-to-br from-[#06B6D4]/20 to-[#6366F1]/15 border border-[#06B6D4]/35 text-[#06B6D4] shadow-[0_0_14px_rgba(6,182,212,0.3)] shrink-0">
            {loading ? (
              <Loader2 className="size-4.5 animate-spin text-cyan-300" />
            ) : (
              <Search className="size-4.5 text-cyan-300 drop-shadow-[0_0_6px_rgba(6,182,212,0.7)]" />
            )}
          </div>

          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search songs, artists, albums, movie soundtracks... (e.g. 'Aari Aari')"
            aria-label="Search TuneX Catalogue"
            autoComplete="off"
            spellCheck={false}
            className="flex-1 bg-transparent text-sm sm:text-base font-medium text-slate-100 placeholder:text-violet-300/40 outline-none caret-cyan-400 min-w-0"
          />

          {query && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    handleQueryChange("");
                    inputRef.current?.focus();
                  }}
                  className="size-7.5 rounded-lg text-violet-300/60 hover:text-cyan-200 hover:bg-violet-500/20 transition-colors shrink-0"
                  aria-label="Clear search input"
                >
                  <X className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={6} className="bg-[#17152e] text-cyan-200 border border-violet-500/30 text-xs">
                Clear input
              </TooltipContent>
            </Tooltip>
          )}

          <div className="hidden sm:flex items-center gap-1.5 shrink-0 select-none">
            <Badge
              variant="outline"
              className="px-2 py-0.5 rounded-md bg-violet-500/15 border-violet-500/30 text-[10px] font-mono text-cyan-300/90 shadow-[0_0_8px_rgba(6,182,212,0.15)]"
            >
              ESC
            </Badge>
          </div>
        </div>

        {/* 2. Category Filter Pills */}
        {isQuerying && (
          <div className="flex items-center gap-1.5 px-3.5 py-2 sm:px-5 border-b border-[#263451] overflow-x-auto scrollbar-hidden bg-[#0D1426]/95">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSelectedIndex(0);
                  }}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer",
                    active
                      ? "bg-gradient-to-r from-cyan-500/25 to-violet-600/25 border border-cyan-400/50 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.25)]"
                      : "text-violet-300/60 hover:text-cyan-200 hover:bg-violet-500/10 border border-transparent"
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={cn(
                        "px-1.5 py-0.2 rounded-full text-[10px] font-mono",
                        active ? "bg-cyan-400/30 text-cyan-100" : "bg-violet-500/15 text-violet-300/70"
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* 3. Main Results & Discovery Area */}
        <ScrollArea className="max-h-[58vh] p-3 sm:p-4">
          <div ref={resultsContainerRef} className="space-y-4">
            {/* Loading Skeleton */}
            {loading && (
              <div className="space-y-2 py-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-violet-950/20 border border-violet-500/15 animate-pulse"
                  >
                    <Skeleton className="size-11 sm:size-12 rounded-xl bg-violet-500/20 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/3 bg-violet-500/25" />
                      <Skeleton className="h-3 w-1/2 bg-violet-500/15" />
                    </div>
                    <Skeleton className="h-7 w-16 rounded-lg bg-violet-500/15" />
                  </div>
                ))}
              </div>
            )}

            {/* Active Results List */}
            {!loading && isQuerying && hasResults && (
              <div className="space-y-4">
                {groupedSections.map((sec, secIdx) => (
                  <div key={sec.title || `sec-${secIdx}`} className="space-y-1.5">
                    {sec.title && (
                      <div className="flex items-center gap-2 px-1 pt-1 pb-0.5">
                        {sec.icon}
                        <span className="font-display text-[11px] font-bold uppercase tracking-wider text-cyan-300/80">
                          {sec.title}
                        </span>
                        <Separator className="flex-1 bg-violet-500/15 ml-2" />
                      </div>
                    )}

                    {sec.items.map((item) => {
                      const isSelected = item.globalIndex === selectedIndex;
                      return (
                        <div
                          key={item.key}
                          data-active={isSelected}
                          onClick={() => handleActivate(item)}
                          onMouseEnter={() => setSelectedIndex(item.globalIndex)}
                          className={cn(
                            "group flex items-center justify-between gap-3 p-2 sm:p-2.5 rounded-2xl cursor-pointer transition-all duration-150 border",
                            isSelected
                              ? "bg-gradient-to-r from-cyan-950/70 via-violet-950/50 to-[#0c0828]/90 border-cyan-400/60 shadow-[0_0_20px_rgba(6,182,212,0.25)]"
                              : "bg-white/[0.02] border-transparent hover:bg-white/[0.04] hover:border-violet-500/20"
                          )}
                        >
                          {/* Media Artwork / Icon */}
                          <div className="relative size-11 sm:size-12 rounded-xl overflow-hidden bg-gradient-to-br from-violet-900/40 to-cyan-950/40 border border-violet-500/25 shrink-0 flex items-center justify-center">
                            {item.imageUrl ? (
                              <SafeImage
                                src={item.imageUrl}
                                alt={item.title}
                                fill
                                className="object-cover"
                              />
                            ) : item.type === "track" ? (
                              <Music className="size-5 text-cyan-400" />
                            ) : item.type === "artist" ? (
                              <Users className="size-5 text-cyan-300" />
                            ) : item.type === "movie" ? (
                              <Film className="size-5 text-amber-400" />
                            ) : item.type === "album" ? (
                              <Disc3 className="size-5 text-violet-300" />
                            ) : item.type === "navigation" ? (
                              <Compass className="size-5 text-cyan-400" />
                            ) : (
                              <ListMusic className="size-5 text-cyan-400" />
                            )}

                            {/* Play overlay for tracks */}
                            {item.type === "track" && item.songData?.audio_url && (
                              <div
                                className={cn(
                                  "absolute inset-0 bg-black/60 grid place-items-center transition-opacity",
                                  isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                                )}
                              >
                                <Play className="size-5 fill-cyan-300 text-cyan-300" />
                              </div>
                            )}
                          </div>

                          {/* Metadata text */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 sm:gap-2">
                              <p
                                className={cn(
                                  "font-display text-sm font-semibold truncate transition-colors",
                                  isSelected ? "text-cyan-200" : "text-slate-100 group-hover:text-cyan-200"
                                )}
                              >
                                {item.title}
                              </p>
                              {item.isVerified && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <CheckCircle2 className="size-3.5 text-cyan-400 shrink-0" />
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="bg-[#17152e] text-cyan-200 border border-violet-500/30 text-[10px]">
                                    Verified Artist
                                  </TooltipContent>
                                </Tooltip>
                              )}
                              {item.badge && (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "hidden sm:inline-flex px-1.5 py-0 rounded text-[9.5px] font-mono uppercase tracking-wider shrink-0",
                                    item.badge === "Soundtrack"
                                      ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                                      : "bg-violet-500/15 border-violet-500/30 text-violet-300"
                                  )}
                                >
                                  {item.badge}
                                </Badge>
                              )}
                            </div>
                            <p className="font-sans text-xs text-violet-300/60 group-hover:text-violet-300/80 truncate mt-0.5">
                              {item.subtitle}
                            </p>
                          </div>

                          {/* Duration badge for playable tracks */}
                          {item.duration && (
                            <span className="hidden md:inline-flex items-center gap-1 font-mono text-[11px] text-cyan-300/80 bg-cyan-500/10 border border-cyan-500/25 px-2 py-0.5 rounded-md shrink-0">
                              <Clock className="size-3 text-cyan-400" />
                              {item.duration}
                            </span>
                          )}

                          {/* Action pill / Shortcut indicator */}
                          <div className="flex items-center gap-2 shrink-0">
                            {item.type === "track" ? (
                              <Button
                                type="button"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (item.songData) handlePlaySong(item.songData);
                                }}
                                className={cn(
                                  "h-8 px-3 rounded-xl font-display text-xs font-bold transition-all cursor-pointer",
                                  isSelected
                                    ? "bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.6)]"
                                    : "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500 hover:text-black"
                                )}
                              >
                                <Play className="size-3.5 fill-current mr-1" />
                                <span>Play</span>
                              </Button>
                            ) : (
                              <div className="flex items-center gap-1 text-xs text-violet-300/50 group-hover:text-cyan-300 pr-1">
                                <span className="hidden sm:inline text-[11px] font-mono">View</span>
                                <ArrowRight className="size-3.5" />
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}

            {/* No Results Found */}
            {!loading && isQuerying && !hasResults && (
              <div className="py-10 px-4 text-center space-y-4">
                <div className="size-14 mx-auto rounded-2xl bg-violet-500/10 border border-violet-500/20 grid place-items-center text-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.15)]">
                  <Search className="size-6 text-cyan-400/80" />
                </div>
                <div>
                  <p className="text-base font-bold text-slate-100">
                    No matches found for &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-xs text-violet-300/60 max-w-sm mx-auto mt-1 leading-relaxed">
                    Check your spelling, or explore verified music catalogue recommendations below.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleQueryChange("Aari Aari")}
                    className="px-3 py-1 rounded-xl bg-violet-500/15 border border-violet-500/30 text-xs text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer"
                  >
                    &ldquo;Aari Aari&rdquo;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQueryChange("A. R. Rahman")}
                    className="px-3 py-1 rounded-xl bg-violet-500/15 border border-violet-500/30 text-xs text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer"
                  >
                    &ldquo;A. R. Rahman&rdquo;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQueryChange("Sonu Nigam")}
                    className="px-3 py-1 rounded-xl bg-violet-500/15 border border-violet-500/30 text-xs text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer"
                  >
                    &ldquo;Sonu Nigam&rdquo;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQueryChange("Shilpa Rao")}
                    className="px-3 py-1 rounded-xl bg-violet-500/15 border border-violet-500/30 text-xs text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer"
                  >
                    &ldquo;Shilpa Rao&rdquo;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQueryChange("Pathaan")}
                    className="px-3 py-1 rounded-xl bg-violet-500/15 border border-violet-500/30 text-xs text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer"
                  >
                    &ldquo;Pathaan&rdquo;
                  </button>
                </div>
              </div>
            )}

            {/* Idle / Default Screen: Recent Searches + Trending Highlights */}
            {!isQuerying && (
              <div className="space-y-5">
                {/* Recent Searches */}
                {recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2.5 px-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-300/70">
                        <Clock className="size-3.5 text-cyan-400" />
                        <span>Recent Searches</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          clearLocalRecent();
                          setRecentSearches([]);
                        }}
                        className="h-6 px-2 text-[11px] text-violet-400/60 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Clear search history"
                      >
                        <Trash2 className="size-3 mr-1" />
                        <span>Clear History</span>
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((term) => (
                        <div
                          key={term}
                          className="group flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-xl bg-violet-500/10 hover:bg-cyan-500/20 border border-violet-500/20 hover:border-cyan-500/40 text-xs font-medium text-violet-200 hover:text-cyan-200 transition-all cursor-pointer"
                          onClick={() => handleQueryChange(term)}
                        >
                          <Clock className="size-3 text-violet-400 group-hover:text-cyan-300" />
                          <span>{term}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const updated = removeSingleRecent(term);
                              setRecentSearches(updated);
                            }}
                            className="p-1 rounded-md text-violet-400/50 hover:text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer"
                            title="Remove item"
                          >
                            <X className="size-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Trending In TuneX Music Catalogue */}
                <div>
                  <div className="flex items-center gap-1.5 mb-2.5 px-1 text-xs font-bold uppercase tracking-wider text-cyan-400">
                    <TrendingUp className="size-3.5" />
                    <span>Trending Music & Soundtracks</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {/* Trending Tracks */}
                    {trendingSongs.slice(0, 4).map((song) => (
                      <div
                        key={`trend-${song.id}`}
                        onClick={() => handlePlaySong(song)}
                        className="group flex items-center gap-3 p-2 rounded-2xl bg-white/[0.02] hover:bg-cyan-500/10 border border-violet-500/15 hover:border-cyan-500/40 cursor-pointer transition-all"
                      >
                        <div className="relative size-10 rounded-xl overflow-hidden bg-violet-950/40 border border-violet-500/20 shrink-0 flex items-center justify-center">
                          {song.cover_url ? (
                            <SafeImage src={song.cover_url} alt={song.title} fill className="object-cover" />
                          ) : (
                            <Music className="size-4 text-cyan-400" />
                          )}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <Play className="size-4 fill-cyan-300 text-cyan-300" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-display text-xs font-bold text-slate-100 group-hover:text-cyan-200 truncate">
                            {song.title}
                          </p>
                          <p className="font-sans text-[11px] text-violet-300/60 truncate">
                            {song.artist}
                          </p>
                        </div>
                      </div>
                    ))}

                    {/* Trending Soundtracks (verified only) */}
                    {trendingMovies.filter((m) => m.has_soundtrack).slice(0, 2).map((movie) => (
                      <div
                        key={`trend-movie-${movie.id}`}
                        onClick={() => {
                          saveLocalRecent(movie.name);
                          onClose();
                          router.push(sanitizeUrl("/movies", movie.slug || movie.id));
                        }}
                        className="group flex items-center gap-3 p-2 rounded-2xl bg-white/[0.02] hover:bg-violet-500/15 border border-violet-500/15 hover:border-violet-400/40 cursor-pointer transition-all"
                      >
                        <div className="relative size-10 rounded-xl overflow-hidden bg-violet-950/40 border border-violet-500/20 shrink-0 flex items-center justify-center">
                          {movie.poster_url ? (
                            <SafeImage src={movie.poster_url} alt={movie.name} fill className="object-cover" />
                          ) : (
                            <Film className="size-4 text-amber-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-display text-xs font-bold text-slate-100 group-hover:text-cyan-200 truncate">
                            {movie.name}
                          </p>
                          <p className="font-sans text-[11px] text-violet-300/60 truncate">
                            {movie.song_count ? `Soundtrack • ${movie.song_count} track${movie.song_count === 1 ? "" : "s"}` : (movie.release_year ? `Movie • ${movie.release_year}` : "Movie")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Popular Artists */}
                {trendingArtists.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1.5 mb-2.5 px-1 text-xs font-bold uppercase tracking-wider text-cyan-400">
                      <Users className="size-3.5" />
                      <span>Popular Artists</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {trendingArtists.slice(0, 6).map((artist) => (
                        <button
                          key={`trend-artist-${artist.id}`}
                          type="button"
                          onClick={() => {
                            saveLocalRecent(artist.display_name || artist.name);
                            onClose();
                            router.push(sanitizeUrl("/artists", artist.slug || artist.id));
                          }}
                          className="flex items-center gap-2 p-1.5 pr-3 rounded-full bg-violet-500/10 hover:bg-cyan-500/20 border border-violet-500/20 hover:border-cyan-500/40 text-xs font-medium text-violet-200 transition-all cursor-pointer"
                        >
                          <div className="relative size-6 rounded-full overflow-hidden bg-violet-950">
                            {artist.photo_url ? (
                              <SafeImage src={artist.photo_url} alt={artist.name} fill className="object-cover" />
                            ) : (
                              <Users className="size-3 text-cyan-400 m-auto" />
                            )}
                          </div>
                          <span>{artist.display_name || artist.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Navigation Commands */}
                <div>
                  <div className="flex items-center gap-1.5 mb-2 px-1 text-xs font-bold uppercase tracking-wider text-violet-400/70">
                    <Compass className="size-3.5 text-violet-400" />
                    <span>Platform Navigation</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push("/explore");
                      }}
                      className="flex items-center gap-2 p-2 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 text-xs font-medium text-violet-200 transition-colors cursor-pointer"
                    >
                      <Compass className="size-3.5 text-cyan-400" />
                      <span>Explore</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push("/favorites");
                      }}
                      className="flex items-center gap-2 p-2 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 text-xs font-medium text-violet-200 transition-colors cursor-pointer"
                    >
                      <Heart className="size-3.5 text-rose-400" />
                      <span>Liked Songs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push("/library");
                      }}
                      className="flex items-center gap-2 p-2 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 text-xs font-medium text-violet-200 transition-colors cursor-pointer"
                    >
                      <ListMusic className="size-3.5 text-indigo-400" />
                      <span>Library</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push("/search");
                      }}
                      className="flex items-center gap-2 p-2 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 text-xs font-medium text-violet-200 transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="size-3.5 text-cyan-400" />
                      <span>Advanced Filters</span>
                    </button>
                  </div>
                </div>

                {isAdminContext && (
                  <div className="mt-4">
                    <div className="flex items-center gap-1.5 mb-2 px-1 text-xs font-bold uppercase tracking-wider text-cyan-400/80">
                      <Shield className="size-3.5 text-cyan-400" />
                      <span>Admin Quick Actions</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push("/admin/system-health");
                        }}
                        className="flex items-center gap-2 p-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 text-xs font-medium text-cyan-200 transition-colors cursor-pointer"
                      >
                        <HeartPulse className="size-3.5 text-cyan-400" />
                        <span>System Health</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push("/admin/activity-logs");
                        }}
                        className="flex items-center gap-2 p-2 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 text-xs font-medium text-violet-200 transition-colors cursor-pointer"
                      >
                        <Activity className="size-3.5 text-violet-400" />
                        <span>Activity Logs</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push("/admin/import-export");
                        }}
                        className="flex items-center gap-2 p-2 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 text-xs font-medium text-violet-200 transition-colors cursor-pointer"
                      >
                        <FileSpreadsheet className="size-3.5 text-indigo-400" />
                        <span>Import / Export</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push("/admin/media");
                        }}
                        className="flex items-center gap-2 p-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 text-xs font-medium text-cyan-200 transition-colors cursor-pointer"
                      >
                        <FolderSync className="size-3.5 text-cyan-400" />
                        <span>Media Assets</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        {/* 4. Footer Bar */}
        <div className="flex items-center justify-between px-3.5 py-2.5 sm:px-5 sm:py-3 border-t border-[#263451] bg-[#0D1426]/95 text-xs text-[#8291AA]">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-mono text-[11px]">
              <Kbd>↑↓</Kbd>
              <span className="hidden sm:inline">Navigate</span>
            </span>
            <span className="flex items-center gap-1 font-mono text-[11px]">
              <Kbd>↵</Kbd>
              <span className="hidden sm:inline">Play / Open</span>
            </span>
            <span className="flex items-center gap-1 font-mono text-[11px]">
              <Kbd>ESC</Kbd>
              <span className="hidden sm:inline">Close</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            {query.trim() && (
              <button
                type="button"
                onClick={handleViewAll}
                className="flex items-center gap-1.5 font-display text-xs font-bold text-cyan-300 hover:text-cyan-200 hover:underline transition-colors cursor-pointer"
              >
                <span>View full results</span>
                <ArrowRight className="size-3.5" />
              </button>
            )}

            {isAdminContext ? (
              <Badge variant="violet" className="text-[10px] font-mono px-2">
                ADMIN CONSOLE
              </Badge>
            ) : (
              <span className="text-[11px] font-mono text-cyan-300/70 hidden sm:inline">
                TuneX Command Palette
              </span>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default CommandPalette;
