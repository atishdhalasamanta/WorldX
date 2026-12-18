"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Radio,
  ArrowLeft,
  Share2,
  Users,
  ListMusic,
  MessageSquare,
  Wifi,
  WifiOff,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import type {
  ListeningRoom,
  RoomParticipant,
  QueueItem,
  RoomMessage,
} from "@/types/listening-party";
import { useListeningPartySync } from "@/hooks/useListeningPartySync";
import { PartyVisualizer } from "./PartyVisualizer";
import { PartyControls } from "./PartyControls";
import { PartyQueuePanel } from "./PartyQueuePanel";
import { PartyChatPanel } from "./PartyChatPanel";
import { PartyParticipantsPanel } from "./PartyParticipantsPanel";
import { ShareInviteModal } from "./ShareInviteModal";
import { PasscodePromptModal } from "./PasscodePromptModal";
import { usePlayerStore } from "@/lib/playerStore";
import { skipToNextQueueSong } from "@/app/actions/listening-party";
import { toast } from "sonner";

interface ListeningPartyRoomClientProps {
  initialRoom: ListeningRoom | null;
  initialParticipants?: RoomParticipant[];
  initialQueue?: QueueItem[];
  initialMessages?: RoomMessage[];
  currentUserId?: string | null;
  currentUserName?: string;
  currentUserAvatar?: string | null;
  isHost: boolean;
  requiresPasscode?: boolean;
  roomId: string;
}

