"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Share2, Copy, Check, Lock, Globe, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { ListeningRoom } from "@/types/listening-party";

interface ShareInviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: ListeningRoom;
}

export function ShareInviteModal({ isOpen, onClose, room }: ShareInviteModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const inviteUrl = room.isPrivate
    ? `${baseUrl}/listening-party/${room.id}?token=${room.inviteToken}`
    : `${baseUrl}/listening-party/${room.id}`;

  const copyToClipboard = async (text: string, isLink: boolean) => {
    try {
      await navigator.clipboard.writeText(text);
      if (isLink) {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      } else {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
      }
      toast.success(isLink ? "Invite link copied to clipboard!" : "Room code copied!");
    } catch {
      toast.error("Failed to copy to clipboard.");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md border border-cyan-500/20 bg-[#070b14]/95 text-cyan-50 backdrop-blur-2xl shadow-[0_0_50px_rgba(6,182,212,0.15)] sm:rounded-2xl">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Share2 className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-bold tracking-tight text-tx-heading">
              Invite Friends to Party
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-cyan-200/60">
            Share this link or party code. Friends will automatically join your synchronized session.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Room Summary Badge */}
          <div className="flex items-center justify-between rounded-xl border border-cyan-500/15 bg-cyan-950/20 p-3">
            <div>
              <p className="text-sm font-semibold text-tx-primary">{room.name}</p>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-cyan-300/70">
                <span>Hosted by {room.hostName}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  {room.isPrivate ? (
                    <>
                      <Lock className="h-3 w-3 text-violet-400" /> Private
                    </>
                  ) : (
                    <>
                      <Globe className="h-3 w-3 text-cyan-400" /> Public
                    </>
                  )}
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                Live
              </span>
            </div>
          </div>

          {/* Direct Invite Link */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-cyan-200/80">
              Secure Direct Invite Link
            </label>
            <div className="flex gap-2">
              <Input
                readOnly
                value={inviteUrl}
                className="border-cyan-500/20 bg-cyan-950/20 text-xs text-cyan-200 font-mono select-all focus-visible:ring-0"
              />
              <Button
                type="button"
                onClick={() => copyToClipboard(inviteUrl, true)}
                className="border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 shrink-0"
              >
                {copiedLink ? (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy Link
                  </>
                )}
              </Button>
            </div>
            {room.isPrivate && (
              <p className="text-[10px] text-violet-300/60 flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-violet-400" /> Includes secure access token so your friends join directly without entering the passcode.
              </p>
            )}
          </div>

          {/* Room Join Code */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-cyan-200/80">Room Code</label>
            <div className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-cyan-950/30 p-2.5 px-4">
              <div>
                <span className="font-mono text-xl font-bold tracking-widest text-cyan-300">
                  {room.joinCode}
                </span>
                <p className="text-[10px] text-cyan-300/40">
                  Friends can enter this code in the listening party lobby
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyToClipboard(room.joinCode, false)}
                className="border-cyan-500/30 bg-cyan-950/40 text-cyan-300 hover:bg-cyan-500/10"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>

          {room.isPrivate && room.passcode && (
            <div className="rounded-lg border border-violet-500/20 bg-violet-950/20 p-2.5 text-xs flex items-center justify-between">
              <span className="text-violet-200/80">Room Passcode:</span>
              <span className="font-mono font-bold text-violet-300 tracking-wider">
                {room.passcode}
              </span>
            </div>
          )}

          <div className="pt-2">
            <Button
              type="button"
              onClick={onClose}
              className="w-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/25"
            >
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
