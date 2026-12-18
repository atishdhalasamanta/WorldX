"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sliders, Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { updatePartyMixSettings, closePartyMixRoom } from "@/app/actions/partymix";
import type { PartyMixQueueSettings } from "@/types/partymix";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface RoomSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  initialSettings: PartyMixQueueSettings;
  onSettingsUpdated: (newSettings: PartyMixQueueSettings) => void;
}

export function RoomSettingsModal({
  isOpen,
  onClose,
  roomId,
  initialSettings,
  onSettingsUpdated,
}: RoomSettingsModalProps) {
  const router = useRouter();
  const [allowVoting, setAllowVoting] = useState(initialSettings.allowVoting);
  const [allowMembersToAdd, setAllowMembersToAdd] = useState(initialSettings.allowMembersToAdd);
  const [preventDuplicates, setPreventDuplicates] = useState(initialSettings.preventDuplicates);
  const [maxQueuePerUser, setMaxQueuePerUser] = useState(initialSettings.maxQueuePerUser);
  const [isSaving, setIsSaving] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  if (!isOpen) return null;

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const res = await updatePartyMixSettings(roomId, {
        allowVoting,
        allowMembersToAdd,
        preventDuplicates,
        maxQueuePerUser,
      });

      if (res.success && res.settings) {
        toast.success("PartyMix settings saved!");
        onSettingsUpdated(res.settings);
        onClose();
      } else {
        toast.error(res.error || "Failed to update settings");
      }
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEndRoom = async () => {
    if (!confirm("Are you sure you want to end this PartyMix session for all participants?")) {
      return;
    }

    try {
      setIsClosing(true);
      const res = await closePartyMixRoom(roomId);
      if (res.success) {
        toast.info("PartyMix session ended.");
        onClose();
        router.push("/party-mix");
      } else {
        toast.error(res.error || "Failed to close room");
      }
    } catch {
      toast.error("Failed to close room");
    } finally {
      setIsClosing(false);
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
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500">
                <Sliders className="h-5 w-5 text-tx-heading" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-tx-heading">PartyMix Settings</h2>
                <p className="text-xs text-violet-300/70">Configure queue rules & permissions</p>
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

          {/* Rules Configuration */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-tx-primary">Democratic Fair Voting</div>
                <div className="text-xs text-violet-300/70">
                  Allow participants to upvote upcoming queue songs
                </div>
              </div>
              <Switch
                checked={allowVoting}
                onCheckedChange={setAllowVoting}
                className="data-[state=checked]:bg-cyan-500"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-tx-primary">Allow Member Suggestions</div>
                <div className="text-xs text-violet-300/70">
                  Allow room members to add tracks from TuneX catalogue
                </div>
              </div>
              <Switch
                checked={allowMembersToAdd}
                onCheckedChange={setAllowMembersToAdd}
                className="data-[state=checked]:bg-cyan-500"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-tx-primary">Block Duplicate Tracks</div>
                <div className="text-xs text-violet-300/70">
                  Reject repeated requests for currently playing or queued songs
                </div>
              </div>
              <Switch
                checked={preventDuplicates}
                onCheckedChange={setPreventDuplicates}
                className="data-[state=checked]:bg-cyan-500"
              />
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs text-violet-200">
                <span>Max pending tracks per member:</span>
                <span className="font-semibold text-cyan-400">{maxQueuePerUser}</span>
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

          {/* Save Button */}
          <div className="pt-2">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-tx-primary font-medium hover:opacity-95 shadow-[0_0_15px_rgba(139,92,246,0.4)]"
            >
              {isSaving ? "Saving..." : "Save Settings"}
            </Button>
          </div>

          {/* Danger Zone: End Room */}
          <div className="pt-3 border-t border-rose-500/20">
            <Button
              variant="destructive"
              disabled={isClosing}
              onClick={handleEndRoom}
              className="w-full rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 hover:bg-rose-900/60 hover:text-tx-hover text-xs flex items-center justify-center gap-2"
            >
              <Power className="h-4 w-4" /> End PartyMix Session For All
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
