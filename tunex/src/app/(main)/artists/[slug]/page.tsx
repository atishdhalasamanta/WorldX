"use client";

import { useState, useEffect, useCallback, use } from "react";
import { motion, AnimatePresence } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { isAllowedImageSrc } from "@/lib/image-hosts";
import { formatDuration } from "@/lib/utils";
import {
  Play,
  Pause,
  Users,
  ArrowLeft,
  Music2,
  Disc3,
  ExternalLink,
  Shuffle,
  Heart,
  Album,
  Film,
  Video,
  UserPlus,
  Share2,
  MoreHorizontal,
  HeartOff,
  Link2,
  AlertTriangle,
  Copy,
  MessageCircle,
  CheckCircle,
  Clock,
  Globe,
  Calendar,
  Loader2,
} from "lucide-react";
import { FaInstagram, FaFacebook, FaTwitter, FaYoutube } from "react-icons/fa";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";

interface Artist {
  id: string;
  name: string;
  slug: string;
  display_name?: string;
  photo_url?: string;
  banner_url?: string;
  cover_image_url?: string;
  bio?: string;
  country?: string;
  genres?: string[];
  instagram_url?: string | null;
  facebook_url?: string | null;
  twitter_url?: string | null;
  threads_url?: string | null;
  youtube_url?: string | null;
  website_url?: string | null;
  followers: number;
  plays: number;
  is_verified: boolean;
  is_featured: boolean;
  created_at: string;
}

interface DbSong {
  id: string;
  title: string;
  artist: string;
  artist_id?: string;
  cover_url?: string;
  audio_url?: string;
  duration?: number;
  plays: number;
  has_video?: boolean;
  has_lyrics?: boolean;
  is_verified?: boolean;
  video_thumbnail?: string;
  video_url?: string;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  album?: string;
  genre?: string;
  movie_id?: string | null;
  created_at?: string;
}

interface Album {
  id: string;
  name: string;
  artist_id?: string;
  artist_name: string;
  cover_url?: string;
  release_date?: string;
  plays: number;
}

interface Movie {
  id: string;
  name: string;
  slug: string;
  poster_url?: string;
  release_year?: number;
  genre?: string;
}

interface RelatedArtist {
  id: string;
  name: string;
  slug?: string;
  photo_url?: string;
  genres?: string[];
  followers: number;
}

interface ArtistQueryError {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
  status?: number | null;
}

