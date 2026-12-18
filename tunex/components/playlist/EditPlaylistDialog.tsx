"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Sparkles, Globe, Lock, Loader2, Save } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PlaylistArtworkStudio } from "./PlaylistArtworkStudio";

interface EditPlaylistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playlist: {
    id: string;
    title: string;
    description?: string;
    cover_url?: string;
    visibility: string;
  };
  candidateSongCovers?: string[];
  onUpdated: (updated: {
    title: string;
    description?: string;
    cover_url?: string;
    visibility: string;
  }) => void;
}

export function EditPlaylistDialog({
  open,
  onOpenChange,
  playlist,
  candidateSongCovers = [],
  onUpdated,
}: EditPlaylistDialogProps) {
  const [title, setTitle] = useState(playlist.title);
  const [description, setDescription] = useState(playlist.description || "");
  const [visibility, setVisibility] = useState<"public" | "private">(
    (playlist.visibility as "public" | "private") || "public"
  );
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverRemoved, setCoverRemoved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setTitle(playlist.title);
      setDescription(playlist.description || "");
      setVisibility((playlist.visibility as "public" | "private") || "public");
      setCoverFile(null);
      setCoverRemoved(false);
      setError(null);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, [open, playlist]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Playlist title is required.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("title", trimmedTitle);
      formData.append("description", description.trim());
      formData.append("visibility", visibility);

      if (coverFile) {
        formData.append("coverFile", coverFile);
      } else if (coverRemoved) {
        formData.append("removeCover", "true");
      }

      const res = await fetch(`/api/playlists/${playlist.id}`, {
        method: "PATCH",
        body: formData,
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to update playlist");
      }

      const updated = json.data;
      toast.success("Playlist details updated!");
      onUpdated({
        title: updated.title,
        description: updated.description,
        cover_url: updated.cover_url,
        visibility: updated.visibility,
      });
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error updating playlist";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg w-full bg-[#0D1426] border border-[#263451] text-[#F8FAFC] shadow-2xl p-6 rounded-3xl">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-[#263451]/60">
          <div className="flex items-center gap-2">
            <div className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-[#263451] text-[#06B6D4]">
              <Sparkles className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold font-display tracking-tight text-[#F8FAFC]">
                Edit Playlist Details
              </DialogTitle>
              <DialogDescription className="text-xs text-[#8291AA]">
                Update artwork, name, and privacy settings
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Artwork Studio */}
          <PlaylistArtworkStudio
            currentCoverUrl={coverRemoved ? null : playlist.cover_url}
            onCoverChange={(file, url) => {
              setCoverFile(file);
              setCoverRemoved(!file && !url);
            }}
            candidateSongCovers={candidateSongCovers}
            disabled={isSubmitting}
          />

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-pl-title" className="text-xs font-semibold text-[#B8C4D9]">
              Playlist Name <span className="text-[#06B6D4]">*</span>
            </Label>
            <Input
              id="edit-pl-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              disabled={isSubmitting}
              maxLength={100}
              className="h-10 bg-[#111A32] border-[#263451] text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus-visible:ring-1 focus-visible:ring-[#06B6D4]"
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="edit-pl-desc" className="text-xs font-semibold text-[#B8C4D9]">
                Description
              </Label>
              <span className="text-[10px] text-[#64748B] font-mono">{description.length}/300</span>
            </div>
            <Textarea
              id="edit-pl-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              maxLength={300}
              rows={2}
              className="resize-none bg-[#111A32] border-[#263451] text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus-visible:ring-1 focus-visible:ring-[#06B6D4]"
            />
          </div>

          {/* Visibility */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#090E1D] border border-[#263451]">
            <div>
              <Label className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                {visibility === "public" ? (
                  <Globe className="size-3.5 text-[#06B6D4]" />
                ) : (
                  <Lock className="size-3.5 text-violet-400" />
                )}
                Visibility
              </Label>
              <p className="text-[10px] text-[#8291AA]">
                {visibility === "public" ? "Discoverable by everyone" : "Private to you & collaborators"}
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#111A32] p-1 rounded-xl border border-[#263451]">
              <button
                type="button"
                onClick={() => setVisibility("public")}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  visibility === "public"
                    ? "bg-[#06B6D4] text-[#080B16] font-semibold shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                    : "text-[#8291AA] hover:text-[#F8FAFC]"
                }`}
              >
                Public
              </button>
              <button
                type="button"
                onClick={() => setVisibility("private")}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  visibility === "private"
                    ? "bg-violet-600 text-[#F8FAFC] font-semibold shadow-[0_0_10px_rgba(139,92,246,0.4)]"
                    : "text-[#8291AA] hover:text-[#F8FAFC]"
                }`}
              >
                Private
              </button>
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
              onClick={() => onOpenChange(false)}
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
                  Saving...
                </>
              ) : (
                <>
                  <Save className="size-3.5 mr-1.5" />
                  Save Changes
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
