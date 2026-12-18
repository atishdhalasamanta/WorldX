"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KeyRound, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getListeningRoom } from "@/app/actions/listening-party";

interface JoinCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function JoinCodeModal({ isOpen, onClose }: JoinCodeModalProps) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();
    if (!cleanCode) {
      toast.error("Please enter a room code or invite link.");
      return;
    }

    setLoading(true);
    try {
      // Check if user entered a full link
      let lookup = cleanCode;
      if (cleanCode.includes("/listening-party/")) {
        const parts = cleanCode.split("/listening-party/");
        lookup = parts[1]?.split("?")[0] || cleanCode;
      }

      const res = await getListeningRoom(lookup);
      if (res.success && res.room) {
        onClose();
        router.push(`/listening-party/${res.room.id}`);
      } else if (res.requiresPasscode) {
        onClose();
        router.push(`/listening-party/${res.roomId}`);
      } else {
        toast.error(res.error || "Room not found. Check your code.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to connect to room.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm border border-cyan-500/20 bg-[#070b14]/95 text-cyan-50 backdrop-blur-2xl shadow-[0_0_50px_rgba(6,182,212,0.15)] sm:rounded-2xl">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <KeyRound className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-bold tracking-tight text-tx-heading">
              Join with Code or Link
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-cyan-200/60">
            Enter the 6-character party code (e.g. TXP-K89A) or paste an invite link.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleJoin} className="space-y-4 pt-2">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="TXP-XXXX or paste link"
            className="border-cyan-500/30 bg-cyan-950/20 text-center font-mono text-lg font-bold tracking-widest text-cyan-200 placeholder:text-cyan-500/30 placeholder:tracking-normal placeholder:font-sans focus-visible:border-cyan-400 focus-visible:ring-cyan-500/20 uppercase"
            autoFocus
          />

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="flex-1 border-cyan-500/20 text-cyan-300 hover:bg-cyan-950/30"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-500 text-tx-primary font-semibold shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:opacity-95"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Connect <ArrowRight className="ml-1.5 h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
