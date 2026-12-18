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
import { Lock, ArrowRight, Loader2 } from "lucide-react";
import { joinListeningRoom } from "@/app/actions/listening-party";
import { toast } from "sonner";

interface PasscodePromptModalProps {
  isOpen: boolean;
  roomId: string;
  roomName: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function PasscodePromptModal({
  isOpen,
  roomId,
  roomName,
  onSuccess,
  onCancel,
}: PasscodePromptModalProps) {
  const [passcode, setPasscode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      toast.error("Please enter the passcode.");
      return;
    }

    setLoading(true);
    try {
      const res = await joinListeningRoom({
        roomId,
        passcode: passcode.trim(),
      });

      if (res.success) {
        toast.success("Passcode verified! Welcome to the party.");
        onSuccess();
      } else {
        const errorMsg = "error" in res && typeof res.error === "string" ? res.error : "Incorrect passcode. Please try again.";
        toast.error(errorMsg);
      }
    } catch (err) {
      console.error(err);
      toast.error("Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-w-sm border border-violet-500/30 bg-[#090614]/95 text-tx-primary backdrop-blur-2xl shadow-[0_0_50px_rgba(139,92,246,0.2)] sm:rounded-2xl">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 border border-violet-500/30 text-violet-400">
              <Lock className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-bold tracking-tight text-tx-heading">
              Private Listening Party
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-violet-200/60">
            &quot;{roomName}&quot; is private. Enter the passcode to join the synchronized audio stream.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <Input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter Room Passcode"
            className="border-violet-500/30 bg-violet-950/20 text-center font-mono text-lg tracking-widest text-violet-200 placeholder:text-violet-500/30 focus-visible:border-violet-400 focus-visible:ring-violet-500/20"
            autoFocus
          />

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={loading}
              className="flex-1 border-violet-500/20 text-violet-300 hover:bg-violet-950/30"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-violet-600 to-indigo-600 text-tx-primary font-semibold shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:opacity-95"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Unlock <ArrowRight className="ml-1.5 h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
