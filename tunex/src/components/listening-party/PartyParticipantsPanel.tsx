"use client";

import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Users,
  Crown,
  UserX,
  LogOut,
  PowerOff,
  Headphones,
  User,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { RoomParticipant } from "@/types/listening-party";
import {
  kickRoomParticipant,
  transferRoomHost,
  endListeningRoom,
  leaveListeningRoom,
} from "@/app/actions/listening-party";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface PartyParticipantsPanelProps {
  roomId: string;
  participants: RoomParticipant[];
  isHost: boolean;
  currentUserId?: string | null;
  onParticipantUpdated: () => void;
}

export function PartyParticipantsPanel({
  roomId,
  participants,
  isHost,
  currentUserId,
  onParticipantUpdated,
}: PartyParticipantsPanelProps) {
  const router = useRouter();
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const handleKick = async (targetUserId: string, targetName: string) => {
    if (!confirm(`Are you sure you want to remove ${targetName} from the party?`)) return;

    setLoadingAction(`kick_${targetUserId}`);
    try {
      const res = await kickRoomParticipant(roomId, targetUserId);
      if (res.success) {
        toast.success(`${targetName} was removed from the party.`);
        onParticipantUpdated();
      } else {
        toast.error(res.error || "Failed to remove user.");
      }
    } catch {
      toast.error("Error kicking participant.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleTransfer = async (targetUserId: string, targetName: string) => {
    if (!confirm(`Transfer host ownership to ${targetName}? You will become a regular participant.`))
      return;

    setLoadingAction(`transfer_${targetUserId}`);
    try {
      const res = await transferRoomHost(roomId, targetUserId);
      if (res.success) {
        toast.success(`Host ownership transferred to ${targetName}!`);
        onParticipantUpdated();
      } else {
        toast.error(res.error || "Failed to transfer host.");
      }
    } catch {
      toast.error("Error transferring host.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleEndRoom = async () => {
    if (!confirm("Are you sure you want to end this listening party for everyone?")) return;

    setLoadingAction("end");
    try {
      const res = await endListeningRoom(roomId);
      if (res.success) {
        toast.success("Listening party ended.");
        router.push("/listening-party");
      } else {
        toast.error(res.error || "Failed to end party.");
      }
    } catch {
      toast.error("Error ending party.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleLeave = async () => {
    setLoadingAction("leave");
    try {
      await leaveListeningRoom(roomId);
      toast.info("You left the listening party.");
      router.push("/listening-party");
    } catch {
      router.push("/listening-party");
    }
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-cyan-500/20 bg-gradient-to-b from-[#060c18]/90 to-[#02050b]/95 p-4 sm:p-5 backdrop-blur-xl shadow-[0_0_35px_rgba(6,182,212,0.08)]">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-cyan-500/10">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-tx-heading">Listeners in Room</h3>
        </div>
        <span className="rounded-full bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 text-xs font-mono font-semibold text-cyan-300">
          {participants.length}
        </span>
      </div>

      {/* Participants List */}
      <ScrollArea className="flex-1 pr-3 my-3">
        <div className="space-y-2">
          {participants.map((p) => {
            const isMe = currentUserId ? p.userId === currentUserId : false;
            const isUserHost = p.role === "host";

            return (
              <div
                key={p.userId}
                className="group flex items-center justify-between gap-3 rounded-xl border border-cyan-500/10 bg-cyan-950/20 p-2.5 hover:bg-cyan-950/30 transition-all"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Avatar */}
                  <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-cyan-500/30 bg-cyan-950/60">
                    {p.userAvatar ? (
                      <SafeImage
                        src={p.userAvatar}
                        alt={p.userName}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-cyan-400">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                    {/* Active green dot */}
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 border border-[#060c18]" />
                  </div>

                  {/* Name & Role */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-semibold text-tx-primary line-clamp-1">
                        {p.userName}
                      </p>
                      {isMe && (
                        <span className="text-[10px] text-cyan-400 font-medium">(You)</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      {isUserHost ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.2 rounded">
                          <Crown className="h-2.5 w-2.5 text-amber-400" /> Host
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-cyan-300/60">
                          <Headphones className="h-2.5 w-2.5" /> Listener
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Host Actions on other participants */}
                {isHost && !isMe && !isUserHost && (
                  <div className="flex items-center gap-1 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleTransfer(p.userId, p.userName)}
                      disabled={loadingAction === `transfer_${p.userId}`}
                      className="h-7 px-2 text-[11px] text-amber-300 hover:bg-amber-500/10 hover:text-amber-200 rounded-lg"
                      title="Transfer Host"
                    >
                      Make Host
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleKick(p.userId, p.userName)}
                      disabled={loadingAction === `kick_${p.userId}`}
                      className="h-7 w-7 text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-lg"
                      title="Remove from Room"
                    >
                      <UserX className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>

      {/* Footer Actions */}
      <div className="pt-2 border-t border-cyan-500/10 space-y-2">
        {isHost ? (
          <Button
            variant="destructive"
            onClick={handleEndRoom}
            disabled={loadingAction === "end"}
            className="w-full h-9 bg-red-500/15 border border-red-500/30 text-red-300 hover:bg-red-500/25 hover:text-red-200 text-xs font-semibold gap-1.5"
          >
            {loadingAction === "end" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <PowerOff className="h-3.5 w-3.5" /> End Party for Everyone
              </>
            )}
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={handleLeave}
            disabled={loadingAction === "leave"}
            className="w-full h-9 border-cyan-500/20 text-cyan-300 hover:bg-cyan-950/40 text-xs font-semibold gap-1.5"
          >
            {loadingAction === "leave" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <LogOut className="h-3.5 w-3.5" /> Leave Party
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
