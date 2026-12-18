"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Play,
  Pause,
  SkipForward,
  Plus,
  Share2,
  Sliders,
  Users,
  Radio,
  ArrowUp,
  ArrowDown,
  Trash2,
  ChevronLeft,
  Volume2,
  VolumeX,
  Disc3,
  Sparkles,
  Info,
  Clock,
  RefreshCw,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { usePlayerStore } from "@/lib/playerStore";
import { usePartyMixSync } from "@/hooks/usePartyMixSync";
import type { PartyMixRoom, PartyMixMember, PartyMixQueueItem } from "@/types/partymix";
import {
  togglePartyMixVote,
  removePartyMixQueueItem,
  reorderPartyMixQueue,
  hostSkipPartyMixTrack,
} from "@/app/actions/partymix";
import { formatDuration } from "@/lib/utils";
import { AddSongModal } from "./AddSongModal";
import { ShareRoomModal } from "./ShareRoomModal";
import { RoomSettingsModal } from "./RoomSettingsModal";
import { toast } from "sonner";

interface PartyMixRoomClientProps {
  initialRoom: PartyMixRoom;
  initialMembers?: PartyMixMember[];
  initialQueue?: PartyMixQueueItem[];
  currentUserId?: string | null;
  currentUserName?: string;
  currentUserAvatar?: string | null;
}

