"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import {
  Search,
  X,
  Loader2,
  Music2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Globe,
  Tag,
  Mic2,
  Video,
  Radio,
  Image as Icon,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

export interface ExistingSong {
  id: string;
  title: string;
  artist: string;
  artist_ids: string[];
  artists: string[];
  album: string | null;
  genre: string;
  language: string;
  duration: number | null;
  cover_public_id: string | null;
  cover_url: string | null;
  thumbnail: string | null;
  audio_url: string | null;
  audio_public_id: string | null;
  video_url: string | null;
  video_public_id: string | null;
  has_video: boolean;
  has_audio: boolean;
  has_cover: boolean;
  has_lyrics: boolean;
  created_at: string;
}

interface SongSearchResult {
  success: boolean;
  data?: ExistingSong[];
  total?: number;
  limit?: number;
  offset?: number;
  error?: string;
}

interface SongSelectorProps {
  onSelect: (song: ExistingSong) => void;
  onClose: () => void;
}

const formatDuration = (seconds: number | null): string => {
  if (!seconds || seconds <= 0) return "--:--";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

export function ExistingSongSelector({ onSelect, onClose }: SongSelectorProps) {
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [songs, setSongs] = useState<ExistingSong[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedSong, setSelectedSong] = useState<ExistingSong | null>(null);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const searchSongs = useCallback(async (searchQuery: string, searchOffset: number = 0, append: boolean = false) => {
    if (searchOffset === 0) setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        q: searchQuery,
        limit: "20",
        offset: searchOffset.toString(),
      });

      const response = await fetch(`/api/admin/songs/search?${params.toString()}`);
      const result: SongSearchResult = await response.json();

      if (!result.success) {
        throw new Error(result.error || "Search failed");
      }

      const results = result.data ?? [];
      const total = result.total ?? 0;
      const nextOffset = (result.offset ?? 0) + results.length;

      if (searchOffset === 0 || !append) {
        setSongs(results);
      } else {
        setSongs((prev) => [...prev, ...results]);
      }
      setTotal(total);
      setOffset(nextOffset);
      setHasMore(nextOffset < total);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Search failed";
      setError(message);
      toast({ title: "Search Error", description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) {
        searchSongs(query);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchSongs]);

  useEffect(() => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      searchSongs(query, offset, true);
    }
  };

  const selectSong = (song: ExistingSong) => {
    setSelectedSong(song);
    setTimeout(() => onSelect(song), 300);
  };

  const clearSelection = () => {
    setSelectedSong(null);
  };

  return (
    <div className="flex flex-col h-full min-h-[500px] max-h-[700px] bg-[#111A32] rounded-2xl border border-violet-500/20 overflow-hidden">
      {/* Header */}
      <div className="sticky top-0 z-10 p-4 border-b border-violet-500/20 bg-[#111A32]/90 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-fuchsia-500 to-rose-500 flex items-center justify-center">
              <Music2 className="w-5 h-5 text-tx-heading" />
            </div>
            <div>
              <h2 className="text-lg font-bold bg-gradient-to-r from-fuchsia-400 to-rose-400 bg-clip-text text-transparent">
                Select Existing Song
              </h2>
              <p className="text-xs text-violet-300/70">Search and reuse songs from your library</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-violet-300/70 hover:text-tx-hover">
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-violet-300/40" />
          <Input
            ref={searchInputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, artist, album, genre, language..."
            className="h-11 pl-10 pr-12 bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/40 focus:border-cyan-400/60"
            autoComplete="off"
          />
          {loading && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-cyan-400" />
          )}
          {query && !loading && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-violet-300/50 hover:text-tx-hover"
              onClick={() => setQuery("")}
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>

        {error && (
          <p className="mt-2 text-xs text-cyan-400 flex items-center gap-1">
            <Radio className="w-3 h-3" />
            {error}
          </p>
        )}
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-4">
        {selectedSong ? (
          <SelectedSongPreview
            song={selectedSong}
            onChange={clearSelection}
            onConfirm={() => onSelect(selectedSong!)}
          />
        ) : (
          <>
            {songs.length === 0 && !loading && (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <Music2 className="w-16 h-16 text-violet-500/30 mb-4" />
                <h3 className="text-lg font-medium text-violet-300/70 mb-2">
                  {query ? "No songs found" : "Search for a song"}
                </h3>
                <p className="text-sm text-violet-300/50 max-w-xs">
                  {query
                    ? `No results for "${query}". Try different keywords.`
                    : "Enter a song title, artist name, album, or genre to find existing songs."}
                </p>
              </div>
            )}

            {songs.length > 0 && (
              <div className="space-y-2">
                {songs.map((song) => (
                  <SongResultCard
                    key={song.id}
                    song={song}
                    onClick={() => selectSong(song)}
                  />
                ))}

                {hasMore && (
                  <Button
                    variant="outline"
                    className="w-full mt-4"
                    onClick={handleLoadMore}
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 w-4 h-4 animate-spin" />
                        Loading more...
                      </>
                    ) : (
                      "Load More Songs"
                    )}
                  </Button>
                )}

                {total > 0 && (
                  <p className="mt-4 text-center text-xs text-violet-300/50">
                    Showing {songs.length} of {total} songs
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

interface SongResultCardProps {
  song: ExistingSong;
  onClick: () => void;
}

function SongResultCard({ song, onClick }: SongResultCardProps) {
  const coverUrl = song.cover_public_id
    ? `https://res.cloudinary.com/dpjy8bqvs/image/upload/${song.cover_public_id}`
    : song.cover_url || song.thumbnail || "";

  return (
    <motion.button
      type="button"
      onClick={onClick}
      className="group w-full relative rounded-xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-3 hover:border-cyan-500/40 hover:from-cyan-500/10 hover:to-violet-500/10 transition-all"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{ cursor: "pointer" }}
    >
      <div className="flex items-center gap-4">
        {/* Cover */}
        <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-violet-500/20 shrink-0">
          {coverUrl ? (
            <SafeImage
              src={coverUrl}
              alt={song.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-200"
              sizes="56px"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-violet-950/30">
              <Music2 className="w-6 h-6 text-violet-500/50" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <h4 className="font-semibold text-tx-heading truncate">{song.title}</h4>
          <p className="text-xs text-violet-300/60 truncate">
            {song.artists.length > 0 ? song.artists.join(", ") : song.artist}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            {song.duration && (
              <span className="text-[10px] px-2 py-0.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-200/90 flex items-center gap-1">
                <Clock className="w-2.5 h-2.5" />
                {formatDuration(song.duration)}
              </span>
            )}
            {song.album && (
              <span className="text-[10px] px-2 py-0.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-200/90 flex items-center gap-1">
                <Music2 className="w-2.5 h-2.5" />
                {song.album.length > 20 ? song.album.substring(0, 20) + "..." : song.album}
              </span>
            )}
            <span className="text-[10px] px-2 py-0.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-200/90 flex items-center gap-1">
              <Globe className="w-2.5 h-2.5" />
              {song.language}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-200/90 flex items-center gap-1">
              <Tag className="w-2.5 h-2.5" />
              {song.genre}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {song.has_audio && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400/90 flex items-center gap-1">
                <Music2 className="w-2.5 h-2.5" />
                Audio
              </span>
            )}
            {song.has_cover && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400/90 flex items-center gap-1">
                <Icon className="w-2.5 h-2.5" />
                Cover
              </span>
            )}
            {song.has_video && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-400/90 flex items-center gap-1">
                <Video className="w-2.5 h-2.5" />
                Video
              </span>
            )}
            {song.has_lyrics && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400/90 flex items-center gap-1">
                <Mic2 className="w-2.5 h-2.5" />
                Lyrics
              </span>
            )}
          </div>
        </div>

        {/* Select indicator */}
        <div className="shrink-0">
          <ChevronRight className="w-5 h-5 text-violet-300/50 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
        </div>
      </div>
    </motion.button>
  );
}

interface SelectedSongPreviewProps {
  song: ExistingSong;
  onChange: () => void;
  onConfirm: () => void;
}

function SelectedSongPreview({ song, onChange, onConfirm }: SelectedSongPreviewProps) {
  const coverUrl = song.cover_public_id
    ? `https://res.cloudinary.com/dpjy8bqvs/image/upload/${song.cover_public_id}`
    : song.cover_url || song.thumbnail || "";

  const movieAssociations = song.album ? [{ name: song.album }] : [];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col h-full"
    >
      {/* Source Song Header */}
      <div className="mb-4 p-3 rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-fuchsia-500" />
            <span className="font-semibold text-fuchsia-300">SOURCE SONG SELECTED</span>
          </div>
          <Button variant="ghost" size="sm" onClick={onChange} className="text-violet-300/70 hover:text-tx-hover">
            <ChevronRight className="w-4 h-4 mr-1 rotate-180" />
            Change Song
          </Button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Cover & Basic Info */}
        <div className="flex-shrink-0 w-full md:w-64">
          <div className="relative aspect-square rounded-xl overflow-hidden border border-violet-500/20 bg-violet-950/30">
            {coverUrl ? (
              <SafeImage
                src={coverUrl}
                alt={song.title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 256px"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Music2 className="w-12 h-12 text-violet-500/50" />
              </div>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 space-y-4">
          <div>
            <h3 className="text-lg font-bold text-tx-heading mb-1">{song.title}</h3>
            <p className="text-sm text-violet-300/70">
              {song.artists.length > 0 ? song.artists.join(" • ") : song.artist}
            </p>
          </div>

          {/* Meta Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetaItem label="Duration" value={formatDuration(song.duration)} icon={<Clock className="w-4 h-4" />} />
            <MetaItem label="Genre" value={song.genre} icon={<Tag className="w-4 h-4" />} />
            <MetaItem label="Language" value={song.language} icon={<Globe className="w-4 h-4" />} />
            <MetaItem label="Album" value={song.album || "—"} icon={<Music2 className="w-4 h-4" />} />
          </div>

          {/* Media Availability */}
          <div className="flex flex-wrap gap-2">
            <MediaBadge icon={<Music2 className="w-3 h-3" />} label="Audio" available={song.has_audio} />
            <MediaBadge icon={<Icon className="w-3 h-3" />} label="Cover" available={song.has_cover} />
            <MediaBadge icon={<Video className="w-3 h-3" />} label="Video" available={song.has_video} />
            <MediaBadge icon={<Mic2 className="w-3 h-3" />} label="Lyrics" available={song.has_lyrics} />
          </div>

          {/* Movie Associations */}
          {movieAssociations.length > 0 && (
            <div className="pt-2 border-t border-violet-500/10">
              <p className="text-xs font-medium text-violet-300/60 mb-2">Already used in:</p>
              <div className="flex flex-wrap gap-1.5">
                {movieAssociations.map((m, i) => (
                  <span key={i} className="text-xs px-2 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-200/90">
                    {m.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-violet-500/10">
            <Button variant="outline" onClick={onChange} className="flex-1">
              <ChevronRight className="w-4 h-4 mr-1 rotate-180" />
              Change Song
            </Button>
            <Button onClick={onConfirm} className="flex-1 bg-gradient-to-r from-fuchsia-500 to-rose-500 hover:from-fuchsia-600 hover:to-rose-600">
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Use This Song
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

interface MetaItemProps {
  label: string;
  value: string;
  icon: React.ReactNode;
}

function MetaItem({ label, value, icon }: MetaItemProps) {
  return (
    <div className="p-3 rounded-xl border border-violet-500/15 bg-violet-950/30">
      <div className="flex items-center gap-1.5 text-[10px] font-medium text-violet-300/60 mb-1">
        {icon}
        {label}
      </div>
      <p className="text-sm font-medium text-tx-primary truncate">{value}</p>
    </div>
  );
}

interface MediaBadgeProps {
  icon: React.ReactNode;
  label: string;
  available: boolean;
}

function MediaBadge({ icon, label, available }: MediaBadgeProps) {
  return (
    <span
      className={cn(
        "text-[10px] px-2 py-1 rounded-full flex items-center gap-1",
        available
          ? "bg-emerald-500/20 text-emerald-400/90"
          : "bg-violet-500/20 text-violet-300/60"
      )}
    >
      {icon}
      {label} {available ? "✓" : "✗"}
    </span>
  );
}