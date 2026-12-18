"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { Search, X, Filter } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

interface LibrarySong {
  id: string | number;
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  duration?: number;
  cover_url?: string;
  artists?: Array<{ name: string; slug?: string }>;
}

interface LibrarySearchProps<T extends LibrarySong = LibrarySong> {
  songs: T[];
  onFilteredChange: (filteredSongs: T[]) => void;
  placeholder?: string;
  showGenreFilter?: boolean;
  showArtistFilter?: boolean;
  genres?: string[];
  artists?: Array<{ id: string; name: string }>;
}

export function LibrarySearch<T extends LibrarySong = LibrarySong>({
  songs,
  onFilteredChange,
  placeholder = "Search in library...",
  showGenreFilter = true,
  showArtistFilter = true,
  genres = [],
  artists = [],
}: LibrarySearchProps<T>) {
  const [query, setQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("");
  const [selectedArtist, setSelectedArtist] = useState("");

  const filteredSongs = useMemo(() => {
    let result = songs;

    if (query.trim()) {
      const searchLower = query.toLowerCase();
      result = result.filter((song) => {
        const artistNames = song.artists?.map((a) => a.name).join(" ") || song.artist || "";
        return (
          song.title?.toLowerCase().includes(searchLower) ||
          artistNames.toLowerCase().includes(searchLower) ||
          song.album?.toLowerCase().includes(searchLower) ||
          song.genre?.toLowerCase().includes(searchLower)
        );
      });
    }

    if (selectedGenre) {
      result = result.filter((song) => song.genre === selectedGenre);
    }

    if (selectedArtist) {
      result = result.filter((song) => {
        const artistNames = song.artists?.map((a) => a.name).join(" ") || song.artist || "";
        return artistNames === selectedArtist;
      });
    }

    return result;
  }, [songs, query, selectedGenre, selectedArtist]);

  useEffect(() => {
    onFilteredChange(filteredSongs);
  }, [filteredSongs, onFilteredChange]);

  const handleQueryChange = useCallback((value: string) => {
    setQuery(value);
  }, []);

  const handleGenreChange = useCallback((value: string) => {
    setSelectedGenre(value);
  }, []);

  const handleArtistChange = useCallback((value: string) => {
    setSelectedArtist(value);
  }, []);

  const hasActiveFilters = query.trim() || selectedGenre || selectedArtist;

  return (
    <div className="mb-6 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
      <div className="relative flex-1 min-w-0 max-w-sm sm:max-w-md">
        <label htmlFor="library-search" className="sr-only">
          Search library
        </label>
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" aria-hidden="true" />
        <Input
          id="library-search"
          type="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          className="border-violet-500/20 bg-violet-950/40 pl-9 text-tx-primary placeholder:text-violet-300/50 focus-visible:ring-violet-500"
          aria-label="Search library"
        />
        {query && (
          <button
            type="button"
            onClick={() => handleQueryChange("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-white/5 transition-colors"
            aria-label="Clear search"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {showGenreFilter && genres.length > 0 && (
          <div className="flex items-center gap-1.5">
            <label htmlFor="library-genre-filter" className="sr-only">
              Filter by genre
            </label>
            <Select value={selectedGenre} onValueChange={handleGenreChange}>
              <SelectTrigger id="library-genre-filter" className="w-40 bg-violet-950/40 border-violet-500/20 text-xs" aria-label="Filter by genre">
                <SelectValue placeholder="Genre" />
              </SelectTrigger>
              <SelectContent className="bg-[#090618] border-violet-500/20 text-tx-metadata max-h-60">
                <SelectItem value="">All Genres</SelectItem>
                {genres.map((genre) => (
                  <SelectItem key={genre} value={genre}>
                    {genre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {showArtistFilter && artists.length > 0 && (
          <div className="flex items-center gap-1.5">
            <label htmlFor="library-artist-filter" className="sr-only">
              Filter by artist
            </label>
            <Select value={selectedArtist} onValueChange={handleArtistChange}>
              <SelectTrigger id="library-artist-filter" className="w-40 bg-violet-950/40 border-violet-500/20 text-xs" aria-label="Filter by artist">
                <SelectValue placeholder="Artist" />
              </SelectTrigger>
              <SelectContent className="bg-[#090618] border-violet-500/20 text-tx-metadata max-h-60">
                <SelectItem value="">All Artists</SelectItem>
                {artists.map((artist) => (
                  <SelectItem key={artist.id} value={artist.name}>
                    {artist.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              handleQueryChange("");
              handleGenreChange("");
              handleArtistChange("");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cyan-500/20 bg-cyan-500/10 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-all"
          >
            <Filter className="size-3.5" aria-hidden="true" />
            <span>Clear Filters</span>
          </button>
        )}
      </div>
    </div>
  );
}