export function PartyMixRoomClient({
  initialRoom,
  initialMembers = [],
  initialQueue = [],
  currentUserId,
  currentUserName = "Listener",
  currentUserAvatar,
}: PartyMixRoomClientProps) {
  const isHost = currentUserId === initialRoom.hostId;

  const {
    room,
    setRoom,
    members,
    queue,
    setQueue,
    connectionStatus,
    driftSeconds,
    isSynced,
    broadcastPlayback,
    broadcastQueueUpdate,
    refreshRoomState,
  } = usePartyMixSync({
    roomId: initialRoom.id,
    initialRoom,
    initialMembers,
    initialQueue,
    currentUserId,
    currentUserName,
    currentUserAvatar,
    isHost,
  });

  // Modal states
  const [isAddSongOpen, setIsAddSongOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isVoting, setIsVoting] = useState<string | null>(null);

  // Player Store integration
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const playSong = usePlayerStore((s) => s.playSong);

  // Filter queue into currently playing and upcoming pending tracks
  const currentlyPlaying = useMemo(
    () => queue.find((i) => i.status === "playing") || null,
    [queue]
  );

  const upcomingQueue = useMemo(
    () => queue.filter((i) => i.status === "pending"),
    [queue]
  );

  // Host: Play/Pause Authoritative Control
  const handleHostTogglePlay = () => {
    if (!isHost) return;

    if (!currentSong && room.currentSong) {
      playSong(room.currentSong);
    }

    const audio = document.querySelector("audio");
    if (isPlaying) {
      audio?.pause();
      usePlayerStore.getState().setIsPlaying(false);
      broadcastPlayback("pause");
    } else {
      audio?.play().catch(() => {});
      usePlayerStore.getState().setIsPlaying(true);
      broadcastPlayback("play");
    }
  };

  // Host: Skip to top-voted song in queue
  const handleHostSkip = async () => {
    if (!isHost) return;
    try {
      const res = await hostSkipPartyMixTrack(room.id);
      if (res.success && res.nextSong) {
        toast.success(`Advancing to "${res.nextSong.title}"`);
        playSong(res.nextSong);
        broadcastPlayback("skip", 0);
        broadcastQueueUpdate();
      } else {
        toast.info("No more upcoming tracks in the PartyMix queue.");
      }
    } catch {
      toast.error("Failed to skip track");
    }
  };

  // Vote on a song (Democratic fair voting)
  const handleVote = async (queueId: string) => {
    if (!currentUserId) {
      toast.error("Sign in to vote on tracks!");
      return;
    }

    try {
      setIsVoting(queueId);

      // Optimistic update
      setQueue((prev) =>
        prev.map((item) => {
          if (item.id === queueId) {
            const nextVoted = !item.hasVoted;
            return {
              ...item,
              hasVoted: nextVoted,
              voteCount: Math.max(0, item.voteCount + (nextVoted ? 1 : -1)),
            };
          }
          return item;
        })
      );

      const res = await togglePartyMixVote(room.id, queueId);
      if (res.success) {
        broadcastQueueUpdate();
      } else {
        toast.error(res.error || "Failed to update vote");
        refreshRoomState();
      }
    } catch {
      toast.error("Voting failed");
      refreshRoomState();
    } finally {
      setIsVoting(null);
    }
  };

  // Remove song from queue
  const handleRemoveTrack = async (queueId: string) => {
    try {
      const res = await removePartyMixQueueItem(room.id, queueId);
      if (res.success) {
        toast.success("Track removed from queue");
        broadcastQueueUpdate();
      } else {
        toast.error(res.error || "Failed to remove track");
      }
    } catch {
      toast.error("Failed to remove track");
    }
  };

  // Host: Reorder tracks manually
  const handleReorder = async (queueId: string, direction: "up" | "down") => {
    if (!isHost) return;
    try {
      const res = await reorderPartyMixQueue(room.id, queueId, direction);
      if (res.success) {
        broadcastQueueUpdate();
      }
    } catch {
      toast.error("Failed to reorder track");
    }
  };

  // Calculate playback percentage
  const currentPlaybackPos = isHost ? currentTime : room.playbackPosition;
  const totalDuration = room.currentSong?.duration || duration || 1;
  const progressPercent = Math.min(100, Math.max(0, (currentPlaybackPos / totalDuration) * 100));

  return (
    <div className="relative min-h-screen px-4 py-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Background Ambient Glows */}
      <div className="pointer-events-none fixed top-12 left-1/3 h-96 w-96 rounded-full bg-violet-600/10 blur-[130px]" />
      <div className="pointer-events-none fixed bottom-12 right-1/4 h-96 w-96 rounded-full bg-cyan-500/10 blur-[130px]" />

      {/* Top Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-violet-500/15 pb-4">
        <div className="flex items-center gap-3">
          <Link href="/party-mix">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-xl border border-violet-500/20 bg-violet-950/20 text-violet-300 hover:text-tx-hover"
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Lobby
            </Button>
          </Link>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-tx-heading">
                {room.name}
              </h1>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                PARTYMIX LIVE
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-violet-300/60 mt-0.5">
              <span>Host: {room.hostName}</span>
              <span>•</span>
              <button
                onClick={() => setIsShareOpen(true)}
                className="font-mono text-cyan-400 hover:underline flex items-center gap-1"
              >
                {room.joinCode}
              </button>
            </div>
          </div>
        </div>

        {/* Status & Control Buttons */}
        <div className="flex items-center gap-2.5">
          {/* Connection Indicator */}
          <div className="flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border border-violet-500/20 bg-violet-950/30">
            <span
              className={`h-2 w-2 rounded-full ${
                connectionStatus === "connected"
                  ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                  : "bg-amber-400 animate-pulse"
              }`}
            />
            <span className="text-violet-200 capitalize">{connectionStatus}</span>
          </div>

          {/* Share / Invite */}
          <Button
            size="sm"
            onClick={() => setIsShareOpen(true)}
            className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-tx-primary font-medium text-xs px-3.5 shadow-[0_0_15px_rgba(139,92,246,0.4)] flex items-center gap-1.5"
          >
            <Share2 className="h-3.5 w-3.5" /> Invite Friends
          </Button>

          {/* Host Settings */}
          {isHost && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsSettingsOpen(true)}
              className="rounded-xl border-violet-500/30 bg-violet-950/30 text-violet-200 hover:text-tx-hover"
            >
              <Sliders className="h-3.5 w-3.5 mr-1.5" /> Settings
            </Button>
          )}
        </div>
      </div>

      {/* Main Grid: Player & Shared Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Section: Authoritative Now Playing & Controls (cols 1-7) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Now Playing Banner */}
          <div className="relative overflow-hidden rounded-3xl border border-violet-500/25 bg-gradient-to-br from-[#12042b]/95 via-[#0b021a]/95 to-[#04081c]/95 p-6 sm:p-8 shadow-[0_0_50px_rgba(139,92,246,0.2)] backdrop-blur-2xl">
            {/* Top Badge: Clearly distinguishes shared queue from personal local playback */}
            <div className="flex items-center justify-between mb-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                <Radio className="h-3 w-3 text-cyan-400 animate-pulse" />
                {isHost ? "You are the Room DJ (Host Playback Authority)" : `Synchronized with DJ ${room.hostName}`}
              </div>

              {!isHost && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-violet-300/60 font-mono">
                    {isSynced ? `In sync (${driftSeconds.toFixed(1)}s)` : `Drift: ${driftSeconds.toFixed(1)}s`}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={refreshRoomState}
                    className="h-7 px-2 rounded-lg text-[11px] text-cyan-400 hover:bg-cyan-500/10"
                    title="Resync with Host"
                  >
                    <RefreshCw className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>

            {/* Current Song Display */}
            {room.currentSong ? (
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                <div className="relative h-44 w-44 sm:h-48 sm:w-48 flex-shrink-0 rounded-2xl overflow-hidden bg-violet-950 border border-violet-500/30 shadow-[0_0_30px_rgba(139,92,246,0.3)]">
                  <SafeImage
                    src={room.currentSong.image || "/covers/default.png"}
                    alt={room.currentSong.title}
                    fill
                    className="object-cover"
                    priority
                  />
                  {isPlaying && (
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <Disc3 className="h-10 w-10 text-cyan-400 animate-spin-slow" />
                    </div>
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left min-w-0 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Now Playing in PartyMix
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-tx-heading truncate">
                    {room.currentSong.title}
                  </h2>
                  <p className="text-base text-violet-200/80 truncate">
                    {room.currentSong.artist}
                  </p>
                  {room.currentSong.album && (
                    <p className="text-xs text-violet-300/50 truncate">
                      Album: {room.currentSong.album}
                    </p>
                  )}

                  {currentlyPlaying?.addedByName && (
                    <div className="pt-2 text-xs text-violet-300/70 flex items-center justify-center sm:justify-start gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-fuchsia-400" />
                      Queued by <span className="font-semibold text-tx-primary">{currentlyPlaying.addedByName}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center text-violet-300/60 space-y-3">
                <Disc3 className="h-16 w-16 opacity-30 text-violet-400 animate-spin-slow" />
                <h3 className="text-lg font-bold text-tx-heading">PartyMix queue is ready</h3>
                <p className="text-xs max-w-sm">
                  Add the first song to start synchronized playback for all listeners!
                </p>
                <Button
                  onClick={() => setIsAddSongOpen(true)}
                  className="rounded-xl bg-violet-600 hover:bg-violet-500 text-tx-heading text-xs px-4 py-2 mt-2"
                >
                  <Plus className="h-4 w-4 mr-1.5" /> Add First Song
                </Button>
              </div>
            )}

            {/* Playback Progress Bar */}
            {room.currentSong && (
              <div className="mt-8 space-y-2">
                <div className="relative h-2 w-full rounded-full bg-violet-950/80 overflow-hidden border border-violet-500/20">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.8)] transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs font-mono text-violet-300/60">
                  <span>{formatDuration(currentPlaybackPos)}</span>
                  <span>{formatDuration(totalDuration)}</span>
                </div>
              </div>
            )}

            {/* Authoritative Playback Controls (Host Only) */}
            {room.currentSong && (
              <div className="mt-6 pt-4 border-t border-violet-500/15 flex items-center justify-between">
                {isHost ? (
                  <div className="flex items-center gap-4">
                    <Button
                      onClick={handleHostTogglePlay}
                      className="rounded-full h-12 w-12 bg-gradient-to-r from-violet-600 to-cyan-500 hover:opacity-95 text-tx-primary shadow-[0_0_20px_rgba(139,92,246,0.6)] flex items-center justify-center"
                      title={isPlaying ? "Pause for All" : "Play for All"}
                    >
                      {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
                    </Button>

                    <Button
                      variant="outline"
                      onClick={handleHostSkip}
                      className="rounded-xl border-violet-500/30 bg-violet-900/30 text-violet-200 hover:text-tx-hover text-xs"
                      title="Skip to next highest voted track"
                    >
                      <SkipForward className="h-4 w-4 mr-1.5" /> Skip to Top-Voted
                    </Button>
                  </div>
                ) : (
                  <div className="text-xs text-violet-300/60 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-cyan-400" />
                    Host controls playback order &amp; track changes
                  </div>
                )}

                {/* Volume Slider for Local Audio */}
                <div className="flex items-center gap-2 w-32 sm:w-40">
                  {volume === 0 ? (
                    <VolumeX className="h-4 w-4 text-violet-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-violet-400" />
                  )}
                  <Slider
                    min={0}
                    max={100}
                    step={1}
                    value={[volume]}
                    onValueChange={([val]) => setVolume(val)}
                    className="py-1"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Section: Collaborative Shared Queue with Fair Voting (cols 8-12) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl border border-violet-500/25 bg-gradient-to-b from-[#0e0420]/95 to-[#070212]/95 p-6 shadow-xl backdrop-blur-2xl space-y-4">
            {/* Queue Header */}
            <div className="flex items-center justify-between pb-3 border-b border-violet-500/15">
              <div>
                <h2 className="text-lg font-bold text-tx-heading flex items-center gap-2">
                  <span>Shared Queue</span>
                  <span className="text-xs font-mono font-normal text-cyan-400 bg-cyan-950/40 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                    {upcomingQueue.length} tracks
                  </span>
                </h2>
                <p className="text-[11px] text-violet-300/60">
                  Ranked democratically by member votes &amp; submission time
                </p>
              </div>

              <Button
                size="sm"
                onClick={() => setIsAddSongOpen(true)}
                className="rounded-xl bg-violet-600 hover:bg-violet-500 text-tx-primary text-xs px-3 py-1.5 shadow-[0_0_12px_rgba(139,92,246,0.4)] flex items-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> Add Track
              </Button>
            </div>

            {/* Upcoming Queue List */}
            {upcomingQueue.length === 0 ? (
              <div className="py-12 text-center text-violet-400/60 space-y-3">
                <Clock className="h-10 w-10 mx-auto opacity-30" />
                <div className="text-sm font-semibold text-tx-metadata">Upcoming queue is empty</div>
                <p className="text-xs max-w-xs mx-auto">
                  Add tracks from the TuneX catalogue to build the queue with your friends!
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsAddSongOpen(true)}
                  className="rounded-xl border-violet-500/30 text-xs text-violet-200 hover:text-tx-hover"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Song
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                {upcomingQueue.map((item, index) => {
                  const isTopRanked = index === 0;
                  const canRemove = isHost || item.addedBy === currentUserId;

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`relative flex items-center justify-between p-3 rounded-2xl border transition-all ${
                        isTopRanked
                          ? "border-cyan-500/40 bg-cyan-950/20 shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                          : "border-violet-500/15 bg-violet-950/20 hover:border-violet-500/30 hover:bg-violet-900/20"
                      }`}
                    >
                      {/* Left: Rank & Artwork & Title */}
                      <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                        {/* Rank Badge */}
                        <div
                          className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${
                            isTopRanked
                              ? "bg-gradient-to-br from-fuchsia-500 to-cyan-400 text-black shadow-[0_0_10px_rgba(6,182,212,0.6)]"
                              : "bg-violet-900/40 text-violet-300 border border-violet-500/20"
                          }`}
                        >
                          #{index + 1}
                        </div>

                        {/* Thumbnail */}
                        <div className="relative h-11 w-11 flex-shrink-0 rounded-xl overflow-hidden bg-violet-950 border border-violet-500/20">
                          <SafeImage
                            src={item.song.image || "/covers/default.png"}
                            alt={item.song.title}
                            fill
                            className="object-cover"
                          />
                        </div>

                        {/* Song Info */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-tx-primary text-xs truncate">
                              {item.song.title}
                            </span>
                            {isTopRanked && (
                              <span className="text-[9px] font-extrabold uppercase tracking-wider text-cyan-400 bg-cyan-950 px-1.5 py-0.2 rounded border border-cyan-500/30 flex-shrink-0">
                                Next Up
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-violet-300/60 truncate flex items-center gap-1.5">
                            <span>{item.song.artist}</span>
                            <span>•</span>
                            <span className="text-violet-400/80">by {item.addedByName}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Voting & Controls */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {/* Democratic Upvote Button */}
                        <Button
                          size="sm"
                          disabled={isVoting === item.id || !room.queueSettings.allowVoting}
                          onClick={() => handleVote(item.id)}
                          className={`rounded-xl px-2.5 py-1 text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            item.hasVoted
                              ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.5)] border border-cyan-400/50"
                              : "border border-violet-500/25 bg-violet-950/40 text-violet-200 hover:bg-violet-800/40 hover:text-tx-hover"
                          }`}
                          title={item.hasVoted ? "Remove your vote" : "Vote for this track"}
                        >
                          <ArrowUp className={`h-3.5 w-3.5 ${item.hasVoted ? "text-cyan-200" : ""}`} />
                          <span>{item.voteCount}</span>
                        </Button>

                        {/* Host Reorder Controls */}
                        {isHost && (
                          <div className="flex flex-col gap-0.5">
                            <button
                              disabled={index === 0}
                              onClick={() => handleReorder(item.id, "up")}
                              className="p-1 text-violet-400 hover:text-tx-hover disabled:opacity-20"
                              title="Move Up"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              disabled={index === upcomingQueue.length - 1}
                              onClick={() => handleReorder(item.id, "down")}
                              className="p-1 text-violet-400 hover:text-tx-hover disabled:opacity-20"
                              title="Move Down"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        )}

                        {/* Remove Button */}
                        {canRemove && (
                          <button
                            onClick={() => handleRemoveTrack(item.id)}
                            className="p-1.5 rounded-lg text-violet-400/70 hover:text-rose-400 hover:bg-rose-500/10 transition"
                            title="Remove from queue"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Tie-breaking rule note */}
            <div className="pt-2 border-t border-violet-500/10 flex items-center gap-1.5 text-[10px] text-violet-300/50">
              <Info className="h-3 w-3 text-cyan-400" />
              <span>Deterministic tie-breaking: Songs with equal votes are ordered by earlier submission time.</span>
            </div>
          </div>

          {/* Room Members Panel */}
          <div className="rounded-3xl border border-violet-500/20 bg-[#090214]/90 p-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-tx-metadata">
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4 text-cyan-400" /> Active Listeners ({members.length})
              </span>
              <span className="text-[10px] text-violet-300/60 font-mono">Live Presence</span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {members.map((member) => {
                const isMemberHost = member.role === "host";
                return (
                  <div
                    key={member.id}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                      isMemberHost
                        ? "border-fuchsia-500/40 bg-fuchsia-950/30 text-tx-primary font-medium"
                        : "border-violet-500/15 bg-violet-950/20 text-violet-200"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span>{member.userName}</span>
                    {isMemberHost && (
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-fuchsia-300 bg-fuchsia-900/60 px-1 py-0.2 rounded">
                        DJ
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <AddSongModal
        isOpen={isAddSongOpen}
        onClose={() => setIsAddSongOpen(false)}
        roomId={room.id}
        currentSongId={room.currentSongId}
        existingQueue={queue}
        onSongAdded={() => {
          broadcastQueueUpdate();
          refreshRoomState();
        }}
      />

      <ShareRoomModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        roomId={room.id}
        roomName={room.name}
        joinCode={room.joinCode}
        inviteToken={room.inviteToken}
        isHost={isHost}
        onInviteRotated={(newCode, newToken) => {
          setRoom((prev) => ({
            ...prev,
            joinCode: newCode,
            inviteToken: newToken,
          }));
        }}
      />

      <RoomSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        roomId={room.id}
        initialSettings={room.queueSettings}
        onSettingsUpdated={(newSettings) => {
          setRoom((prev) => ({
            ...prev,
            queueSettings: newSettings,
          }));
          broadcastQueueUpdate();
        }}
      />
    </div>
  );
}
