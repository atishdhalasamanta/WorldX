"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sliders, Disc3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { createPartyMixRoom } from "@/app/actions/partymix";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateRoomModal({ isOpen, onClose }: CreateRoomModalProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [allowVoting, setAllowVoting] = useState(true);
  const [allowMembersToAdd, setAllowMembersToAdd] = useState(true);
  const [preventDuplicates, setPreventDuplicates] = useState(true);
  const [maxQueuePerUser, setMaxQueuePerUser] = useState(10);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a room name");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await createPartyMixRoom({
        name: name.trim(),
        description: description.trim(),
        queueSettings: {
          allowVoting,
          allowMembersToAdd,
          preventDuplicates,
          maxQueuePerUser,
        },
      });

      if (res.success && res.room) {
        toast.success(`PartyMix room "${res.room.name}" created!`);
        onClose();
        router.push(`/party-mix/${res.room.id}`);
      } else {
        toast.error(res.error || "Failed to create PartyMix room");
      }
    } catch (err) {
      toast.error("An unexpected error occurred");
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-violet-500/25 bg-[#090314]/95 p-6 shadow-[0_0_50px_rgba(139,92,246,0.3)] backdrop-blur-xl"
        >
          {/* Neon Corner Accents */}
          <div className="pointer-events-none absolute -top-24 -left-24 h-48 w-48 rounded-full bg-violet-600/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-24 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl" />

          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-violet-500/15">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 shadow-[0_0_15px_rgba(168,85,247,0.5)]">
                <Disc3 className="h-5 w-5 text-tx-secondary animate-spin-slow" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-tx-heading flex items-center gap-2">
                  Create PartyMix Room
                </h2>
                <p className="text-xs text-violet-300/70">
                  Real-time collaborative queue with fair voting
                </p>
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

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {/* Room Name */}
            <div className="space-y-1.5">
              <Label htmlFor="room-name" className="text-sm font-medium text-violet-200">
                Room Name <span className="text-pink-500">*</span>
              </Label>
              <Input
                id="room-name"
                placeholder="e.g. Synthwave Cyber Lounge, Friday Night Bass"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                required
                className="border-violet-500/30 bg-violet-950/20 text-tx-primary placeholder:text-violet-400/40 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/40 rounded-xl"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="room-desc" className="text-sm font-medium text-violet-200">
                Description <span className="text-xs text-violet-400/60">(Optional)</span>
              </Label>
              <Input
                id="room-desc"
                placeholder="Drop your favorite bangers & vote for the next track!"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={140}
                className="border-violet-500/30 bg-violet-950/20 text-tx-primary placeholder:text-violet-400/40 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/40 rounded-xl"
              />
            </div>

            {/* Queue & Voting Rules */}
            <div className="rounded-2xl border border-violet-500/20 bg-violet-950/30 p-4 space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                <Sliders className="h-3.5 w-3.5" /> Queue & Fair Voting Rules
              </div>

              {/* Allow Voting */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-tx-primary">Democratic Voting</div>
                  <div className="text-xs text-violet-300/70">
                    Members can upvote songs. Highest votes play next.
                  </div>
                </div>
                <Switch
                  checked={allowVoting}
                  onCheckedChange={setAllowVoting}
                  className="data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-violet-500 data-[state=checked]:to-cyan-400"
                />
              </div>

              {/* Allow Members to Add */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-tx-primary">Member Additions</div>
                  <div className="text-xs text-violet-300/70">
                    Allow all room participants to add catalogue songs.
                  </div>
                </div>
                <Switch
                  checked={allowMembersToAdd}
                  onCheckedChange={setAllowMembersToAdd}
                  className="data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-violet-500 data-[state=checked]:to-cyan-400"
                />
              </div>

              {/* Prevent Duplicates */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-tx-primary">Block Duplicate Songs</div>
                  <div className="text-xs text-violet-300/70">
                    Prevent the same track from being queued multiple times.
                  </div>
                </div>
                <Switch
                  checked={preventDuplicates}
                  onCheckedChange={setPreventDuplicates}
                  className="data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-violet-500 data-[state=checked]:to-cyan-400"
                />
              </div>

              {/* Max Songs per user */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-xs text-violet-200">
                  <span>Max pending songs per member:</span>
                  <span className="font-semibold text-cyan-400">{maxQueuePerUser} tracks</span>
                </div>
                <Slider
                  min={1}
                  max={25}
                  step={1}
                  value={[maxQueuePerUser]}
                  onValueChange={([val]) => setMaxQueuePerUser(val)}
                  className="py-1"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                className="text-violet-300 hover:text-tx-hover hover:bg-violet-500/10 rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !name.trim()}
                className="rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 px-6 py-2.5 font-semibold text-tx-primary shadow-[0_0_20px_rgba(139,92,246,0.5)] hover:opacity-95 transition disabled:opacity-50"
              >
                {isSubmitting ? "Launching Party..." : "Create Room"}
              </Button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
