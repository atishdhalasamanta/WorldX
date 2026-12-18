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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Radio, Lock, Globe, Sparkles, Users, Loader2 } from "lucide-react";
import { createListeningRoom } from "@/app/actions/listening-party";
import { toast } from "sonner";

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const COOL_NAMES = [
  "Cyberpunk Midnight Lounge",
  "Neon Bass Syndicate",
  "Cosmic Flow Frequency",
  "Synthwave Sunset Club",
  "Hyperdrive Audio Pod",
  "Sub-Zero Vibez",
  "Deep Space Echoes",
  "Electric Dream Station",
];

export function CreateRoomModal({ isOpen, onClose }: CreateRoomModalProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [maxParticipants, setMaxParticipants] = useState(20);
  const [allowGuestSuggestions, setAllowGuestSuggestions] = useState(true);
  const [allowVoting, setAllowVoting] = useState(true);
  const [loading, setLoading] = useState(false);

  const randomizeName = () => {
    const random = COOL_NAMES[Math.floor(Math.random() * COOL_NAMES.length)];
    setName(random);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a room name.");
      return;
    }
    if (isPrivate && !passcode.trim()) {
      toast.error("Please enter a passcode for private room.");
      return;
    }

    setLoading(true);
    try {
      const res = await createListeningRoom({
        name: name.trim(),
        description: description.trim() || undefined,
        isPrivate,
        passcode: isPrivate ? passcode.trim() : undefined,
        maxParticipants,
        settings: {
          allowGuestSuggestions,
          allowVoting,
        },
      });

      if (res.success && res.room) {
        toast.success(`Listening Party "${res.room.name}" created!`);
        onClose();
        router.push(`/listening-party/${res.room.id}`);
      } else {
        toast.error(res.error || "Failed to create listening room.");
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md border border-cyan-500/20 bg-[#070b14]/95 text-cyan-50 backdrop-blur-2xl shadow-[0_0_50px_rgba(6,182,212,0.15)] sm:rounded-2xl">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Radio className="h-4 w-4 animate-pulse" />
            </div>
            <DialogTitle className="text-xl font-bold tracking-tight text-tx-heading">
              Create Listening Party
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-cyan-200/60">
            Host a real-time synchronized music session with friends and listeners.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate} className="space-y-4 pt-2">
          {/* Room Name */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium text-cyan-200/80">Room Name</Label>
              <button
                type="button"
                onClick={randomizeName}
                className="flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                <Sparkles className="h-3 w-3" />
                Randomize
              </button>
            </div>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Cyberpunk Midnight Lounge"
              className="border-cyan-500/20 bg-cyan-950/20 text-sm text-cyan-100 placeholder:text-cyan-500/30 focus-visible:border-cyan-500/60 focus-visible:ring-cyan-500/20"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-cyan-200/80">Description (Optional)</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What vibe are we tuning into?"
              className="border-cyan-500/20 bg-cyan-950/20 text-sm text-cyan-100 placeholder:text-cyan-500/30 focus-visible:border-cyan-500/60 focus-visible:ring-cyan-500/20"
            />
          </div>

          {/* Public vs Private */}
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-950/10 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isPrivate ? (
                  <Lock className="h-4 w-4 text-violet-400" />
                ) : (
                  <Globe className="h-4 w-4 text-cyan-400" />
                )}
                <div>
                  <p className="text-xs font-semibold text-tx-primary">
                    {isPrivate ? "Private Room" : "Public Lounge"}
                  </p>
                  <p className="text-[10px] text-cyan-200/50">
                    {isPrivate
                      ? "Requires passcode or secure invite link to enter"
                      : "Anyone on TuneX can discover and join"}
                  </p>
                </div>
              </div>
              <Switch
                checked={isPrivate}
                onCheckedChange={setIsPrivate}
                className="data-[state=checked]:bg-cyan-500"
              />
            </div>

            {isPrivate && (
              <div className="pt-2 border-t border-cyan-500/10">
                <Label className="text-[11px] font-medium text-cyan-200/70">
                  Room Passcode / PIN
                </Label>
                <Input
                  type="text"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="e.g. 7788 or secretword"
                  className="mt-1 border-violet-500/30 bg-violet-950/20 text-sm text-violet-200 placeholder:text-violet-500/30 focus-visible:border-violet-500/60"
                  required={isPrivate}
                />
              </div>
            )}
          </div>

          {/* Max Participants */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium text-cyan-200/80 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-cyan-400" />
                Max Listeners
              </Label>
              <span className="text-xs font-bold text-cyan-300">
                {maxParticipants} participants
              </span>
            </div>
            <Slider
              min={2}
              max={50}
              step={1}
              value={[maxParticipants]}
              onValueChange={([val]) => setMaxParticipants(val)}
              className="py-1"
            />
          </div>

          {/* Queue Permissions */}
          <div className="space-y-2 pt-1 border-t border-cyan-500/10">
            <div className="flex items-center justify-between">
              <span className="text-xs text-cyan-200/70">Allow Guest Song Suggestions</span>
              <Switch
                checked={allowGuestSuggestions}
                onCheckedChange={setAllowGuestSuggestions}
                className="data-[state=checked]:bg-cyan-500"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-cyan-200/70">Enable Democratic Song Voting</span>
              <Switch
                checked={allowVoting}
                onCheckedChange={setAllowVoting}
                className="data-[state=checked]:bg-cyan-500"
              />
            </div>
          </div>

          {/* Submit */}
          <div className="pt-3 flex gap-2">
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
              className="flex-1 bg-gradient-to-r from-cyan-500 via-teal-500 to-blue-500 text-tx-primary font-semibold shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:opacity-95"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Launching...
                </>
              ) : (
                "Launch Party"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
