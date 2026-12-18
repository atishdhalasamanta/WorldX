"use client";

import { useState, useMemo, useCallback } from "react";
import { SongCard, type Song } from "@/components/shared/SongCard";
import { LibrarySearch } from "@/components/library/LibrarySearch";

interface RecentlyPlayedProps {
  songs: Song[];
}

export function RecentlyPlayed({ songs }: RecentlyPlayedProps) {
  const [filteredSongs, setFilteredSongs] = useState<Song[]>(songs);

  const genres = useMemo(() => {
    const genreSet = new Set<string>();
    songs.forEach((song) => {
      if (song.genre) genreSet.add(song.genre);
    });
    return Array.from(genreSet).sort();
  }, [songs]);

  const artists = useMemo(() => {
    const artistMap = new Map<string, string>();
    songs.forEach((song) => {
      const artistNames = song.artists?.map((a) => a.name).join(" ") || song.artist;
      if (artistNames) artistMap.set(artistNames, artistNames);
    });
    return Array.from(artistMap.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [songs]);

  const handleFilteredChange = useCallback((filtered: Song[]) => {
    setFilteredSongs(filtered);
  }, []);

  if (songs.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-violet-300/70 text-lg">No recently played songs</p>
        <p className="text-violet-300/50 text-sm mt-2">Start listening to build your history</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-tx-heading mb-6">Recently Played</h2>

      <LibrarySearch
        songs={songs}
        onFilteredChange={handleFilteredChange}
        placeholder="Search recently played..."
        genres={genres}
        artists={artists}
      />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {filteredSongs.map((song, index) => (
          <SongCard key={song.id} song={song} index={index} />
        ))}
      </div>
    </div>
  );
}