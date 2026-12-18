"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import { Plus, Globe, Lock, Loader2, Sparkles, Users } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PlaylistArtworkStudio } from "./PlaylistArtworkStudio";
import { usePlaylistStore } from "@/lib/stores/playlistStore";
import { cn } from "@/lib/utils";

interface CreatePlaylistDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  onCreated?: (playlist: { id: string; title: string }) => void;
}

export function CreatePlaylistDialog({
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
  onCreated,
}: CreatePlaylistDialogProps) {
  const router = useRouter();
  const { user, isSignedIn } = useUser();
  const addPlaylistToStore = usePlaylistStore((s) => s.addPlaylist);

  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;
  const setIsOpen = isControlled ? setControlledOpen! : setInternalOpen;

  // Form Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [isCollaborative, setIsCollaborative] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setVisibility("public");
    setIsCollaborative(false);
    setCoverFile(null);
    setError(null);
    setIsSubmitting(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
    }
    setIsOpen(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isSignedIn || !user) {
      toast.error("Please sign in to create a playlist.");
      router.push("/user/login?redirect_url=/playlists");
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Playlist title is required.");
      return;
    }

    if (trimmedTitle.length > 100) {
      setError("Playlist title cannot exceed 100 characters.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("title", trimmedTitle);
      if (description.trim()) {
        formData.append("description", description.trim());
      }
      formData.append("visibility", visibility);
      if (coverFile) {
        formData.append("coverFile", coverFile);
      }

      const res = await fetch("/api/playlists", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to create playlist. Please try again.");
      }

      const created = json.data;

      // Update Zustand playlist store instantaneously
      if (created) {
        addPlaylistToStore({
          id: created.id,
          title: created.title,
          description: created.description,
          cover_url: created.cover_url,
          visibility: created.visibility,
          user_id: created.user_id,
          created_at: created.created_at,
          updated_at: created.updated_at,
          song_count: 0,
        } as unknown as Parameters<typeof addPlaylistToStore>[0]);
      }

      // Dispatch global event for instant UI sync
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tunex:playlist-created", { detail: created }));
      }

      toast.success(`Playlist "${created.title}" created!`);
      handleOpenChange(false);

      if (onCreated) {
        onCreated(created);
      } else {
        router.push(`/playlists/${created.id}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Internal error occurred";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-lg w-full bg-[#0D1426] border border-[#263451] text-[#F8FAFC] shadow-2xl p-6 rounded-3xl">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-[#263451]/60">
          <div className="flex items-center gap-2">
            <div className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-[#263451] text-[#06B6D4]">
              <Sparkles className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold font-display tracking-tight text-[#F8FAFC]">
                Create New Playlist
              </DialogTitle>
              <DialogDescription className="text-xs text-[#8291AA]">
                TuneX Playlist Studio · Powered by WorldX Team
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Artwork Studio */}
          <PlaylistArtworkStudio
            onCoverChange={(file) => setCoverFile(file)}
            disabled={isSubmitting}
          />

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="pl-title" className="text-xs font-semibold text-[#B8C4D9]">
              Playlist Name <span className="text-[#06B6D4]">*</span>
            </Label>
            <Input
              id="pl-title"
              placeholder="e.g. Midnight Cyber Beats"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              disabled={isSubmitting}
              maxLength={100}
              autoFocus
              className="h-10 bg-[#111A32] border-[#263451] text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus-visible:ring-1 focus-visible:ring-[#06B6D4]"
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="pl-desc" className="text-xs font-semibold text-[#B8C4D9]">
                Description <span className="text-[#64748B] text-[10px]">(Optional)</span>
              </Label>
              <span className="text-[10px] text-[#64748B] font-mono">{description.length}/300</span>
            </div>
            <Textarea
              id="pl-desc"
              placeholder="Give your playlist a vibe or backstory..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              maxLength={300}
              rows={2}
              className="resize-none bg-[#111A32] border-[#263451] text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus-visible:ring-1 focus-visible:ring-[#06B6D4]"
            />
          </div>

          {/* Visibility Selector */}
          <div className="space-y-2 p-3 rounded-2xl bg-[#090E1D] border border-[#263451]">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  {visibility === "public" ? (
                    <Globe className="size-3.5 text-[#06B6D4]" />
                  ) : (
                    <Lock className="size-3.5 text-violet-400" />
                  )}
                  Visibility
                </Label>
                <p className="text-[11px] text-[#8291AA]">
                  {visibility === "public"
                    ? "Anyone on TuneX can discover and listen to this playlist"
                    : "Only you and approved collaborators can view this playlist"}
                </p>
              </div>

              <div className="flex items-center gap-1 bg-[#111A32] p-1 rounded-xl border border-[#263451]">
                <button
                  type="button"
                  onClick={() => setVisibility("public")}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-medium transition-all",
                    visibility === "public"
                      ? "bg-[#06B6D4] text-[#080B16] font-semibold shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                      : "text-[#8291AA] hover:text-[#F8FAFC]"
                  )}
                >
                  Public
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility("private")}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-medium transition-all",
                    visibility === "private"
                      ? "bg-violet-600 text-[#F8FAFC] font-semibold shadow-[0_0_10px_rgba(139,92,246,0.4)]"
                      : "text-[#8291AA] hover:text-[#F8FAFC]"
                  )}
                >
                  Private
                </button>
              </div>
            </div>

            {/* Collaborative switch */}
            <div className="pt-2 border-t border-[#263451]/60 flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-[#B8C4D9] flex items-center gap-1.5">
                  <Users className="size-3 text-[#06B6D4]" />
                  Collaborative Playlist
                </span>
                <p className="text-[10px] text-[#64748B]">
                  Invite friends to add or reorder tracks in this playlist
                </p>
              </div>
              <Switch
                checked={isCollaborative}
                onCheckedChange={setIsCollaborative}
                disabled={isSubmitting}
                className="data-[state=checked]:bg-[#06B6D4]"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-400 bg-red-950/40 p-2.5 rounded-xl border border-red-500/30">
              {error}
            </p>
          )}

          <DialogFooter className="pt-2 sm:justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
              className="h-9 text-xs text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#17213B]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !title.trim()}
              className="h-9 px-5 text-xs font-semibold rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white hover:opacity-90 shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="size-3.5 mr-1.5" />
                  Create Playlist
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