export default function ArtistDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const [artist, setArtist] = useState<Artist | null>(null);
  const [allSongs, setAllSongs] = useState<DbSong[]>([]);
  const [popularSongs, setPopularSongs] = useState<DbSong[]>([]);
  const [latestSongs, setLatestSongs] = useState<DbSong[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [videos, setVideos] = useState<DbSong[]>([]);
  const [relatedArtists, setRelatedArtists] = useState<RelatedArtist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [songsCount, setSongsCount] = useState(0);
  const [albumsCount, setAlbumsCount] = useState(0);
  const [loadingFollow, setLoadingFollow] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [shareUrl] = useState(() =>
    typeof window !== "undefined" ? window.location.href : ""
  );
  const { playSong: requestPlaySong, playCollection: requestPlayCollection } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  const [copied, setCopied] = useState(false);
  const currentSongId = currentSong?.id != null ? String(currentSong.id) : null;
  const isSongPlaying = !!currentSong && isPlaying;
  const { slug: rawSlug } = use(params);
  const slug = typeof rawSlug === "string" ? decodeURIComponent(rawSlug).trim() : "";
  const { user } = useUser();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!slug) {
        setError("Artist not found");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        let artistData: Artist | null = null;
        let artistError: ArtistQueryError | null = null;

        // 1. Primary Query: exact slug lookup
        try {
          const result = await supabase
            .from("artists")
            .select("*")
            .eq("slug", slug)
            .eq("published", true)
            .eq("is_active", true)
            .is("deleted_at", null)
            .maybeSingle();

          artistData = result.data as Artist | null;
          if (result.error) {
            artistError = result.error as ArtistQueryError;
          }
        } catch (err) {
          artistError = err instanceof Error ? { message: err.message, details: err.stack } : { message: String(err) };
        }

        // 2. Fallback: If not found and slug is a valid UUID, lookup by ID
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);
        if (!artistData && isUuid) {
          try {
            const byIdResult = await supabase
              .from("artists")
              .select("*")
              .eq("id", slug)
              .eq("published", true)
              .eq("is_active", true)
              .is("deleted_at", null)
              .maybeSingle();

            if (byIdResult.data) {
              artistData = byIdResult.data as Artist | null;
              artistError = null;
            } else if (byIdResult.error) {
              artistError = byIdResult.error as ArtistQueryError;
            }
          } catch (err) {
            artistError = err instanceof Error ? { message: err.message, details: err.stack } : { message: String(err) };
          }
        }

        // 3. Fallback: Lookup by known slug aliases and variants (e.g. ar-rahman <-> a-r-rahman, suffixed -1)
        if (!artistData) {
          try {
            const slugVariants = [
              slug,
              slug.toLowerCase(),
              slug.replace(/^-+|-+$/g, ""),
              slug.replace(/^ar-/, "a-r-"),
              slug.replace(/^a-r-/, "ar-"),
              slug.replace(/^arijit-/, "arjit-"),
              slug.replace(/^arjit-/, "arijit-"),
              `${slug}-1`,
              `${slug}-1-1`,
              `${slug}-1-1-1`,
            ];
            const uniqueVariants = Array.from(new Set(slugVariants));

            const variantResult = await supabase
              .from("artists")
              .select("*")
              .in("slug", uniqueVariants)
              .eq("published", true)
              .eq("is_active", true)
              .is("deleted_at", null)
              .limit(1);

            if (variantResult.data && variantResult.data.length > 0) {
              artistData = variantResult.data[0] as Artist;
              artistError = null;
            } else {
              // 4. Fallback: Match by name derived from slug
              const nameGuess = slug.replace(/-/g, " ").trim();
              if (nameGuess.length >= 2) {
                const byNameResult = await supabase
                  .from("artists")
                  .select("*")
                  .ilike("name", nameGuess)
                  .eq("published", true)
                  .eq("is_active", true)
                  .is("deleted_at", null)
                  .limit(1);

                if (byNameResult.data && byNameResult.data.length > 0) {
                  artistData = byNameResult.data[0] as Artist;
                  artistError = null;
                }
              }
            }
          } catch {
            // Non-critical fallback lookup error
          }
        }

        // Log comprehensive error details when an error occurred
        if (artistError) {
          console.error("Artist query error:", {
            code: artistError.code || "UNKNOWN",
            message: artistError.message || String(artistError),
            details: artistError.details || null,
            hint: artistError.hint || null,
            status: artistError.status || null,
          });
        }

        if (!artistData) {
          if (!cancelled) setError("Artist not found");
          if (!cancelled) setLoading(false);
          return;
        }

        if (!cancelled) setArtist(artistData);

        // Fetch related data in parallel with isolated error handling so no single optional query failure breaks the page
        const [
          songsData,
          albumsData,
          relatedData,
          isFollowingData,
        ] = await Promise.all([
          // 1. Fetch songs (direct by artist_id or artist credit string + junction table)
          (async (): Promise<DbSong[]> => {
            try {
              // Direct query on songs table: songs where artist_id matches OR artist name is credited
              const directResult = await supabase
                .from("songs")
                .select("*")
                .or(`artist_id.eq.${artistData.id},artist.ilike.%${artistData.name}%`)
                .eq("published", true)
                .is("deleted_at", null)
                .order("created_at", { ascending: false });

              let junctionSongs: DbSong[] = [];
              try {
                const junctionResult = await supabase
                  .from("song_artists")
                  .select(`
                    position,
                    songs!inner (*)
                  `)
                  .eq("artist_id", artistData.id)
                  .eq("songs.published", true)
                  .is("songs.deleted_at", null)
                  .order("position", { ascending: true });

                if (junctionResult.data) {
                  junctionSongs = (junctionResult.data as unknown as { position: number; songs: DbSong }[])
                    .map(d => d.songs)
                    .filter(Boolean);
                }
              } catch {
                // Table permission or RLS may block song_artists for anonymous visitors
              }

              const songsMap = new Map<string, DbSong>();
              for (const song of [...junctionSongs, ...((directResult.data as DbSong[]) || [])]) {
                if (song && song.id && !songsMap.has(song.id)) {
                  songsMap.set(song.id, song);
                }
              }
              return Array.from(songsMap.values());
            } catch (err) {
              console.warn("Failed to load songs for artist:", err);
              return [];
            }
          })(),

          // 2. Fetch albums (schema: id, name, artist_id, artist_name, cover_url, release_date, description)
          // NOTE: albums table does NOT have is_active, published, or deleted_at columns!
          (async (): Promise<{ list: Album[]; count: number }> => {
            try {
              const [listRes, countRes] = await Promise.all([
                supabase
                  .from("albums")
                  .select("*")
                  .eq("artist_id", artistData.id)
                  .order("release_date", { ascending: false })
                  .limit(6),
                supabase
                  .from("albums")
                  .select("*", { count: "exact", head: true })
                  .eq("artist_id", artistData.id),
              ]);

              return {
                list: (listRes.data as Album[]) || [],
                count: countRes.count || (listRes.data ? listRes.data.length : 0),
              };
            } catch (err) {
              console.warn("Failed to load albums for artist:", err);
              return { list: [], count: 0 };
            }
          })(),

          // 3. Fetch related artists
          (async (): Promise<RelatedArtist[]> => {
            try {
              const result = await supabase
                .from("artists")
                .select("id, name, slug, photo_url, genres, followers")
                .neq("id", artistData.id)
                .eq("published", true)
                .eq("is_active", true)
                .is("deleted_at", null)
                .limit(6);

              return (result.data as RelatedArtist[]) || [];
            } catch (err) {
              console.warn("Failed to load related artists:", err);
              return [];
            }
          })(),

          // 4. Fetch follow status
          (async (): Promise<boolean> => {
            if (!user) return false;
            try {
              const result = await supabase
                .from("artist_follows")
                .select("id")
                .eq("user_id", user.id)
                .eq("artist_id", artistData.id)
                .maybeSingle();

              return !!result.data;
            } catch {
              return false;
            }
          })(),
        ]);

        if (cancelled) return;

        setAllSongs(songsData);
        setSongsCount(songsData.length);
        setAlbums(albumsData.list);
        setAlbumsCount(albumsData.count);
        setRelatedArtists(relatedData);
        setIsFollowing(isFollowingData);
        setFollowersCount(artistData.followers || 0);

        if (songsData.length >= 6) {
          const popular = [...songsData].sort((a, b) => (b.plays || 0) - (a.plays || 0)).slice(0, 5);
          const latest = [...songsData].sort((a, b) => {
            const da = new Date(a.created_at || 0).getTime();
            const db = new Date(b.created_at || 0).getTime();
            return db - da;
          }).slice(0, 5);
          setPopularSongs(popular);
          setLatestSongs(latest);
        } else {
          setPopularSongs([]);
          setLatestSongs([]);
        }

        setVideos(songsData.filter((s) => s.has_video) as DbSong[]);

        // 5. Fetch associated movies from songs' movie_ids
        const uniqueMovieIds = Array.from(
          new Set(
            songsData
              .map((s) => s.movie_id)
              .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
          )
        );

        if (uniqueMovieIds.length > 0) {
          try {
            // Note: movies table schema: id, name, poster_url, banner_url, release_year, language, genre, description, trailer_url
            // Does NOT contain published or is_active columns!
            const { data: moviesData } = await supabase
              .from("movies")
              .select("*")
              .in("id", uniqueMovieIds)
              .limit(6);

            if (!cancelled && moviesData) {
              setMovies(moviesData as Movie[]);
            }
          } catch (err) {
            console.warn("Failed to load movies for songs:", err);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load artist:", err);
          setError(err instanceof Error ? err.message : "Failed to load artist");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [slug, user]);

  const handlePlaySong = useCallback(
    (song: DbSong) => {
      const playerSong = mapDbSongToPlayer(song);
      requestPlaySong(playerSong, { openFullScreen: true });
    },
    [requestPlaySong]
  );

  const handlePlayAll = useCallback(async () => {
    const sourceSongs = allSongs.length >= 6 ? popularSongs.length > 0 ? popularSongs : allSongs : allSongs;
    if (sourceSongs.length === 0) return;

    const playerSongs = sourceSongs.map(mapDbSongToPlayer);
    requestPlayCollection(playerSongs, 0);
  }, [allSongs, popularSongs, requestPlayCollection]);

  const handleShuffle = useCallback(async () => {
    const sourceSongs = allSongs.length >= 6 ? popularSongs.length > 0 ? popularSongs : allSongs : allSongs;
    if (sourceSongs.length === 0) return;

    const shuffled = [...sourceSongs].sort(() => Math.random() - 0.5);
    const playerSongs = shuffled.map(mapDbSongToPlayer);
    requestPlayCollection(playerSongs, 0);
  }, [allSongs, popularSongs, requestPlayCollection]);

  const handleFollow = useCallback(async () => {
    if (!user) {
      toast.error("Please sign in to follow artists");
      return;
    }
    if (!artist) return;

    const wasFollowing = isFollowing;
    const prevFollowers = followersCount;

    setLoadingFollow(true);

    if (wasFollowing) {
      setIsFollowing(false);
      setFollowersCount((prev) => Math.max(prev - 1, 0));
    } else {
      setIsFollowing(true);
      setFollowersCount((prev) => prev + 1);
    }

    try {
      if (wasFollowing) {
        const { error } = await supabase
          .from("artist_follows")
          .delete()
          .eq("artist_id", artist.id)
          .eq("user_id", user.id);

        if (error) throw error;
        toast.success(`Unfollowed ${artist.name}`);
      } else {
        const { error } = await supabase
          .from("artist_follows")
          .insert({
            artist_id: artist.id,
            user_id: user.id,
          });

        if (error) throw error;
        toast.success(`Now following ${artist.name}`);
      }
    } catch (err) {
      setIsFollowing(wasFollowing);
      setFollowersCount(prevFollowers);
      console.error("Failed to toggle follow:", err);
      toast.error("Failed to update follow status");
    } finally {
      setLoadingFollow(false);
    }
  }, [user, artist, isFollowing, followersCount]);

  const handleShare = useCallback(async () => {
    const shareData = {
      title: `${artist?.name} - TuneX`,
      text: `Check out ${artist?.name} on TuneX!`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        setShareOpen(true);
      }
    } catch {
      setShareOpen(true);
    }
  }, [artist, shareUrl]);

  const copyToClipboard = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  }, [shareUrl]);

  const shareToTwitter = useCallback(() => {
    const text = encodeURIComponent(`Check out ${artist?.name} on TuneX!`);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(shareUrl)}`, "_blank");
  }, [artist, shareUrl]);

  const shareToFacebook = useCallback(() => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, "_blank");
  }, [shareUrl]);

  const shareToWhatsApp = useCallback(() => {
    const text = encodeURIComponent(`Check out ${artist?.name} on TuneX! ${shareUrl}`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  }, [artist, shareUrl]);

  const validateUrl = (url: string | null | undefined): boolean => {
    if (!url) return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  };

  const formatFollowers = (count: number) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return `${count}`;
  };

  const formatNumber = (count: number) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return `${count}`;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const isNewSong = (createdAt?: string) => {
    if (!createdAt) return false;
    const songDate = new Date(createdAt);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return songDate > weekAgo;
  };

  const renderSongCard = (song: DbSong, index: number) => {
    const isCurrentSong = currentSongId === song.id;
    const isCurrentlyPlaying = isCurrentSong && isSongPlaying;
    const isCurrentInPlayer = currentSongId === song.id;

    return (
      <motion.div
        key={song.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        onClick={() => handlePlaySong(song)}
        className={`group relative flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all duration-200 ${
          isCurrentInPlayer
            ? "bg-violet-500/15 border border-violet-400/30 shadow-[0_0_15px_rgba(124, 56, 237,0.15)]"
            : "bg-cyan-500/5 border border-cyan-500/10 hover:bg-cyan-500/10 hover:border-cyan-500/20 hover:shadow-[0_0_20px_rgba(124, 56, 237,0.2)]"
        }`}
      >
        <div className="relative w-12 h-12 md:w-14 md:h-14 rounded-lg overflow-hidden bg-[#0f021a] shrink-0">
          {song.cover_url && isAllowedImageSrc(song.cover_url) ? (
            <SafeImage
              src={song.cover_url}
              alt={song.title}
              fill
              className="object-cover"
              sizes="56px"
            />
          ) : song.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={song.cover_url}
              alt={song.title}
              className="object-cover w-full h-full"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-violet-600/20 to-cyan-800/20 flex items-center justify-center">
              <Music2 className="w-5 h-5 text-violet-400/40" />
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
            {isCurrentlyPlaying ? (
              <Pause className="w-5 h-5 text-tx-primary" />
            ) : (
              <Play className="w-5 h-5 text-tx-primary fill-current ml-0.5" />
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h3
            className={`truncate text-sm md:text-base font-medium ${
              isCurrentInPlayer ? "text-violet-300" : "text-tx-heading"
            }`}
          >
            {song.title}
          </h3>
          <p className="truncate text-xs md:text-sm text-violet-200/70">
            {song.artist}
            {song.album && ` • ${song.album}`}
          </p>
        </div>

        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          {isNewSong(song.created_at) && (
            <span className="hidden md:inline-flex items-center px-2 py-1 rounded-lg bg-violet-500/25 text-violet-200 text-[10px] font-bold">
              NEW
            </span>
          )}
          {song.has_video && (
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/25 text-cyan-300 text-[10px] font-bold">
              VIDEO
            </span>
          )}
          <span className="text-xs text-violet-300/60 w-10 text-right">
            {formatDuration(song.duration)}
          </span>
        </div>
      </motion.div>
    );
  };

  if (loading) {
    return (
      <div className="w-full bg-gradient-to-b from-violet-950 via-violet-900 to-violet-950 pt-10 pb-20">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-10 h-10 rounded-full bg-[#0f021a] animate-pulse" />
            <div className="h-8 w-48 bg-[#0f021a] rounded animate-pulse" />
          </div>
          <div className="flex flex-col md:flex-row gap-6 mb-8">
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-[#0f021a]/50 animate-pulse shrink-0" />
            <div className="flex-1 space-y-4">
              <div className="h-8 w-64 bg-[#0f021a]/50 rounded animate-pulse" />
              <div className="h-4 w-48 bg-[#0f021a]/50 rounded animate-pulse" />
              <div className="flex gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 w-24 bg-[#0f021a]/50 rounded-full animate-pulse" />
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 bg-[#0f021a]/50 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-20 bg-[#0f021a]/50 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className="w-full flex items-center justify-center py-20 px-4">
        <div className="text-center max-w-md">
          <Music2 className="mx-auto mb-4 w-16 h-16 text-violet-400/30" />
          <h1 className="text-2xl font-bold text-tx-heading mb-2">
            {error === "Artist not found" ? "Artist not found" : "Something went wrong"}
          </h1>
          <p className="text-violet-300/70 mb-6">
            {error === "Artist not found"
              ? "The artist you're looking for doesn't exist or has been removed."
              : error || "Failed to load artist details."}
          </p>
          <Link
            href="/artists"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-violet-600 to-cyan-600 text-cyan-100 rounded-xl hover:from-violet-700 hover:to-cyan-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse Artists
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#07050a] flex flex-col">
      <div className="relative max-w-7xl mx-auto w-full">
        {/* Hero Section */}
        <div className="relative min-h-[400px] md:min-h-[460px] pb-12 flex flex-col justify-between overflow-hidden">
          {(artist.cover_image_url || artist.banner_url) && (
            <div className="absolute inset-0">
              {isAllowedImageSrc(artist.cover_image_url || artist.banner_url) ? (
                <SafeImage
                  src={artist.cover_image_url || artist.banner_url || ""}
                  alt={artist.name}
                  fill
                  className="object-cover object-center opacity-75"
                  priority
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={artist.cover_image_url || artist.banner_url || ""}
                  alt={artist.name}
                  className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
                  style={{ objectFit: "cover" }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/20 to-[#07050a]" />
              <div className="absolute inset-0 bg-gradient-to-r from-violet-600/25 via-transparent to-violet-600/25" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07050a] via-transparent to-transparent" />
            </div>
          )}

          <div className="relative max-w-7xl mx-auto px-4 md:px-8 pt-6">
            <Link
              href="/artists"
              className="inline-flex items-center gap-2 text-sm text-tx-link/70 hover:text-tx-hover transition-colors mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Artists
            </Link>
          </div>

          <div className="relative max-w-7xl mx-auto px-4 md:px-8 flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-8">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="relative w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden ring-4 ring-cyan-500/20 shadow-[0_0_40px_rgba(124, 56, 237,0.35)] shrink-0"
            >
              {artist.photo_url ? (
                isAllowedImageSrc(artist.photo_url) ? (
                  <SafeImage
                    src={artist.photo_url}
                    alt={artist.name}
                    fill
                    className="object-cover"
                    priority
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={artist.photo_url}
                    alt={artist.name}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-violet-600 to-cyan-800 flex items-center justify-center">
                  <span className="text-5xl font-bold text-tx-heading">
                    {artist.name.charAt(0)}
                  </span>
                </div>
              )}
              {artist.is_verified && (
                <div className="absolute bottom-2 right-2 bg-sky-500 text-cyan-100 p-2 rounded-full shadow-lg">
                  <CheckCircle className="w-4 h-4" />
                </div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-center md:text-left flex-1 min-w-0"
            >
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
                <h1 className="text-3xl md:text-5xl font-bold text-tx-heading truncate drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
                  {artist.display_name || artist.name}
                </h1>
                {artist.is_featured && (
                  <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cyan-500/15 backdrop-blur-md border border-cyan-500/25 text-cyan-100 text-xs font-medium">
                    Featured
                  </span>
                )}
                {artist.is_verified && (
                  <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-500/25 backdrop-blur-md border border-sky-400/40 text-sky-100 text-xs font-medium">
                    Verified
                  </span>
                )}
              </div>
              <p className="text-tx-metadata/80 text-lg mb-1 font-medium">Artist</p>
              <p className="text-violet-200/70 text-sm mb-4">
                {formatFollowers(followersCount)} followers • {songsCount} {songsCount === 1 ? "song" : "songs"} • {formatNumber(artist.plays || 0)} plays
              </p>

               <div className="flex items-center justify-center md:justify-start gap-2">
                 {(validateUrl(artist.instagram_url) || validateUrl(artist.facebook_url) || validateUrl(artist.twitter_url) ||
                   validateUrl(artist.threads_url) || validateUrl(artist.youtube_url) || validateUrl(artist.website_url)) && (
                   <div className="flex items-center gap-2">
                     {validateUrl(artist.instagram_url) && (
                       <a
                         href={artist.instagram_url ?? undefined}
                         target="_blank"
                         rel="noopener noreferrer"
                         className="p-2 rounded-full bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/20 hover:bg-indigo-500/30 text-cyan-100 hover:text-indigo-300 transition-colors"
                         title="Instagram"
                       >
                         <FaInstagram className="w-4 h-4" />
                       </a>
                     )}
                     {validateUrl(artist.facebook_url) && (
                       <a
                         href={artist.facebook_url ?? undefined}
                         target="_blank"
                         rel="noopener noreferrer"
                         className="p-2 rounded-full bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/20 hover:bg-blue-500/30 text-cyan-100 hover:text-blue-300 transition-colors"
                         title="Facebook"
                       >
                         <FaFacebook className="w-4 h-4" />
                       </a>
                     )}
                     {validateUrl(artist.twitter_url) && (
                       <a
                         href={artist.twitter_url ?? undefined}
                         target="_blank"
                         rel="noopener noreferrer"
                         className="p-2 rounded-full bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/20 hover:bg-sky-500/30 text-cyan-100 hover:text-sky-300 transition-colors"
                         title="Twitter/X"
                       >
                         <FaTwitter className="w-4 h-4" />
                       </a>
                     )}
                     {validateUrl(artist.threads_url) && (
                       <a
                         href={artist.threads_url ?? undefined}
                         target="_blank"
                         rel="noopener noreferrer"
                         className="p-2 rounded-full bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/20 hover:bg-cyan-500/20 text-cyan-100 hover:text-cyan-100 transition-colors"
                         title="Threads"
                       >
                         <ExternalLink className="w-4 h-4" />
                       </a>
                     )}
                     {validateUrl(artist.youtube_url) && (
                       <a
                         href={artist.youtube_url ?? undefined}
                         target="_blank"
                         rel="noopener noreferrer"
                         className="p-2 rounded-full bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/20 hover:bg-cyan-500/30 text-cyan-100 hover:text-cyan-300 transition-colors"
                         title="YouTube"
                       >
                         <FaYoutube className="w-4 h-4" />
                       </a>
                     )}
                     {validateUrl(artist.website_url) && (
                       <a
                         href={artist.website_url ?? undefined}
                         target="_blank"
                         rel="noopener noreferrer"
                         className="p-2 rounded-full bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/20 hover:bg-cyan-500/30 text-cyan-100 hover:text-cyan-300 transition-colors"
                         title="Website"
                       >
                         <Globe className="w-4 h-4" />
                       </a>
                     )}
                   </div>
                 )}
               </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-wrap items-center gap-3 shrink-0 justify-center"
            >
              <button
                onClick={handlePlayAll}
                disabled={allSongs.length === 0}
                className="inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-violet-600 to-cyan-600 text-cyan-100 rounded-full font-semibold hover:from-violet-700 hover:to-cyan-700 transition-all min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-violet-900/50"
              >
                <Play className="w-5 h-5 fill-current" />
                Play All
              </button>
              <button
                onClick={handleShuffle}
                disabled={allSongs.length === 0}
                className="inline-flex items-center gap-2 px-5 py-3 bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/20 text-cyan-100 rounded-full font-semibold hover:bg-cyan-500/15 transition-all min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Shuffle className="w-5 h-5" />
                Shuffle
              </button>
              {user ? (
                <button
                  onClick={handleFollow}
                  disabled={loadingFollow}
                  className={`inline-flex items-center gap-2 px-5 py-3 rounded-full font-semibold transition-all min-h-[44px] disabled:opacity-50 ${
                    isFollowing
                      ? "bg-cyan-500/15 backdrop-blur-sm border border-cyan-500/25 text-cyan-100 hover:bg-cyan-500/20"
                      : "bg-gradient-to-r from-violet-600 to-cyan-600 text-cyan-100 hover:from-violet-700 hover:to-cyan-700 shadow-lg shadow-violet-900/50"
                  }`}
                >
                  {loadingFollow ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Heart className={`w-5 h-5 ${isFollowing ? "fill-current" : ""}`} />
                  )}
                  {isFollowing ? "Following" : "Follow"}
                </button>
              ) : (
                <button
                  onClick={() => toast.error("Please sign in to follow artists")}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/20 text-cyan-100 rounded-full font-semibold hover:bg-cyan-500/15 transition-all min-h-[44px]"
                >
                  <HeartOff className="w-5 h-5" />
                  Sign in to follow
                </button>
              )}
              <button
                onClick={handleShare}
                className="inline-flex items-center gap-2 px-5 py-3 bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/20 text-cyan-100 rounded-full font-semibold hover:bg-cyan-500/15 transition-all min-h-[44px]"
              >
                <Share2 className="w-5 h-5" />
                Share
              </button>
              <div className="relative">
                <button
                  onClick={() => setMoreOpen(!moreOpen)}
                  className="inline-flex items-center justify-center w-11 h-11 bg-cyan-500/5 backdrop-blur-sm border border-cyan-500/10 text-tx-primary rounded-full hover:bg-cyan-500/10 transition-all"
                >
                  <MoreHorizontal className="w-5 h-5" />
                </button>
                {moreOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="absolute right-0 top-full mt-2 w-48 bg-[#0d1117] backdrop-blur-xl border border-cyan-500/10 rounded-xl shadow-2xl z-50 overflow-hidden"
                    >
                      <button
                        onClick={() => {
                          handleShare();
                          setMoreOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-tx-metadata hover:bg-cyan-500/5 transition-colors"
                      >
                        <Share2 className="w-4 h-4" />
                        Share Artist
                      </button>
                      <button
                        onClick={() => {
                          copyToClipboard();
                          setMoreOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-tx-metadata hover:bg-cyan-500/5 transition-colors"
                      >
                        <Link2 className="w-4 h-4" />
                        Copy Artist Link
                      </button>
                      <button
                        onClick={() => {
                          toast.info("Report feature coming soon!");
                          setMoreOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        Report Artist
                      </button>
                    </motion.div>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Statistics Section */}
        <div className="max-w-7xl mx-auto px-4 md:px-8 -mt-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4"
          >
            {[
              { label: "Total Songs", value: songsCount, icon: Music2, color: "from-violet-500 to-cyan-600" },
              { label: "Followers", value: followersCount, icon: Users, color: "from-indigo-500 to-violet-600" },
              { label: "Albums", value: albumsCount, icon: Album, color: "from-cyan-500 to-cyan-600" },
              { label: "Total Plays", value: artist.plays || 0, icon: Play, color: "from-cyan-500 to-violet-600" },
            ].map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + index * 0.05 }}
                className="bg-cyan-500/10 backdrop-blur-md border border-cyan-500/20 rounded-xl p-4 hover:border-cyan-500/30 hover:bg-cyan-500/15 transition-all"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-1.5 rounded-lg bg-gradient-to-br ${stat.color}`}>
                    <stat.icon className="w-3.5 h-3.5 text-cyan-100" />
                  </div>
                  <span className="text-xs text-violet-300/70 uppercase tracking-wider">{stat.label}</span>
                </div>
                <p className="text-xl md:text-2xl font-bold text-tx-heading">
                  {formatNumber(stat.value)}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Songs Section */}
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
          {allSongs.length >= 6 && popularSongs.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mb-10"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-600 shadow-lg shadow-violet-900/40">
                  <Disc3 className="w-5 h-5 text-cyan-100" />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold text-tx-heading">Popular Songs</h2>
                  <p className="text-xs text-violet-300/60">Most played by {artist.display_name || artist.name}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {popularSongs.map((song, index) => renderSongCard(song, index))}
              </div>
            </motion.div>
          )}

          {allSongs.length >= 6 && latestSongs.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mb-10"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-violet-900/40">
                  <Clock className="w-5 h-5 text-cyan-100" />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold text-tx-heading">Latest Releases</h2>
                  <p className="text-xs text-violet-300/60">Newest songs from {artist.display_name || artist.name}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {latestSongs.map((song, index) => renderSongCard(song, index))}
              </div>
            </motion.div>
          )}

          {allSongs.length < 6 && allSongs.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-600 shadow-lg shadow-violet-900/40">
                  <Disc3 className="w-5 h-5 text-cyan-100" />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold text-tx-heading">Albums</h2>
                </div>
              </div>
              <div className="space-y-2">
                {allSongs.map((song, index) => {
                  const isCurrentSong = currentSongId === song.id;
                  const isCurrentPlaying = isCurrentSong && isSongPlaying;

                  return (
                    <motion.div
                      key={song.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.03 }}
                      onClick={() => handlePlaySong(song)}
                      className={`group flex items-center gap-4 p-3 md:p-4 rounded-xl cursor-pointer transition-all duration-200 ${
                        isCurrentSong
                          ? "bg-violet-500/15 border border-violet-400/30 shadow-[0_0_15px_rgba(124, 56, 237,0.15)]"
                          : "bg-violet-950/40 border border-violet-500/10 hover:bg-violet-900/30 hover:border-violet-500/20"
                      }`}
                    >
                      <div className="relative w-12 h-12 md:w-14 md:h-14 rounded-lg overflow-hidden bg-violet-950/60 shrink-0">
                        {song.cover_url ? (
                          <SafeImage
                            src={song.cover_url}
                            alt={song.title}
                            fill
                            className="object-cover"
                            sizes="56px"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-violet-600/20 to-cyan-800/20 flex items-center justify-center">
                            <Music2 className="w-5 h-5 text-cyan-100/30" />
                          </div>
                        )}
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                          {isCurrentPlaying ? (
                            <Pause className="w-5 h-5 text-cyan-100" />
                          ) : (
                            <Play className="w-5 h-5 text-cyan-100 fill-current ml-0.5" />
                          )}
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3
                          className={`truncate text-sm md:text-base font-medium ${
                            isCurrentSong ? "text-violet-300" : "text-tx-heading"
                          }`}
                        >
                          {song.title}
                        </h3>
                        <p className="truncate text-xs md:text-sm text-violet-200/70">
                          {song.artist}
                          {song.album && ` • ${song.album}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 md:gap-4 shrink-0">
                        {song.has_video && (
                          <span className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/25 text-cyan-300 text-[10px] font-bold">
                            VIDEO
                          </span>
                        )}
                        {song.has_lyrics && (
                          <span className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/25 text-indigo-300 text-[10px] font-bold">
                            LYRICS
                          </span>
                        )}
                        <span className="text-xs text-violet-300/60 w-10 text-right">
                          {formatDuration(song.duration)}
                        </span>
                        <span className="hidden md:block text-xs text-violet-300/50 w-16 text-right">
                          {song.plays?.toLocaleString() || 0} plays
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {allSongs.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16"
            >
              <Music2 className="mx-auto mb-4 w-12 h-12 text-violet-400/30" />
              <p className="text-tx-metadata/80 text-lg font-medium">No songs yet</p>
              <p className="text-violet-300/50 text-sm mt-1">This artist hasn&apos;t published any songs.</p>
            </motion.div>
          )}
        </div>

        {/* Bio/About Section */}
        {(artist.bio || artist.country || artist.genres?.length) && (
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-600 shadow-lg shadow-violet-900/40">
                  <Globe className="w-5 h-5 text-cyan-100" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-tx-heading">About Artist</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="relative aspect-video md:aspect-square rounded-xl overflow-hidden bg-cyan-500/5 border border-cyan-500/10">
                  {artist.photo_url ? (
                    <SafeImage
                      src={artist.photo_url}
                      alt={artist.name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-violet-600 to-cyan-800 flex items-center justify-center">
                      <span className="text-6xl font-bold text-tx-metadata">
                        {artist.name.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="space-y-4">
                  {artist.bio && (
                    <div>
                      <p className="text-sm text-violet-300/60 mb-1">Biography</p>
                      <p className="text-tx-metadata text-sm md:text-base leading-relaxed">
                        {bioExpanded
                          ? artist.bio
                          : artist.bio.length > 200
                            ? `${artist.bio.slice(0, 200)}...`
                            : artist.bio}
                        {artist.bio.length > 200 && (
                          <button
                            onClick={() => setBioExpanded(!bioExpanded)}
                            className="text-violet-400 hover:text-violet-300 ml-1 text-sm font-medium"
                          >
                            {bioExpanded ? "Read Less" : "Read More"}
                          </button>
                        )}
                      </p>
                    </div>
                  )}
                  {artist.genres && artist.genres.length > 0 && (
                    <div>
                      <p className="text-sm text-violet-300/60 mb-2">Genres</p>
                      <div className="flex flex-wrap gap-2">
                        {artist.genres.map((genre) => (
                          <span
                            key={genre}
                            className="px-3 py-1 rounded-full bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/20 text-tx-metadata text-xs font-medium"
                          >
                            {genre}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    {artist.country && (
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-violet-400" />
                        <div>
                          <p className="text-xs text-violet-300/60">Country</p>
                          <p className="text-sm text-tx-metadata font-medium">{artist.country}</p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-violet-400" />
                      <div>
                        <p className="text-xs text-violet-300/60">Joined</p>
                        <p className="text-sm text-tx-metadata font-medium">{formatDate(artist.created_at)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Albums Section */}
        {albums.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gradient-to-br from-cyan-500 to-cyan-600 shadow-lg shadow-violet-900/40">
                  <Album className="w-5 h-5 text-cyan-100" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-tx-heading">Albums</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {albums.map((album, index) => (
                  <Link
                    key={album.id}
                    href={`/albums/${album.id}`}
                    className="group"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 + index * 0.05 }}
                       className="relative aspect-square rounded-xl overflow-hidden bg-cyan-500/5 mb-3 border border-cyan-500/10 group-hover:border-cyan-500/20 transition-all duration-300"
                    >
                      {album.cover_url ? (
                        <SafeImage
                          src={album.cover_url}
                          alt={album.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-cyan-600/20 to-cyan-800/20 flex items-center justify-center">
                          <Album className="w-8 h-8 text-cyan-400/40" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </motion.div>
                    <h3 className="truncate text-sm font-medium text-tx-heading group-hover:text-tx-hover transition-colors">
                      {album.name}
                    </h3>
                    <p className="truncate text-xs text-violet-300/70">
                      {album.release_date
                        ? new Date(album.release_date).getFullYear()
                        : ""}
                    </p>
                  </Link>
                ))}
              </div>
            </motion.div>
          </div>
        )}

        {/* Movies Section */}
        {movies.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-600 shadow-lg shadow-violet-900/40">
                  <Film className="w-5 h-5 text-cyan-100" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-tx-heading">Movies</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {movies.map((movie, index) => (
                  <Link
                    key={movie.id}
                    href={`/movie/${movie.slug || movie.id}`}
                    className="group"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.25 + index * 0.05 }}
                       className="relative aspect-[2/3] rounded-xl overflow-hidden bg-cyan-500/5 mb-3 border border-cyan-500/10 group-hover:border-cyan-500/20 transition-all duration-300"
                    >
                      {movie.poster_url ? (
                        <SafeImage
                          src={movie.poster_url}
                          alt={movie.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-violet-600/20 to-cyan-800/20 flex items-center justify-center">
                          <Film className="w-8 h-8 text-violet-400/40" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </motion.div>
                    <h3 className="truncate text-sm font-medium text-tx-heading group-hover:text-tx-hover transition-colors">
                      {movie.name}
                    </h3>
                    <p className="truncate text-xs text-violet-300/70">
                      {movie.release_year} • {movie.genre}
                    </p>
                  </Link>
                ))}
              </div>
            </motion.div>
          </div>
        )}

        {/* Videos Section */}
        {videos.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 shadow-lg shadow-violet-900/40">
                  <Video className="w-5 h-5 text-cyan-100" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-tx-heading">Videos</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {videos.slice(0, 8).map((song, index) => (
                  <motion.div
                    key={song.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + index * 0.05 }}
                    onClick={() => handlePlaySong(song)}
                    className="group cursor-pointer"
                  >
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-cyan-500/5 mb-3 border border-cyan-500/10 group-hover:border-cyan-500/20 transition-all duration-300">
                      {song.video_thumbnail || song.cover_url ? (
                        <SafeImage
                          src={song.video_thumbnail || song.cover_url || ""}
                          alt={song.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-cyan-600/20 to-violet-800/20 flex items-center justify-center">
                          <Video className="w-8 h-8 text-cyan-400/40" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play className="w-8 h-8 text-cyan-100 fill-current" />
                      </div>
                      <div className="absolute bottom-2 right-2 bg-black/60 text-cyan-100 text-xs px-2 py-1 rounded-lg">
                        {formatDuration(song.duration)}
                      </div>
                    </div>
                    <h3 className="truncate text-sm font-medium text-tx-heading group-hover:text-tx-hover transition-colors">
                      {song.title}
                    </h3>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        )}

        {/* Related Artists Section */}
        {relatedArtists.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-600 shadow-lg shadow-violet-900/40">
                  <UserPlus className="w-5 h-5 text-cyan-100" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-tx-heading">Related Artists</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {relatedArtists.map((relatedArtist, index) => (
                  <Link
                    key={relatedArtist.id}
                    href={`/artists/${relatedArtist.slug || relatedArtist.id}`}
                    className="group"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 + index * 0.05 }}
                      className="flex flex-col items-center text-center"
                    >
                      <div className="relative w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-violet-500/15 mb-3 group-hover:border-violet-500/50 transition-colors">
                        {relatedArtist.photo_url ? (
                          <SafeImage
                            src={relatedArtist.photo_url}
                            alt={relatedArtist.name}
                            fill
                            className="object-cover"
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-violet-600 to-cyan-800 flex items-center justify-center">
                            <span className="text-3xl font-bold text-tx-heading">
                              {relatedArtist.name.charAt(0)}
                            </span>
                          </div>
                        )}
                      </div>
                      <h3 className="truncate text-sm font-medium text-tx-heading group-hover:text-tx-hover transition-colors">
                        {relatedArtist.name}
                      </h3>
                      <p className="text-xs text-violet-300/70">
                        {formatFollowers(relatedArtist.followers)} followers
                      </p>
                    </motion.div>
                  </Link>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </div>

      {/* Share Modal */}
      <AnimatePresence>
        {shareOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              onClick={() => setShareOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-[#0d1117] backdrop-blur-xl border border-cyan-500/10 rounded-2xl shadow-2xl p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-tx-heading">Share Artist</h3>
                <button
                  onClick={() => setShareOpen(false)}
                  className="p-1 rounded-lg hover:bg-cyan-500/5 text-violet-300/70 hover:text-tx-hover transition-colors"
                >
                  <ExternalLink className="w-5 h-5 rotate-45" />
                </button>
              </div>

              <div className="space-y-3 mb-6">
                <button
                  onClick={copyToClipboard}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-cyan-500/5 border border-cyan-500/10 text-tx-primary hover:bg-cyan-500/10 transition-colors"
                >
                  <div className="p-2 rounded-lg bg-violet-500/20">
                    {copied ? (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    ) : (
                      <Copy className="w-5 h-5 text-violet-400" />
                    )}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">{copied ? "Copied!" : "Copy Link"}</p>
                    <p className="text-xs text-violet-300/50">Copy artist link to clipboard</p>
                  </div>
                </button>

                <button
                  onClick={shareToTwitter}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-cyan-500/5 border border-cyan-500/10 text-tx-metadata hover:bg-cyan-500/10 transition-colors"
                >
                  <div className="p-2 rounded-lg bg-sky-500/20">
                    <FaTwitter className="w-5 h-5 text-sky-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">Share on X</p>
                    <p className="text-xs text-violet-300/50">Post to Twitter/X</p>
                  </div>
                </button>

                <button
                  onClick={shareToFacebook}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-cyan-500/5 border border-cyan-500/10 text-tx-primary hover:bg-cyan-500/10 transition-colors"
                >
                  <div className="p-2 rounded-lg bg-blue-500/20">
                    <FaFacebook className="w-5 h-5 text-blue-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">Share on Facebook</p>
                    <p className="text-xs text-violet-300/50">Post to Facebook</p>
                  </div>
                </button>

                <button
                  onClick={shareToWhatsApp}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-cyan-500/5 border border-cyan-500/10 text-tx-primary hover:bg-cyan-500/10 transition-colors"
                >
                  <div className="p-2 rounded-lg bg-green-500/20">
                    <MessageCircle className="w-5 h-5 text-green-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">Share on WhatsApp</p>
                    <p className="text-xs text-violet-300/50">Send via WhatsApp</p>
                  </div>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
