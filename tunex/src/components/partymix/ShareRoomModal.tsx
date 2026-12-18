"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Copy, Check, RefreshCw, Share2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { rotatePartyMixInvite } from "@/app/actions/partymix";
import { toast } from "sonner";

interface ShareRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  roomName: string;
  joinCode: string;
  inviteToken: string;
  isHost: boolean;
  onInviteRotated?: (newCode: string, newToken: string) => void;
}

export function ShareRoomModal({
  isOpen,
  onClose,
  roomId,
  roomName,
  joinCode,
  inviteToken,
  isHost,
  onInviteRotated,
}: ShareRoomModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isRotating, setIsRotating] = useState(false);

  if (!isOpen) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const inviteUrl = `${origin}/party-mix/${roomId}?token=${inviteToken}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      toast.success("Invite link copied to clipboard!");
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(joinCode);
      setCopiedCode(true);
      toast.success(`Room Code ${joinCode} copied!`);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.error("Failed to copy code");
    }
  };

  const handleRotate = async () => {
    if (!confirm("Are you sure? Rotating the invite will invalidate the previous invite link and code.")) {
      return;
    }

    try {
      setIsRotating(true);
      const res = await rotatePartyMixInvite(roomId);
      if (res.success && res.newJoinCode && res.newInviteToken) {
        toast.success("Invite link & room code rotated successfully!");
        onInviteRotated?.(res.newJoinCode, res.newInviteToken);
      } else {
        toast.error(res.error || "Failed to rotate invite");
      }
    } catch {
      toast.error("An error occurred rotating the invite");
    } finally {
      setIsRotating(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-md overflow-hidden rounded-3xl border border-violet-500/25 bg-[#090314]/95 p-6 shadow-[0_0_50px_rgba(139,92,246,0.3)] backdrop-blur-xl space-y-5"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-violet-500/15">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.5)]">
                <Share2 className="h-5 w-5 text-tx-heading" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-tx-heading">Invite Friends</h2>
                <p className="text-xs text-violet-300/70">{roomName}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-2 text-violet-400 hover:bg-violet-500/10 hover:text-tx-hover transition"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Join Code Box */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Room Code
            </label>
            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-violet-500/30 bg-violet-950/40">
              <span className="font-mono text-2xl font-bold tracking-widest text-tx-heading drop-shadow-[0_0_10px_rgba(168,85,247,0.8)]">
                {joinCode}
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={copyCode}
                className="rounded-xl border-violet-500/30 bg-violet-900/40 text-violet-200 hover:bg-violet-800 hover:text-tx-hover"
              >
                {copiedCode ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                <span className="ml-1.5">{copiedCode ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>

          {/* Invite Link Box */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Direct Invite Link
            </label>
            <div className="flex gap-2">
              <Input
                readOnly
                value={inviteUrl}
                className="rounded-xl border-violet-500/30 bg-violet-950/20 text-xs text-violet-200"
              />
              <Button
                onClick={copyLink}
                className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-tx-primary font-medium hover:opacity-95 px-4"
              >
                {copiedLink ? <Check className="h-4 w-4 text-tx-primary" /> : <Copy className="h-4 w-4 text-tx-primary" />}
              </Button>
            </div>
          </div>

          {/* Host Revoke/Rotate Controls */}
          {isHost && (
            <div className="pt-2 border-t border-violet-500/15">
              <div className="flex items-center justify-between text-xs text-violet-300/70 mb-2">
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-400" /> Host Privacy Controls
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                disabled={isRotating}
                onClick={handleRotate}
                className="w-full rounded-xl border border-violet-500/20 bg-violet-950/20 text-xs text-violet-300 hover:text-tx-hover hover:bg-violet-900/40"
              >
                <RefreshCw className={`h-3.5 w-3.5 mr-2 ${isRotating ? "animate-spin" : ""}`} />
                Rotate Invite Link &amp; Code
              </Button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
