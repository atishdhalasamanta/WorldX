"use client";

import { useState, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ListMusic,
  Plus,
  Copy,
  Trash2,
  Share2,
  Globe,
  Lock,
  X,
  Sparkles,
  Pencil,
  Search,
} from "lucide-react";
import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";
import {
  duplicatePlaylist,
  deleteUserPlaylist,
  type UserPlaylist,
} from "@/app/actions/user-playlists";
import { ShareModal } from "@/components/shared/ShareModal";
import { Input } from "@/components/ui/input";
import { CreatePlaylistDialog } from "@/components/playlist/CreatePlaylistDialog";
import { EditPlaylistDialog } from "@/components/playlist/EditPlaylistDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Empty, EmptyAction, EmptyDescription, EmptyIcon, EmptyTitle } from "@/components/ui/empty";

interface UserPlaylistsProps {
  playlists: UserPlaylist[];
}

export function UserPlaylists({ playlists: initialPlaylists }: UserPlaylistsProps) {
  const { user } = useUser();
  const [storedPlaylists, setStoredPlaylists] = useState<UserPlaylist[]>(initialPlaylists);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<UserPlaylist | null>(null);
  const [playlistSearchQuery, setPlaylistSearchQuery] = useState("");

  // Share modal state
  const [sharePlaylist, setSharePlaylist] = useState<UserPlaylist | null>(null);
  // Destructive confirmation state
  const [playlistToDelete, setPlaylistToDelete] = useState<UserPlaylist | null>(null);

  const filteredPlaylistsForDisplay = useMemo(() => {
    if (!playlistSearchQuery.trim()) return storedPlaylists;
    const searchLower = playlistSearchQuery.toLowerCase();
    return storedPlaylists.filter((playlist) =>
      playlist.title.toLowerCase().includes(searchLower) ||
      (playlist.description || "").toLowerCase().includes(searchLower)
    );
  }, [storedPlaylists, playlistSearchQuery]);

  const openEditModal = (playlist: UserPlaylist) => {
    setEditingPlaylist(playlist);
  };

  const handleDuplicate = useCallback(async (playlist: UserPlaylist) => {
    if (!user?.id) return;
    try {
      const res = await duplicatePlaylist(playlist.id, user.id);
      if (res.success && res.playlist) {
        setStoredPlaylists((prev) => [res.playlist!, ...prev]);
        toast.success(`Duplicated "${playlist.title}"!`);
      } else {
        toast.error(res.error || "Failed to duplicate playlist");
      }
    } catch {
      toast.error("Error duplicating playlist");
    }
  }, [user]);

  const confirmDelete = useCallback(async (playlist: UserPlaylist) => {
    if (!user?.id) return;

    try {
      const res = await deleteUserPlaylist(playlist.id, user.id);
      if (res.success) {
        setStoredPlaylists((prev) => prev.filter((p) => p.id !== playlist.id));
        toast.success(`Deleted "${playlist.title}"`);
      } else {
        toast.error(res.error || "Failed to delete playlist");
      }
    } catch {
      toast.error("Error deleting playlist");
    }
  }, [user]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-cyan-100">Your Playlists</h2>
          <p className="text-xs text-cyan-300/50 mt-0.5">{filteredPlaylistsForDisplay.length} playlists</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/playlist-studio"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-tx-heading font-bold text-xs uppercase tracking-wider rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all"
          >
            <Sparkles className="size-4 text-cyan-200 animate-pulse" />
            <span>Playlist Studio</span>
          </Link>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/[0.04] hover:bg-white/[0.08] border border-cyan-500/20 text-cyan-200 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Create Playlist</span>
          </button>
        </div>
      </div>

      <div className="relative flex-1 min-w-0 max-w-sm sm:max-w-md">
        <label htmlFor="playlist-search" className="sr-only">
          Search playlists
        </label>
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" aria-hidden="true" />
        <Input
          id="playlist-search"
          type="search"
          placeholder="Search playlists..."
          value={playlistSearchQuery}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPlaylistSearchQuery(e.target.value)}
          className="border-violet-500/20 bg-violet-950/40 pl-9 text-tx-primary placeholder:text-violet-300/50 focus-visible:ring-violet-500"
        />
        {playlistSearchQuery && (
          <button
            type="button"
            onClick={() => setPlaylistSearchQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-white/5 transition-colors"
            aria-label="Clear search"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {filteredPlaylistsForDisplay.length === 0 ? (
        <Empty className="py-16">
          <EmptyIcon>
            <ListMusic className="size-6 text-cyan-400" />
          </EmptyIcon>
          <EmptyTitle>No playlists yet</EmptyTitle>
          <EmptyDescription>
            Build your personal soundtrack, organize favorite frequencies, and share with your circle.
          </EmptyDescription>
          <EmptyAction>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.35)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all cursor-pointer"
            >
              <Plus className="size-4" />
              <span>Create Your First Playlist</span>
            </button>
          </EmptyAction>
        </Empty>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredPlaylistsForDisplay.map((playlist, index) => (
            <motion.div
              key={playlist.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              className="group relative rounded-2xl border border-cyan-500/15 bg-gradient-to-b from-white/[0.03] to-black/40 p-3 hover:border-cyan-400/40 hover:shadow-[0_0_25px_rgba(6,182,212,0.15)] transition-all flex flex-col justify-between"
            >
              <div>
                <Link href={`/playlists/${playlist.id}`} className="block relative aspect-square rounded-xl overflow-hidden bg-[#060a1a] mb-3 border border-white/5">
                  {playlist.cover_url ? (
                    <SafeImage
                      fill
                      src={playlist.cover_url}
                      alt={playlist.title}
                      className="object-cover group-hover:scale-105 transition-transform"
                      sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-cyan-950 via-violet-950 to-black flex items-center justify-center">
                      <ListMusic className="size-10 text-cyan-400/50" />
                    </div>
                  )}

                  {/* Visibility Tag */}
                  <div className="absolute top-2 left-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-mono text-cyan-200">
                      {playlist.visibility === "private" ? (
                        <>
                          <Lock className="size-2.5 text-amber-400" />
                          <span>Private</span>
                        </>
                      ) : (
                        <>
                          <Globe className="size-2.5 text-cyan-400" />
                          <span>Public</span>
                        </>
                      )}
                    </span>
                  </div>
                </Link>

                <Link href={`/playlists/${playlist.id}`}>
                  <h3 className="font-bold text-sm text-cyan-100 group-hover:text-cyan-300 transition-colors truncate">
                    {playlist.title}
                  </h3>
                </Link>
                <p className="text-[11px] text-cyan-300/50 truncate mt-0.5">
                  {playlist.song_count || 0} tracks
                </p>
                {playlist.description && (
                  <p className="text-[11px] text-zinc-400 line-clamp-1 mt-1">
                    {playlist.description}
                  </p>
                )}
              </div>

              {/* Playlist Action Bar */}
              <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/5">
                <button
                  onClick={() => openEditModal(playlist)}
                  className="p-1.5 rounded-lg text-cyan-300/50 hover:text-cyan-200 hover:bg-cyan-500/10 transition-colors cursor-pointer"
                  title="Edit playlist"
                >
                  <Pencil className="size-3.5" />
                </button>
                <button
                  onClick={() => setSharePlaylist(playlist)}
                  className="p-1.5 rounded-lg text-cyan-300/50 hover:text-cyan-200 hover:bg-cyan-500/10 transition-colors cursor-pointer"
                  title="Share playlist link"
                >
                  <Share2 className="size-3.5" />
                </button>
                <button
                  onClick={() => handleDuplicate(playlist)}
                  className="p-1.5 rounded-lg text-cyan-300/50 hover:text-cyan-200 hover:bg-cyan-500/10 transition-colors cursor-pointer"
                  title="Duplicate playlist"
                >
                  <Copy className="size-3.5" />
                </button>
                <button
                  onClick={() => setPlaylistToDelete(playlist)}
                  className="p-1.5 rounded-lg text-red-400/50 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                  title="Delete playlist"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create Playlist Dialog with Artwork Studio */}
      <CreatePlaylistDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onCreated={(newPl) => {
          setStoredPlaylists((prev) => [
            {
              id: newPl.id,
              title: newPl.title,
              description: "",
              cover_url: undefined,
              visibility: "public",
              song_count: 0,
              user_id: user?.id || "",
              is_owner: true,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            ...prev,
          ]);
        }}
      />

      {/* Edit Playlist Dialog with Artwork Studio */}
      {editingPlaylist && (
        <EditPlaylistDialog
          open={Boolean(editingPlaylist)}
          onOpenChange={(open) => !open && setEditingPlaylist(null)}
          playlist={editingPlaylist}
          onUpdated={(updated) => {
            setStoredPlaylists((prev) =>
              prev.map((p) =>
                p.id === editingPlaylist.id
                  ? {
                      ...p,
                      ...updated,
                      visibility: updated.visibility as "public" | "private",
                    }
                  : p
              )
            );
          }}
        />
      )}

      {/* Share Playlist Modal */}
      {sharePlaylist && (
        <ShareModal
          isOpen={Boolean(sharePlaylist)}
          onClose={() => setSharePlaylist(null)}
          type="playlist"
          id={sharePlaylist.id}
          title={sharePlaylist.title}
          subtitle={`${sharePlaylist.song_count || 0} tracks`}
          imageUrl={sharePlaylist.cover_url}
        />
      )}

      {/* Confirmation Dialog for Destructive Playlist Deletion */}
      <AlertDialog
        open={Boolean(playlistToDelete)}
        onOpenChange={(open) => !open && setPlaylistToDelete(null)}
      >
        <AlertDialogContent className="border border-violet-500/30 bg-[#08051e]/98 text-slate-100 rounded-2xl shadow-2xl backdrop-blur-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-tx-heading flex items-center gap-2">
              <Trash2 className="size-4.5 text-rose-400" />
              <span>Delete Playlist</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70 text-xs sm:text-sm">
              Are you sure you want to permanently delete &ldquo;{playlistToDelete?.title}&rdquo;? All track links inside this playlist will be removed. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-2">
            <AlertDialogCancel className="rounded-xl border-violet-500/20 bg-white/5 hover:bg-white/10 text-violet-200 cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (playlistToDelete) {
                  confirmDelete(playlistToDelete);
                  setPlaylistToDelete(null);
                }
              }}
              className="rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold shadow-[0_0_15px_rgba(244,63,94,0.4)] cursor-pointer"
            >
              Delete Playlist
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
