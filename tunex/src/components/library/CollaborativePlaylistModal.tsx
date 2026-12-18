"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  UserPlus,
  Trash2,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import {
  getPlaylistCollaborators,
  addPlaylistCollaborator,
  removePlaylistCollaborator,
  updatePlaylistCollaboratorRole,
  type PlaylistCollaborator,
} from "@/app/actions/user-playlists";

interface CollaborativePlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlistId: string;
  playlistTitle: string;
  currentUserId: string;
  isOwner: boolean;
}

export function CollaborativePlaylistModal({
  isOpen,
  onClose,
  playlistId,
  playlistTitle,
  currentUserId,
  isOwner,
}: CollaborativePlaylistModalProps) {
  const [collaborators, setCollaborators] = useState<PlaylistCollaborator[]>([]);
  const [inviteIdentifier, setInviteIdentifier] = useState("");
  const [selectedRole, setSelectedRole] = useState<"collaborator" | "viewer">("collaborator");
  const [_isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadCollaborators = useCallback(async () => {
    if (!playlistId || !currentUserId) return;
    setIsLoading(true);
    try {
      const res = await getPlaylistCollaborators(playlistId, currentUserId);
      setCollaborators(res?.collaborators || []);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }, [playlistId, currentUserId]);

  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => {
        void loadCollaborators();
      });
    }
  }, [isOpen, loadCollaborators]);

  const handleAddCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteIdentifier.trim()) {
      toast.error("Please enter a user ID or email");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await addPlaylistCollaborator(
        playlistId,
        currentUserId,
        inviteIdentifier.trim(),
        selectedRole
      );

      if (res.success) {
        toast.success(`Collaborator added as ${selectedRole}`);
        setInviteIdentifier("");
        await loadCollaborators();
      } else {
        toast.error(res.error || "Failed to add collaborator");
      }
    } catch {
      toast.error("Failed to add collaborator");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveCollaborator = async (userId: string) => {
    try {
      const res = await removePlaylistCollaborator(playlistId, currentUserId, userId);
      if (res.success) {
        toast.success("Collaborator removed");
        setCollaborators((prev) => prev.filter((c) => c.user_id !== userId));
      } else {
        toast.error(res.error || "Failed to remove collaborator");
      }
    } catch {
      toast.error("Failed to remove collaborator");
    }
  };

  const handleRoleChange = async (userId: string, newRole: "collaborator" | "viewer") => {
    try {
      const res = await updatePlaylistCollaboratorRole(playlistId, currentUserId, userId, newRole);
      if (res.success) {
        toast.success(`Role updated to ${newRole}`);
        setCollaborators((prev) =>
          prev.map((c) => (c.user_id === userId ? { ...c, role: newRole } : c))
        );
      } else {
        toast.error(res.error || "Failed to update role");
      }
    } catch {
      toast.error("Failed to update role");
    }
  };

  const handleCopyInviteLink = () => {
    const inviteUrl = `${window.location.origin}/playlists/${playlistId}?collab=true`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    toast.success("Collaboration invite link copied!");
    setTimeout(() => setCopiedLink(false), 3000);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg bg-[#0b0f19]/95 border-[#1e293b] text-slate-100 backdrop-blur-2xl p-6 shadow-2xl shadow-cyan-950/40">
        <DialogHeader className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Users className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
                <span>Collaborate on &ldquo;{playlistTitle}&rdquo;</span>
                <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 text-[10px] font-mono">
                  Shared Playlist
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Invite friends and fellow music lovers to curate tracks together in real time
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Invite Form (only for playlist owner) */}
        {isOwner && (
          <form onSubmit={handleAddCollaborator} className="space-y-3 pt-2">
            <div className="flex gap-2">
              <Input
                placeholder="Enter collaborator user ID or email..."
                value={inviteIdentifier}
                onChange={(e) => setInviteIdentifier(e.target.value)}
                className="bg-slate-900/80 border-slate-700/80 text-xs text-white placeholder:text-slate-500"
              />
              <Select
                value={selectedRole}
                onValueChange={(val: "collaborator" | "viewer") => setSelectedRole(val)}
              >
                <SelectTrigger className="w-[125px] bg-slate-900/80 border-slate-700/80 text-xs text-cyan-300 shrink-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 text-xs text-white">
                  <SelectItem value="collaborator">Editor</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="bg-cyan-500 hover:bg-cyan-400 text-black font-semibold shrink-0"
              >
                <UserPlus className="size-4 mr-1" />
                Invite
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyInviteLink}
              className="w-full border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-xs text-slate-300 font-medium"
            >
              {copiedLink ? (
                <>
                  <Check className="size-3.5 mr-1.5 text-cyan-400" />
                  Copied Invite Link
                </>
              ) : (
                <>
                  <Copy className="size-3.5 mr-1.5 text-slate-400" />
                  Copy Direct Collaboration Link
                </>
              )}
            </Button>
          </form>
        )}

        {/* Existing Collaborators List */}
        <div className="space-y-3 pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Active Members ({collaborators.length + 1})
          </p>

          <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-1">
            {/* Owner Row */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/40 border border-slate-800">
              <div className="flex items-center gap-2.5">
                <Avatar className="size-8 border border-cyan-500/30">
                  <AvatarFallback className="bg-cyan-950 text-cyan-300 text-xs font-bold">
                    OWN
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-xs font-semibold text-white">Playlist Owner</p>
                  <p className="text-[10px] text-slate-500">Creator & Administrator</p>
                </div>
              </div>
              <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/40 text-[10px]">
                Owner
              </Badge>
            </div>

            {/* Collaborator Rows */}
            {collaborators.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/40 border border-slate-800/80 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar className="size-8 border border-slate-700">
                    <AvatarImage src={c.profile?.avatar_url || ""} />
                    <AvatarFallback className="bg-slate-800 text-slate-300 text-xs">
                      {c.profile?.full_name?.slice(0, 2).toUpperCase() || "US"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {c.profile?.full_name || c.user_id}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {c.profile?.email || "Collaborator"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isOwner ? (
                    <>
                      <Select
                        value={c.role}
                        onValueChange={(val: "collaborator" | "viewer") =>
                          handleRoleChange(c.user_id, val)
                        }
                      >
                        <SelectTrigger className="h-7 w-[95px] text-[11px] bg-slate-800 border-slate-700 text-slate-200">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-slate-800 text-xs">
                          <SelectItem value="collaborator">Editor</SelectItem>
                          <SelectItem value="viewer">Viewer</SelectItem>
                        </SelectContent>
                      </Select>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveCollaborator(c.user_id)}
                        className="size-7 text-slate-400 hover:text-red-400 hover:bg-red-950/20"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </>
                  ) : (
                    <Badge variant="outline" className="border-slate-700 text-slate-300 text-[10px]">
                      {c.role === "collaborator" ? "Editor" : "Viewer"}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
