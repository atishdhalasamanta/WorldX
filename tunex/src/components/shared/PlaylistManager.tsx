"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  Plus,
  ListMusic,
  Lock,
  Globe,
  Trash2,
  ArrowUpRight,
  Music2,
  Play,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { usePlaylistStore } from "@/lib/stores/playlistStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongsToPlayer } from "@/lib/player/mapSongToPlayer";
import { getPlaylistSongs } from "@/app/admin/actions/playlists";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export interface PlaylistManagerProps {
  className?: string;
  trigger?: React.ReactNode;
  variant?: "dialog" | "inline";
}

export function PlaylistManager({
  className,
  trigger,
  variant = "dialog",
}: PlaylistManagerProps) {
  const { user } = useUser();
  const playlists = usePlaylistStore((s) => s.playlists);
  const isLoading = usePlaylistStore((s) => s.isLoading);
  const fetchUserPlaylists = usePlaylistStore((s) => s.fetchUserPlaylists);
  const deletePlaylist = usePlaylistStore((s) => s.deletePlaylist);
  const { playCollection } = usePlaybackAccess();

  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [playingPlaylistId, setPlayingPlaylistId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id && (isOpen || variant === "inline")) {
      void fetchUserPlaylists(user.id);
    }
  }, [user?.id, isOpen, variant, fetchUserPlaylists]);

  const filteredPlaylists = useMemo(() => {
    if (!searchQuery.trim()) return playlists;
    const q = searchQuery.toLowerCase();
    return playlists.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q))
    );
  }, [playlists, searchQuery]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a playlist name");
      return;
    }
    if (!user?.id) {
      toast.error("Please sign in to create playlists");
      return;
    }

    try {
      setIsCreating(true);
      const formData = new FormData();
      formData.append("title", name.trim());
      if (description.trim()) formData.append("description", description.trim());
      formData.append("visibility", isPublic ? "public" : "private");

      const response = await fetch("/api/playlists", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to create playlist");
      }

      setName("");
      setDescription("");
      if (user?.id) {
        await fetchUserPlaylists(user.id);
      }
      toast.success("Soundscape playlist created successfully");
    } catch {
      toast.error("Failed to create playlist");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deletePlaylist(id);
      toast.success("Playlist deleted");
    } catch {
      toast.error("Failed to delete playlist");
    }
  };

  const handlePlayPlaylist = async (playlistId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!playCollection) return;

    try {
      setPlayingPlaylistId(playlistId);
      const playlistSongs = await getPlaylistSongs(playlistId);
      const songs = (playlistSongs || [])
        .map((ps) => ps.songs)
        .filter((s): s is NonNullable<(typeof playlistSongs)[number]["songs"]> => Boolean(s));

      const playerSongs = mapDbSongsToPlayer(songs);
      if (playerSongs.length > 0) {
        playCollection(playerSongs, 0);
        toast.success("Playing soundscape");
      } else {
        toast.info("This playlist is empty. Add tracks to play it.");
      }
    } catch (err) {
      console.error("Playback error:", err);
      toast.error("Unable to load playlist tracks");
    } finally {
      setPlayingPlaylistId(null);
    }
  };

  const managerContent = (
    <div className="space-y-4">
      {/* Create Playlist Form */}
      <form onSubmit={handleCreate} className="space-y-3 rounded-2xl bg-[#111A32]/60 p-3.5 border border-[#263451]">
        <div className="flex gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New playlist title..."
            className="h-9 text-xs bg-[#080B16] border-[#263451] text-[#F8FAFC] focus-visible:ring-[#06B6D4] rounded-xl"
          />
          <Button
            type="submit"
            disabled={isCreating || !name.trim()}
            size="sm"
            className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs font-semibold shadow-[0_0_12px_rgba(6,182,212,0.25)] hover:opacity-90 shrink-0"
          >
            <Plus className="size-3.5 mr-1" />
            Create
          </Button>
        </div>

        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-xs text-[#8291AA]">
            {isPublic ? (
              <Globe className="size-3.5 text-[#06B6D4]" />
            ) : (
              <Lock className="size-3.5 text-amber-400" />
            )}
            <span>{isPublic ? "Public soundscape" : "Private collection"}</span>
          </div>
          <Switch checked={isPublic} onCheckedChange={setIsPublic} />
        </div>
      </form>

      {/* Filter / Search Bar */}
      {playlists.length > 3 && (
        <div className="relative">
          <Search className="size-3.5 text-[#8291AA] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your playlists..."
            className="h-8 pl-8 text-xs bg-[#111A32]/60 border-[#263451] rounded-xl text-[#F8FAFC]"
          />
        </div>
      )}

      {/* Playlists List */}
      <div>
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8291AA]">
            Your Playlists ({filteredPlaylists.length})
          </span>
        </div>

        <ScrollArea className="h-60 pr-2">
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-12 bg-[#111A32] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filteredPlaylists.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-[#111A32]/40 border border-dashed border-[#263451]">
              <Music2 className="size-6 text-[#06B6D4]/40 mx-auto mb-2" />
              <p className="text-xs font-semibold text-[#F8FAFC]">
                {searchQuery ? "No matching playlists" : "No playlists yet"}
              </p>
              <p className="text-[10px] text-[#8291AA] mt-0.5">
                {searchQuery ? "Try a different search query" : "Type a title above to create your first mix"}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredPlaylists.map((pl) => (
                <div
                  key={pl.id}
                  className="group flex items-center justify-between p-2.5 rounded-xl bg-[#111A32]/70 border border-[#263451] hover:bg-[#17213B] hover:border-[#06B6D4]/30 transition-all duration-200"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="text-xs font-semibold text-[#F8FAFC] truncate group-hover:text-[#06B6D4] transition-colors">
                      {pl.title}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-[#8291AA]">
                      <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 border-[#263451] text-[#8291AA]">
                        {pl.isPublic ? "Public" : "Private"}
                      </Badge>
                      <span>• {pl.song_count || pl.tracks?.length || 0} songs</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handlePlayPlaylist(pl.id, e)}
                      disabled={playingPlaylistId === pl.id}
                      className="grid size-7 place-items-center rounded-lg text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#06B6D4]/10 transition"
                      aria-label={`Play ${pl.title}`}
                    >
                      <Play className="size-3.5 fill-current" />
                    </button>
                    <Link
                      href={`/playlists/${pl.id}`}
                      onClick={() => setIsOpen(false)}
                      className="grid size-7 place-items-center rounded-lg text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#06B6D4]/10 transition"
                      aria-label={`Open ${pl.title}`}
                    >
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(pl.id, e)}
                      className="grid size-7 place-items-center rounded-lg text-[#8291AA] hover:text-rose-400 hover:bg-rose-500/10 transition"
                      aria-label="Delete playlist"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );

  if (variant === "inline") {
    return (
      <div className={cn("rounded-2xl border border-[#263451] bg-[#0D1426] p-5 shadow-2xl", className)}>
        <div className="flex items-center gap-2 mb-3 pb-3 border-b border-[#263451]">
          <ListMusic className="size-5 text-[#06B6D4]" />
          <div>
            <h3 className="text-base font-bold text-[#F8FAFC]">Playlist Manager</h3>
            <p className="text-xs text-[#8291AA]">Manage personal soundscapes</p>
          </div>
        </div>
        {managerContent}
      </div>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button
            variant="outline"
            className={cn(
              "h-9 px-3.5 gap-2 rounded-xl border-[#263451] bg-[#111A32] text-xs font-semibold text-[#F8FAFC] hover:bg-[#17213B] hover:text-[#06B6D4] hover:border-[#06B6D4]/30 transition-all",
              className
            )}
          >
            <ListMusic className="size-4 text-[#06B6D4]" />
            <span>Manage Playlists</span>
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-md bg-[#0D1426] border-[#263451] text-[#F8FAFC] shadow-2xl backdrop-blur-2xl p-6 rounded-3xl">
        <DialogHeader className="text-left pb-3 border-b border-[#263451]">
          <DialogTitle className="text-lg font-bold flex items-center gap-2 text-[#F8FAFC]">
            <ListMusic className="size-5 text-[#06B6D4]" />
            Playlist Manager
          </DialogTitle>
          <DialogDescription className="text-xs text-[#8291AA]">
            Create and organize your personal soundscapes and track collections
          </DialogDescription>
        </DialogHeader>

        {managerContent}
      </DialogContent>
    </Dialog>
  );
}

export default PlaylistManager;