export function ListeningPartyRoomClient({
  initialRoom,
  initialParticipants = [],
  initialQueue = [],
  initialMessages = [],
  currentUserId,
  currentUserName = "Listener",
  currentUserAvatar,
  isHost,
  requiresPasscode = false,
  roomId,
}: ListeningPartyRoomClientProps) {
  const router = useRouter();
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [passcodeModalOpen, setPasscodeModalOpen] = useState(requiresPasscode);
  const [activeTab, setActiveTab] = useState<"queue" | "chat" | "listeners">("queue");

  // Fallback room object if waiting for passcode unlock
  const fallbackRoom: ListeningRoom = initialRoom || {
    id: roomId,
    name: "Private Listening Party",
    description: "",
    hostId: "",
    hostName: "Host",
    isPrivate: true,
    inviteToken: "",
    joinCode: "",
    status: "active",
    maxParticipants: 20,
    currentSongId: null,
    playbackPosition: 0,
    playbackState: "paused",
    playbackUpdatedAt: new Date().toISOString(),
    activeParticipantsCount: 1,
    lastActivityAt: new Date().toISOString(),
    expiresAt: new Date().toISOString(),
    settings: {
      allowGuestSuggestions: true,
      allowVoting: true,
      autoSkipThreshold: 0.5,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const {
    room,
    participants,
    queue,
    messages,
    connectionStatus,
    driftSeconds,
    isSynced,
    reactions,
    broadcastPlayback,
    triggerReaction,
    sendMessage,
    refreshRoomState,
    handleManualResync,
  } = useListeningPartySync({
    roomId,
    initialRoom: fallbackRoom,
    initialParticipants,
    initialQueue,
    initialMessages,
    currentUserId,
    currentUserName,
    currentUserAvatar,
    isHost,
  });

  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const playSong = usePlayerStore((s) => s.playSong);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);

  // Host playback handlers
  const handleHostPlay = () => {
    setIsPlaying(true);
    const audio = document.querySelector("audio");
    audio?.play().catch(() => {});
    broadcastPlayback("play");
  };

  const handleHostPause = () => {
    setIsPlaying(false);
    const audio = document.querySelector("audio");
    audio?.pause();
    broadcastPlayback("pause");
  };

  const handleHostSeek = (position: number) => {
    const audio = document.querySelector("audio");
    if (audio) audio.currentTime = position;
    usePlayerStore.getState().setCurrentTime(position);
    broadcastPlayback("seek", position);
  };

  const handleHostNext = async () => {
    const res = await skipToNextQueueSong(roomId);
    if (res.success && "song" in res && res.song) {
      toast.success(`Playing next track: "${res.song.title}"`);
      playSong(res.song);
      broadcastPlayback("next", 0);
    } else {
      toast.info("No more tracks in the queue. Suggest more tracks!");
    }
  };

  const handleHostPrev = () => {
    handleHostSeek(0);
  };

  // If room is expired or ended
  if (room.status === "ended" || room.status === "expired") {
    return (
      <div className="relative min-h-[70vh] flex flex-col items-center justify-center px-4 max-w-xl mx-auto text-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
          <Radio className="h-8 w-8 opacity-60" />
        </div>
        <h2 className="text-2xl font-bold text-tx-heading">This Listening Party Has Ended</h2>
        <p className="text-sm text-cyan-200/60 leading-relaxed">
          The host ended this session or the party has reached its expiration time. You can return to the lobby to find or create another party!
        </p>
        <div className="pt-2">
          <Link href="/listening-party">
            <Button className="rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-tx-primary font-semibold shadow-[0_0_20px_rgba(6,182,212,0.3)]">
              Back to Party Lobby
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-7xl mx-auto space-y-6">
      {/* Top Navigation Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-cyan-500/15">
        <div className="flex items-center gap-3">
          <Link href="/listening-party">
            <Button
              size="icon"
              variant="outline"
              className="h-9 w-9 rounded-xl border-cyan-500/30 bg-cyan-950/20 text-cyan-300 hover:bg-cyan-500/10"
              title="Back to Lobby"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-tx-heading tracking-tight line-clamp-1">
                {room.name}
              </h1>
              <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-md">
                {room.joinCode}
              </span>
            </div>
            <p className="text-xs text-cyan-300/60">
              Host: <span className="text-cyan-200 font-medium">{room.hostName}</span>
              {room.description ? ` • ${room.description}` : ""}
            </p>
          </div>
        </div>

        {/* Right Status & Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          {/* Connection badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-950/40 border border-cyan-500/20 text-xs font-mono">
            {connectionStatus === "connected" ? (
              <>
                <Wifi className="h-3 w-3 text-emerald-400" />
                <span className="text-emerald-300">Live</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3 text-amber-400 animate-pulse" />
                <span className="text-amber-300 capitalize">{connectionStatus}</span>
              </>
            )}
          </div>

          {/* Share Button */}
          <Button
            size="sm"
            onClick={() => setShareModalOpen(true)}
            className="h-8 gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-xs font-semibold text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.25)] hover:opacity-95"
          >
            <Share2 className="h-3.5 w-3.5" /> Invite Friends
          </Button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (Stage: Visualizer & Controls) - 7 cols */}
        <div className="lg:col-span-7 space-y-5">
          <PartyVisualizer
            currentSong={room.currentSong || currentSong}
            isPlaying={isPlaying}
            activeCount={participants.length}
            reactions={reactions}
            onTriggerReaction={triggerReaction}
            isSynced={isSynced}
            driftSeconds={driftSeconds}
          />

          <PartyControls
            isHost={isHost}
            hostName={room.hostName}
            currentSong={room.currentSong || currentSong}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            onPlay={handleHostPlay}
            onPause={handleHostPause}
            onSeek={handleHostSeek}
            onNext={handleHostNext}
            onPrev={handleHostPrev}
            onResync={handleManualResync}
            isSynced={isSynced}
          />

          {/* Sync & Audio Information Alert */}
          <div className="rounded-xl border border-cyan-500/15 bg-cyan-950/20 p-3 flex items-start gap-2.5 text-xs text-cyan-300/70">
            <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed text-[11px]">
              Audio is synchronized with TuneX Engine v2 using Supabase Realtime low-latency broadcast. Browser audio policies may require a single click before audio plays automatically.
            </p>
          </div>
        </div>

        {/* Right Column (Tabs: Queue, Chat, Listeners) - 5 cols */}
        <div className="lg:col-span-5 h-[560px] flex flex-col">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as "queue" | "chat" | "listeners")}
            className="flex-1 flex flex-col h-full"
          >
            <TabsList className="grid grid-cols-3 bg-cyan-950/30 border border-cyan-500/20 rounded-xl p-1 mb-3">
              <TabsTrigger
                value="queue"
                className="gap-1.5 text-xs font-semibold data-[state=checked]:bg-cyan-500/20 data-[state=checked]:text-cyan-200 data-[state=checked]:border data-[state=checked]:border-cyan-500/40 rounded-lg"
              >
                <ListMusic className="h-3.5 w-3.5" />
                Queue ({queue.filter((q) => q.status === "pending").length})
              </TabsTrigger>
              <TabsTrigger
                value="chat"
                className="gap-1.5 text-xs font-semibold data-[state=checked]:bg-cyan-500/20 data-[state=checked]:text-cyan-200 data-[state=checked]:border data-[state=checked]:border-cyan-500/40 rounded-lg"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Chat ({messages.length})
              </TabsTrigger>
              <TabsTrigger
                value="listeners"
                className="gap-1.5 text-xs font-semibold data-[state=checked]:bg-cyan-500/20 data-[state=checked]:text-cyan-200 data-[state=checked]:border data-[state=checked]:border-cyan-500/40 rounded-lg"
              >
                <Users className="h-3.5 w-3.5" />
                Room ({participants.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="queue" className="flex-1 h-full m-0">
              <PartyQueuePanel
                roomId={roomId}
                queue={queue}
                isHost={isHost}
                currentUserId={currentUserId}
                allowSuggestions={room.settings.allowGuestSuggestions}
                allowVoting={room.settings.allowVoting}
                onQueueUpdated={refreshRoomState}
              />
            </TabsContent>

            <TabsContent value="chat" className="flex-1 h-full m-0">
              <PartyChatPanel
                messages={messages}
                onSendMessage={sendMessage}
                currentUserId={currentUserId}
              />
            </TabsContent>

            <TabsContent value="listeners" className="flex-1 h-full m-0">
              <PartyParticipantsPanel
                roomId={roomId}
                participants={participants}
                isHost={isHost}
                currentUserId={currentUserId}
                onParticipantUpdated={refreshRoomState}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Share & Invite Modal */}
      <ShareInviteModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        room={room}
      />

      {/* Passcode Prompt Modal */}
      {requiresPasscode && (
        <PasscodePromptModal
          isOpen={passcodeModalOpen}
          roomId={roomId}
          roomName={room.name}
          onSuccess={() => {
            setPasscodeModalOpen(false);
            refreshRoomState();
          }}
          onCancel={() => {
            router.push("/listening-party");
          }}
        />
      )}
    </div>
  );
}
