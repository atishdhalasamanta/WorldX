"use client";

import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  ListMusic,
  ThumbsUp,
  Play,
  Trash2,
  Plus,
  Sparkles,
  Music2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { QueueItem } from "@/types/listening-party";
import { voteQueueSong, removeQueueSong, playQueueSongNow } from "@/app/actions/listening-party";
import { toast } from "sonner";
import { SongSearchModal } from "./SongSearchModal";

interface PartyQueuePanelProps {
  roomId: string;
  queue: QueueItem[];
  isHost: boolean;
  currentUserId?: string | null;
  allowSuggestions: boolean;
  allowVoting: boolean;
  onQueueUpdated: () => void;
}

export function PartyQueuePanel({
  roomId,
  queue,
  isHost,
  currentUserId,
  allowSuggestions,
  allowVoting,
  onQueueUpdated,
}: PartyQueuePanelProps) {
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [votingMap, setVotingMap] = useState<Record<string, boolean>>({});

  const handleVote = async (queueItemId: string) => {
    if (!allowVoting) {
      toast.info("Voting is disabled in this room's settings.");
      return;
    }

    setVotingMap((prev) => ({ ...prev, [queueItemId]: true }));
    try {
      const res = await voteQueueSong(roomId, queueItemId);
      if (res.success) {
        onQueueUpdated();
      } else {
        toast.error(res.error || "Failed to vote.");
      }
    } catch {
      toast.error("Error voting for song.");
    } finally {
      setVotingMap((prev) => ({ ...prev, [queueItemId]: false }));
    }
  };

  const handlePlayNow = async (queueItemId: string) => {
    if (!isHost) return;
    try {
      const res = await playQueueSongNow(roomId, queueItemId);
      if (res.success) {
        toast.success("Playing selected track now!");
        onQueueUpdated();
      } else {
        toast.error(res.error || "Failed to play track.");
      }
    } catch {
      toast.error("Error playing track.");
    }
  };

  const handleRemove = async (queueItemId: string) => {
    try {
      const res = await removeQueueSong(roomId, queueItemId);
      if (res.success) {
        toast.success("Track removed from queue.");
        onQueueUpdated();
      } else {
        toast.error(res.error || "Failed to remove track.");
      }
    } catch {
      toast.error("Error removing track.");
    }
  };

  const pendingItems = queue.filter((q) => q.status === "pending");

  return (
    <div className="flex h-full flex-col rounded-2xl border border-cyan-500/20 bg-gradient-to-b from-[#060c18]/90 to-[#02050b]/95 p-4 sm:p-5 backdrop-blur-xl shadow-[0_0_35px_rgba(6,182,212,0.08)]">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-cyan-500/10">
        <div className="flex items-center gap-2">
          <ListMusic className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-tx-heading">Party Queue</h3>
          <span className="rounded-full bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.2 text-[11px] font-mono font-semibold text-cyan-300">
            {pendingItems.length}
          </span>
        </div>

        {allowSuggestions && (
          <Button
            size="sm"
            onClick={() => setSearchModalOpen(true)}
            className="h-8 gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-xs font-semibold text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.25)] hover:opacity-95"
          >
            <Plus className="h-3.5 w-3.5" /> Suggest Track
          </Button>
        )}
      </div>

      {/* Queue List */}
      <ScrollArea className="flex-1 pr-3 my-3">
        {pendingItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 mb-3">
              <Music2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-tx-primary">The queue is currently empty</p>
            <p className="text-xs text-cyan-300/50 mt-1 max-w-[240px]">
              Suggest your favorite frequencies to vote them into the next stream!
            </p>
            {allowSuggestions && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSearchModalOpen(true)}
                className="mt-4 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10 gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" /> Suggest First Track
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {pendingItems.map((item, idx) => {
              const hasVoted = currentUserId ? item.votedUserIds.includes(currentUserId) : false;
              const isAddedByMe = currentUserId ? item.addedBy === currentUserId : false;

              return (
                <div
                  key={item.id}
                  className="group relative flex items-center gap-3 rounded-xl border border-cyan-500/10 bg-cyan-950/20 p-2.5 transition-all hover:border-cyan-500/30 hover:bg-cyan-950/35"
                >
                  {/* Position number */}
                  <span className="w-4 text-center font-mono text-xs font-bold text-cyan-400/50">
                    {idx + 1}
                  </span>

                  {/* Album Cover */}
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-cyan-500/20 bg-cyan-950/40">
                    <SafeImage
                      src={item.song.image || item.song.cover_url || "/covers/default.png"}
                      alt={item.song.title}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>

                  {/* Title & Proposer */}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-tx-metadata line-clamp-1">
                      {item.song.title}
                    </p>
                    <p className="text-[11px] text-cyan-300/60 line-clamp-1">
                      {item.song.artist}
                    </p>
                    <span className="text-[10px] text-cyan-400/40">
                      Added by {item.addedByName}
                    </span>
                  </div>

                  {/* Upvote Button */}
                  {allowVoting && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleVote(item.id)}
                      disabled={votingMap[item.id]}
                      className={`h-8 gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all ${
                        hasVoted
                          ? "bg-cyan-500/20 border border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                          : "border border-cyan-500/15 text-cyan-400/70 hover:text-cyan-200 hover:bg-cyan-500/10"
                      }`}
                      title={hasVoted ? "Remove vote" : "Upvote track"}
                    >
                      <ThumbsUp className={`h-3.5 w-3.5 ${hasVoted ? "fill-cyan-400 text-cyan-400" : ""}`} />
                      <span>{item.votesCount}</span>
                    </Button>
                  )}

                  {/* Host Actions */}
                  <div className="flex items-center gap-1 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    {isHost && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handlePlayNow(item.id)}
                        className="h-7 w-7 text-cyan-400 hover:text-cyan-200 hover:bg-cyan-500/20 rounded-lg"
                        title="Play Now"
                      >
                        <Play className="h-3.5 w-3.5 fill-cyan-400" />
                      </Button>
                    )}

                    {(isHost || isAddedByMe) && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleRemove(item.id)}
                        className="h-7 w-7 text-red-400/70 hover:text-red-400 hover:bg-red-500/10 rounded-lg"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {/* Song Search & Add Modal */}
      <SongSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        roomId={roomId}
        onSongAdded={() => {
          setSearchModalOpen(false);
          onQueueUpdated();
        }}
      />
    </div>
  );
}
