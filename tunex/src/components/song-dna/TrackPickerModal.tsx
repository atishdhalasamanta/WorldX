"use client";

import { useEffect, useState, useTransition } from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Search,
  X,
  Music2,
  Sparkles,
  TrendingUp,
  History,
  Radio,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { searchSongsForDna, getQuickPickSongsForDna } from "@/app/actions/song-dna";

interface TrackPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSong: (song: Song) => void;
}

export function TrackPickerModal({
  isOpen,
  onClose,
  onSelectSong,
}: TrackPickerModalProps) {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [quickPicks, setQuickPicks] = useState<{ trending: Song[]; recent: Song[] }>({
    trending: [],
    recent: [],
  });
  const [isSearching, startSearchTransition] = useTransition();

  // Load quick picks when modal opens
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    getQuickPickSongsForDna().then((res) => {
      if (!cancelled) {
        setQuickPicks(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Handle Search Input Debounce
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const timer = setTimeout(() => {
      startSearchTransition(async () => {
        const results = await searchSongsForDna(trimmed);
        setSearchResults(results);
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (song: Song) => {
    onSelectSong(song);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl border-cyan-500/25 bg-[#05010c]/95 p-0 text-tx-heading shadow-[0_0_50px_rgba(6,182,212,0.2)] backdrop-blur-2xl">
        <DialogTitle className="sr-only">Select a Track for Song DNA</DialogTitle>

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-cyan-500/15 p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl border border-cyan-500/30 bg-cyan-950/40 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
              <Sparkles className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-wide text-tx-heading">
                Select Track for Song DNA
              </h2>
              <p className="text-[11px] text-cyan-200/60">
                Explore the musical genome and connections of any track
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-xl text-cyan-200/60 hover:bg-cyan-500/15 hover:text-tx-hover transition"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Search Bar Input */}
        <div className="p-4 sm:p-5 pb-2">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-cyan-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                const val = e.target.value;
                setQuery(val);
                if (!val.trim()) setSearchResults([]);
              }}
              placeholder="Search by song title or artist..."
              className="w-full rounded-2xl border border-cyan-500/25 bg-black/50 py-2.5 pl-10 pr-10 text-sm text-tx-metadata placeholder-cyan-200/40 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50 transition"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSearchResults([]);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 grid size-6 place-items-center rounded-lg text-cyan-300/60 hover:text-tx-hover"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Quick Pick Chips (Currently Playing, Trending) */}
        {!query && (
          <div className="px-4 sm:px-5 py-2 flex flex-wrap gap-2">
            {currentSong && (
              <button
                type="button"
                onClick={() => handleSelect(currentSong)}
                className="flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition shadow-[0_0_12px_rgba(6,182,212,0.2)]"
              >
                <Radio className="size-3 text-cyan-400 animate-pulse" />
                <span>Currently Playing: {currentSong.title}</span>
              </button>
            )}
          </div>
        )}

        {/* Results / Suggestions Scrollable Container */}
        <div className="max-h-[380px] overflow-y-auto px-4 sm:px-5 pb-5 space-y-4 scrollbar-hidden">
          {/* Active Search Results */}
          {query.trim().length > 0 ? (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-200/60 mb-2">
                Matching Tracks ({searchResults.length})
              </p>
              {isSearching ? (
                <div className="py-8 text-center text-xs text-cyan-300/50">
                  Scanning TuneX catalogue...
                </div>
              ) : searchResults.length === 0 ? (
                <div className="py-8 text-center text-xs text-cyan-200/50">
                  No matching tracks found for &quot;{query}&quot;.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {searchResults.map((song) => (
                    <SongOptionRow
                      key={song.id}
                      song={song}
                      onSelect={() => handleSelect(song)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Recently Played */}
              {quickPicks.recent.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-200/60 mb-2">
                    <History className="size-3 text-cyan-400" />
                    <span>Your Recently Played</span>
                  </div>
                  <div className="space-y-1.5">
                    {quickPicks.recent.slice(0, 4).map((song) => (
                      <SongOptionRow
                        key={song.id}
                        song={song}
                        onSelect={() => handleSelect(song)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Trending Tracks */}
              {quickPicks.trending.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-200/60 mb-2">
                    <TrendingUp className="size-3 text-fuchsia-400" />
                    <span>Popular on TuneX</span>
                  </div>
                  <div className="space-y-1.5">
                    {quickPicks.trending.slice(0, 5).map((song) => (
                      <SongOptionRow
                        key={song.id}
                        song={song}
                        onSelect={() => handleSelect(song)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SongOptionRow({
  song,
  onSelect,
}: {
  song: Song;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex w-full items-center gap-3 rounded-2xl border border-cyan-500/10 bg-black/40 p-2 text-left hover:border-cyan-400/40 hover:bg-cyan-500/10 transition"
    >
      <div className="relative aspect-square size-11 shrink-0 overflow-hidden rounded-xl border border-cyan-500/20 bg-black">
        {song.image ? (
          <SafeImage
            src={song.image}
            alt={song.title}
            fill
            sizes="44px"
            className="object-cover"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-cyan-400/40">
            <Music2 className="size-5" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-tx-metadata group-hover:text-cyan-300 transition">
          {song.title}
        </p>
        <p className="truncate text-[11px] text-cyan-200/60 mt-0.5">
          {song.artist}
        </p>
      </div>

      {song.genre && (
        <span className="shrink-0 rounded-lg border border-cyan-500/20 bg-cyan-950/30 px-2 py-0.5 text-[10px] text-cyan-300/80">
          {song.genre}
        </span>
      )}
    </button>
  );
}
