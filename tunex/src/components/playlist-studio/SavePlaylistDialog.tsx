"use client";

import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bookmark, Lock, Globe, Loader2, Sparkles, Music } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { saveArchitectPlaylist } from "@/app/actions/playlist-architect";
import type { Song } from "@/types";

interface SavePlaylistDialogProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTitle: string;
  defaultDescription: string;
  tracks: Song[];
  onSavedSuccess?: (playlistId: string) => void;
}

export function SavePlaylistDialog({
  isOpen,
  onClose,
  defaultTitle,
  defaultDescription,
  tracks,
  onSavedSuccess,
}: SavePlaylistDialogProps) {
  const router = useRouter();
  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState(defaultDescription);
  const [visibility, setVisibility] = useState<"public" | "private">("private");
  const [isSaving, setIsSaving] = useState(false);

  const firstCover =
    tracks[0]?.cover_url ||
    (tracks[0] as unknown as { image_url?: string })?.image_url ||
    (tracks[0] as unknown as { image?: string })?.image ||
    "https://res.cloudinary.com/dwmu4vsdb/image/upload/v1792650379/tunex/artists/cover/xvwf2q7lyvawostjsrqo.jpg";

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Please enter a playlist title.");
      return;
    }
    if (tracks.length === 0) {
      toast.error("Cannot save an empty playlist.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await saveArchitectPlaylist({
        title: title.trim(),
        description: description.trim(),
        coverUrl: firstCover,
        visibility,
        songIds: tracks.map((t) => String(t.id)),
      });

      if (!res.success || !res.playlistId) {
        toast.error(res.error || "Failed to save playlist. Please try again.");
        return;
      }

      toast.success("Playlist saved to your TuneX Library!", {
        description: `"${title}" is now available in your personal collection.`,
      });

      onClose();
      if (onSavedSuccess) {
        onSavedSuccess(res.playlistId);
      }
      router.refresh();
    } catch (err) {
      console.error("Save playlist error:", err);
      toast.error("An error occurred while saving the playlist.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent className="max-w-lg bg-[#060417]/95 border-violet-500/25 text-tx-heading backdrop-blur-2xl p-6 shadow-[0_20px_70px_rgba(6,182,212,0.3)] rounded-2xl">
        <DialogHeader className="pb-4 border-b border-violet-500/15">
          <DialogTitle className="text-xl font-bold flex items-center gap-2 bg-gradient-to-r from-cyan-300 via-violet-200 to-indigo-200 bg-clip-text text-transparent">
            <Bookmark className="size-5 text-cyan-400" /> Save Architect Playlist
          </DialogTitle>
          <p className="text-xs text-violet-300/60 mt-1">
            Persist this smart curation into your personal TuneX music library.
          </p>
        </DialogHeader>

        <div className="space-y-4 py-3">
          {/* Cover & Summary Preview */}
          <div className="flex items-center gap-4 p-3 rounded-xl bg-white/[0.03] border border-violet-500/15">
            <div className="relative size-16 rounded-xl overflow-hidden shrink-0 bg-violet-950/50 border border-violet-500/30">
              <SafeImage
                src={firstCover}
                alt="Playlist cover"
                fill
                className="object-cover"
                sizes="64px"
              />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                Architect Curated
              </span>
              <h4 className="text-sm font-semibold text-tx-heading truncate">
                {title || "Untitled Playlist"}
              </h4>
              <p className="text-xs text-violet-300/70 flex items-center gap-1.5 mt-0.5">
                <Music className="size-3 text-cyan-400" /> {tracks.length} track
                {tracks.length === 1 ? "" : "s"} ready
              </p>
            </div>
          </div>

          {/* Title Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-violet-200/80">Playlist Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Neon Serenade: Hindi Romantic • 30m"
              className="bg-black/40 border-violet-500/30 text-tx-primary placeholder:text-violet-400/40 rounded-xl focus-visible:ring-cyan-500/40"
            />
          </div>

          {/* Description Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-violet-200/80">Description (Optional)</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Describe this architect mix..."
              className="bg-black/40 border-violet-500/30 text-tx-primary placeholder:text-violet-400/40 rounded-xl focus-visible:ring-cyan-500/40 resize-none text-xs"
            />
          </div>

          {/* Visibility Toggle */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-violet-200/80">Playlist Privacy</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setVisibility("private")}
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-medium transition-all ${
                  visibility === "private"
                    ? "bg-violet-600/25 border-violet-500/50 text-cyan-200 shadow-[0_0_15px_rgba(139,92,246,0.25)]"
                    : "bg-black/20 border-violet-500/15 text-violet-300/60 hover:bg-white/[0.04]"
                }`}
              >
                <Lock className="size-3.5 text-violet-400" />
                <span>Private (Only you)</span>
              </button>

              <button
                type="button"
                onClick={() => setVisibility("public")}
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-medium transition-all ${
                  visibility === "public"
                    ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                    : "bg-black/20 border-violet-500/15 text-violet-300/60 hover:bg-white/[0.04]"
                }`}
              >
                <Globe className="size-3.5 text-cyan-400" />
                <span>Public (Discoverable)</span>
              </button>
            </div>
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-violet-500/15 flex items-center justify-between sm:justify-end gap-2">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isSaving}
            className="text-violet-300/70 hover:text-tx-hover hover:bg-violet-500/10 rounded-xl text-xs"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving || !title.trim()}
            className="bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-tx-primary font-semibold rounded-xl text-xs shadow-[0_0_20px_rgba(6,182,212,0.4)]"
          >
            {isSaving ? (
              <>
                <Loader2 className="size-3.5 animate-spin mr-1.5" /> Saving...
              </>
            ) : (
              <>
                <Sparkles className="size-3.5 mr-1.5" /> Save to Library
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
