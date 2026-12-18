"use client";

import { useState, useEffect } from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, Plus, Music2, Loader2, Sparkles } from "lucide-react";
import { searchContent } from "@/app/actions/search";
import { addSongToRoomQueue } from "@/app/actions/listening-party";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase/client";
import { mapDbSongToPlayer, type DbSong } from "@/lib/player/mapSongToPlayer";
import type { Song } from "@/lib/playerStore";

interface SongSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  onSongAdded: () => void;
}

export function SongSearchModal({
  isOpen,
  onClose,
  roomId,
  onSongAdded,
}: SongSearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  // Load initial popular songs when opening
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const fetchPopular = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("songs")
          .select("*")
          .order("plays", { ascending: false })
          .limit(10);

        if (!error && data && isMounted) {
          setResults(data.map((d) => mapDbSongToPlayer(d as DbSong)));
        }
      } catch (err) {
        console.warn("Error fetching starter songs:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchPopular();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const searchRes = await searchContent(query.trim(), "songs");
      if (searchRes.results.songs) {
        const mapped = searchRes.results.songs.map((s) => mapDbSongToPlayer(s as unknown as DbSong));
        setResults(mapped);
      }
    } catch {
      toast.error("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddSong = async (song: Song) => {
    setAddingId(song.id);
    try {
      const res = await addSongToRoomQueue(roomId, song.id);
      if (res.success) {
        toast.success(`"${song.title}" added to party queue!`);
        onSongAdded();
      } else {
        toast.error(res.error || "Failed to add song.");
      }
    } catch {
      toast.error("Error adding song.");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md border border-cyan-500/20 bg-[#070b14]/95 text-cyan-50 backdrop-blur-2xl shadow-[0_0_50px_rgba(6,182,212,0.15)] sm:rounded-2xl">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-bold tracking-tight text-tx-heading">
              Suggest Song to Queue
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-cyan-200/60">
            Search TuneX catalog to vote your favorite tracks into the stream.
          </DialogDescription>
        </DialogHeader>

        {/* Search Input */}
        <form onSubmit={handleSearch} className="relative mt-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by song title, artist, or album..."
            className="border-cyan-500/25 bg-cyan-950/20 pr-10 text-sm text-cyan-100 placeholder:text-cyan-500/30 focus-visible:border-cyan-400"
            autoFocus
          />
          <button
            type="submit"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-cyan-400 hover:text-cyan-200"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        {/* Results */}
        <ScrollArea className="h-64 pr-2 mt-2">
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-cyan-400/60">
              <Music2 className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-xs">No matching songs found.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {results.map((song) => (
                <div
                  key={song.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-cyan-500/10 bg-cyan-950/20 p-2 hover:bg-cyan-950/30 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-cyan-500/20 bg-cyan-950/40">
                      <SafeImage
                        src={song.image || song.cover_url || "/covers/default.png"}
                        alt={song.title}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-tx-metadata line-clamp-1">
                        {song.title}
                      </p>
                      <p className="text-[11px] text-cyan-300/60 line-clamp-1">
                        {song.artist}
                      </p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    disabled={addingId === song.id}
                    onClick={() => handleAddSong(song)}
                    className="h-8 gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-xs font-medium text-cyan-300 hover:bg-cyan-500/25 shrink-0"
                  >
                    {addingId === song.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" /> Suggest
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
