"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import { X, Plus, Search, Check, ListMusic, FolderPlus } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import { usePlaylistStore } from "@/lib/stores/playlistStore";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AddToPlaylistDialogProps {
  isOpen: boolean;
  onClose: () => void;
  songId: string;
  songTitle: string;
  onAdded?: () => void;
}

export function AddToPlaylistDialog({
  isOpen,
  onClose,
  songId,
  songTitle,
  onAdded,
}: AddToPlaylistDialogProps) {
  const { user } = useUser();
  const playlists = usePlaylistStore((state) => state.playlists);
  const isLoadingStore = usePlaylistStore((state) => state.isLoading);
  const fetchUserPlaylists = usePlaylistStore((state) => state.fetchUserPlaylists);
  const addSong = usePlaylistStore((state) => state.addSong);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [selectedPlaylists, setSelectedPlaylists] = useState<Set<string>>(new Set());
  const [addedPlaylists, setAddedPlaylists] = useState<Set<string>>(new Set());

  const loadPlaylists = useCallback(async () => {
    if (!user) return;
    await fetchUserPlaylists(user.id);
  }, [user, fetchUserPlaylists]);

  useEffect(() => {
    if (isOpen && user) {
      loadPlaylists();
    }
  }, [isOpen, user, loadPlaylists]);

  const filteredPlaylists = playlists.filter((playlist) =>
    playlist.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddToPlaylist = async (playlistId: string) => {
    if (!user) return;

    setIsLoading(true);
    try {
      await addSong(playlistId, songId);
      
      toast.success(`Added "${songTitle}" to playlist`);

      setAddedPlaylists((prev) => new Set(prev).add(playlistId));
      setSelectedPlaylists((prev) => new Set(prev).add(playlistId));

      await loadPlaylists();
      onAdded?.();
    } catch (error) {
      console.error("Failed to add to playlist:", error);
      toast.error("Failed to add song to playlist");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePlaylist = async () => {
    if (!user || !newPlaylistName.trim()) return;

    setIsCreating(true);
    try {
      const formData = new FormData();
      formData.append("title", newPlaylistName.trim());
      formData.append("visibility", "private");

      const response = await fetch("/api/playlists", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create playlist");
      }

      const data = await response.json();
      const newPlaylist = data.data;

      await handleAddToPlaylist(newPlaylist.id);

      toast.success(`Created "${newPlaylistName}" and added song`);

      setNewPlaylistName("");
      setShowCreateForm(false);

      await loadPlaylists();
      onAdded?.();
    } catch (error) {
      console.error("Failed to create playlist:", error);
      toast.error("Failed to create playlist");
    } finally {
      setIsCreating(false);
    }
  };

  const handleSelect = (playlistId: string) => {
    if (addedPlaylists.has(playlistId)) return;

    setSelectedPlaylists((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(playlistId)) {
        newSet.delete(playlistId);
      } else {
        newSet.add(playlistId);
      }
      return newSet;
    });
  };

  const handleAddSelected = async () => {
    for (const playlistId of selectedPlaylists) {
      if (!addedPlaylists.has(playlistId)) {
        await handleAddToPlaylist(playlistId);
      }
    }
    setSelectedPlaylists(new Set());
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
          <DialogContent showCloseButton={false} className="max-w-md bg-[#0f0005] border-violet-500/15">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative w-full"
            >
              <DialogHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <DialogTitle className="text-primary-text">Add to Playlist</DialogTitle>
                  <p className="text-xs text-muted-text">{songTitle}</p>
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={onClose}
                        className="text-muted-text hover:bg-violet-500/15 hover:text-primary-text"
                      >
                        <X className="size-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Close</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </DialogHeader>

              {/* Search */}
              <div className="px-4 pb-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-text" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search playlists..."
                    className="pl-9 bg-violet-500/10 border-violet-500/15 text-primary-text placeholder:text-muted-text focus:border-violet-400/40"
                  />
                </div>
              </div>

              {/* Create New Playlist */}
              {!showCreateForm && (
                <div className="px-4 pb-2">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          onClick={() => setShowCreateForm(true)}
                          className="w-full justify-start gap-2 border-dashed border-violet-500/25 bg-violet-500/10 text-muted-text hover:border-violet-400/40 hover:text-violet-300"
                        >
                          <FolderPlus className="size-4" />
                          Create new playlist
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Create a new playlist</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              )}

              {/* Create Form */}
              {showCreateForm && (
                <div className="px-4 pb-4">
                  <div className="flex gap-2">
                    <Input
                      value={newPlaylistName}
                      onChange={(e) => setNewPlaylistName(e.target.value)}
                      placeholder="Playlist name..."
                      className="flex-1 bg-violet-500/10 border-violet-500/15 text-primary-text placeholder:text-muted-text"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleCreatePlaylist();
                        }
                      }}
                    />
                    <Button
                      onClick={handleCreatePlaylist}
                      disabled={!newPlaylistName.trim() || isCreating}
                    >
                      {isCreating ? "Creating..." : "Create"}
                    </Button>
                  </div>
                </div>
              )}

              {/* Playlists List */}
              <div className="px-4 pb-4">
                {isLoading || isLoadingStore ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full rounded-xl bg-violet-500/10" />
                    ))}
                  </div>
                ) : filteredPlaylists.length === 0 ? (
                  <Alert className="border-violet-500/15 bg-violet-500/5">
                    <ListMusic className="size-4 text-muted-text" />
                    <AlertTitle className="text-primary-text">No playlists found</AlertTitle>
                    <AlertDescription className="text-muted-text">
                      {searchQuery ? "Try adjusting your search query." : "Create your first playlist to get started."}
                      {!searchQuery && (
                        <Button
                          variant="link"
                          size="sm"
                          onClick={() => setShowCreateForm(true)}
                          className="mt-2 px-0 text-violet-400 hover:text-violet-300"
                        >
                          Create your first playlist
                        </Button>
                      )}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <ScrollArea className="max-h-80">
                    <div className="space-y-2">
                      {filteredPlaylists.map((playlist) => {
                        const isSelected = selectedPlaylists.has(playlist.id);
                        const isAdded = addedPlaylists.has(playlist.id);

                        return (
                          <button
                            key={playlist.id}
                            onClick={() => {
                              if (!isAdded) {
                                handleSelect(playlist.id);
                              }
                            }}
                            disabled={isAdded}
                            className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                              isSelected
                                ? "bg-violet-500/15 border border-violet-400/30"
                                : "hover:bg-violet-500/10 border border-transparent"
                            } ${isAdded ? "opacity-50 cursor-not-allowed" : ""}`}
                          >
                            <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-violet-950/40">
                              {playlist.cover_url ? (
                                <SafeImage
                                  src={playlist.cover_url}
                                  alt={playlist.title}
                                  fill
                                  className="object-cover"
                                  sizes="48px"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <ListMusic className="size-5 text-muted-text" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-primary-text">
                                {playlist.title}
                              </p>
                              <p className="text-xs text-muted-text">
                                {playlist.visibility === 'public' ? 'Public' : 'Private'}
                              </p>
                            </div>
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0.5 bg-violet-500/20 text-violet-300 border-violet-500/30">
                              {playlist.song_count || 0}
                            </Badge>
                            {isAdded ? (
                              <div className="grid size-6 place-items-center rounded-full bg-emerald-500/20 text-emerald-400">
                                <Check className="size-3" />
                              </div>
                              ) : isSelected ? (
                                <div className="grid size-6 place-items-center rounded-full bg-violet-500 text-primary-text">
                                <Check className="size-3" />
                              </div>
                              ) : (
                                <div className="grid size-6 place-items-center rounded-full border border-violet-500/25 text-muted-text">
                                <Plus className="size-3" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </ScrollArea>
                )}
              </div>

              {/* Footer Actions */}
              {selectedPlaylists.size > 0 && (
                <div className="border-t border-violet-500/15 p-4">
                  <Button
                    onClick={handleAddSelected}
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-violet-500 to-cyan-500 text-primary-text hover:from-violet-600 hover:to-cyan-600"
                  >
                    Add to {selectedPlaylists.size} playlist{selectedPlaylists.size > 1 ? "s" : ""}
                  </Button>
                </div>
              )}
            </motion.div>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
}
