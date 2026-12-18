"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { usePlayerStore } from "@/lib/playerStore";
import * as audioEngine from "@/lib/audioEngine";
import type {
  ListeningRoom,
  RoomParticipant,
  QueueItem,
  RoomMessage,
  PlaybackSyncPayload,
  PlaybackState,
} from "@/types/listening-party";
import {
  getListeningRoom,
  updateRoomPlaybackState,
  sendRoomMessage,
} from "@/app/actions/listening-party";
import { toast } from "sonner";

interface UseListeningPartySyncOptions {
  roomId: string;
  initialRoom: ListeningRoom;
  initialParticipants?: RoomParticipant[];
  initialQueue?: QueueItem[];
  initialMessages?: RoomMessage[];
  currentUserId?: string | null;
  currentUserName?: string;
  currentUserAvatar?: string | null;
  isHost: boolean;
}

export type ConnectionStatus = "connected" | "connecting" | "reconnecting" | "disconnected";

export interface FloatingReaction {
  id: string;
  emoji: string;
  userName: string;
  x: number; // random percentage 10% - 90%
}

export function useListeningPartySync({
  roomId,
  initialRoom,
  initialParticipants = [],
  initialQueue = [],
  initialMessages = [],
  currentUserId,
  currentUserName = "Listener",
  currentUserAvatar,
  isHost,
}: UseListeningPartySyncOptions) {
  const [room, setRoom] = useState<ListeningRoom>(initialRoom);
  const [participants, setParticipants] = useState<RoomParticipant[]>(initialParticipants);
  const [queue, setQueue] = useState<QueueItem[]>(initialQueue);
  const [messages, setMessages] = useState<RoomMessage[]>(initialMessages);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting");
  const [driftSeconds, setDriftSeconds] = useState<number>(0);
  const [isSynced, setIsSynced] = useState<boolean>(true);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const isHostRef = useRef<boolean>(isHost);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);

  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const playSong = usePlayerStore((s) => s.playSong);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);

  // Helper to seek global audio element safely via authoritative audio engine
  const seekAudio = useCallback((targetTime: number) => {
    if (!Number.isFinite(targetTime)) return;
    const safeTime = Math.max(0, targetTime);
    audioEngine.seek(safeTime);
    const audio = audioEngine.getAudioElement() || document.querySelector("audio");
    if (audio) {
      try {
        audio.currentTime = safeTime;
      } catch {}
    }
    usePlayerStore.getState().setCurrentTime(safeTime);
  }, []);

  // Refresh room state from server
  const refreshRoomState = useCallback(async () => {
    try {
      const res = await getListeningRoom(roomId);
      if (res.success && res.room) {
        setRoom(res.room);
        if (res.participants) setParticipants(res.participants);
        if (res.queue) setQueue(res.queue);
        if (res.messages) setMessages(res.messages);

        // If not host and room has active song, sync audio
        if (!isHostRef.current && res.room.currentSong) {
          const expectedElapsed =
            res.room.playbackState === "playing"
              ? (Date.now() - new Date(res.room.playbackUpdatedAt).getTime()) / 1000
              : 0;

          const targetPos = Math.max(0, res.room.playbackPosition + Math.max(0, expectedElapsed));

          const cur = usePlayerStore.getState().currentSong;
          if (cur?.id !== res.room.currentSong.id) {
            playSong(res.room.currentSong);
            setTimeout(() => seekAudio(targetPos), 300);
          } else {
            const audio = audioEngine.getAudioElement() || document.querySelector("audio");
            if (audio && Math.abs(audio.currentTime - targetPos) > 1.5) {
              seekAudio(targetPos);
            }
          }

          if (res.room.playbackState === "playing" && !usePlayerStore.getState().isPlaying) {
            setIsPlaying(true);
            audioEngine.play().catch(() => {
              const audio = audioEngine.getAudioElement() || document.querySelector("audio");
              audio?.play().catch(() => {});
            });
          } else if (res.room.playbackState === "paused" && usePlayerStore.getState().isPlaying) {
            setIsPlaying(false);
            audioEngine.pause();
          }
        }
      }
    } catch (err) {
      console.warn("[ListeningPartySync] Failed to refresh room state:", err);
    }
  }, [roomId, playSong, seekAudio, setIsPlaying]);

  // Host Action: Broadcast playback changes to room
  const broadcastPlayback = useCallback(
    async (action: PlaybackSyncPayload["action"], customPosition?: number) => {
      if (!isHostRef.current) return;

      const audio = audioEngine.getAudioElement() || document.querySelector("audio");
      const currentPos = customPosition !== undefined ? customPosition : audio?.currentTime || currentTime;
      const stateToBroadcast: PlaybackState =
        action === "pause" ? "paused" : isPlaying || action === "play" ? "playing" : "paused";

      const payload: PlaybackSyncPayload = {
        roomId,
        songId: currentSong?.id || null,
        song: currentSong,
        position: currentPos,
        playbackState: stateToBroadcast,
        serverTimestamp: Date.now(),
        action,
        initiatedBy: currentUserId || "host",
      };

      // 1. Send low-latency broadcast through Supabase Realtime channel
      if (channelRef.current) {
        channelRef.current.send({
          type: "broadcast",
          event: "playback_sync",
          payload,
        });
      }

      // 2. Persist to server/db in parallel
      updateRoomPlaybackState(roomId, {
        songId: currentSong?.id || null,
        position: currentPos,
        playbackState: stateToBroadcast,
        action,
      }).catch((e) => console.warn("Failed to persist playback state:", e));

      setRoom((prev) => ({
        ...prev,
        playbackPosition: currentPos,
        playbackState: stateToBroadcast,
        playbackUpdatedAt: new Date().toISOString(),
        currentSongId: currentSong?.id || null,
        currentSong,
      }));
    },
    [roomId, currentSong, currentTime, isPlaying, currentUserId]
  );

  // Send a reaction to float across all screens
  const triggerReaction = useCallback(
    (emoji: string) => {
      const reactionItem: FloatingReaction = {
        id: crypto.randomUUID(),
        emoji,
        userName: currentUserName,
        x: Math.floor(Math.random() * 80) + 10,
      };

      setReactions((prev) => [...prev, reactionItem]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== reactionItem.id));
      }, 3500);

      if (channelRef.current) {
        channelRef.current.send({
          type: "broadcast",
          event: "reaction_burst",
          payload: reactionItem,
        });
      }
    },
    [currentUserName]
  );

  // Send a chat message
  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      const res = await sendRoomMessage(roomId, text.trim(), "chat");
      if (res.success && res.message) {
        setMessages((prev) => [...prev, res.message!]);
        if (channelRef.current) {
          channelRef.current.send({
            type: "broadcast",
            event: "chat_message",
            payload: res.message,
          });
        }
      }
    },
    [roomId]
  );

  // Manual resync with host
  const handleManualResync = useCallback(() => {
    refreshRoomState();
    toast.success("Synchronizing with host...");
  }, [refreshRoomState]);

  // Main Supabase Realtime Channel lifecycle
  useEffect(() => {
    const channel = supabase.channel(`listening-room:${roomId}`, {
      config: {
        broadcast: { ack: false, self: false },
        presence: { key: currentUserId || `anon_${Date.now()}` },
      },
    });

    // 1. Playback synchronization broadcast event
    channel.on(
      "broadcast",
      { event: "playback_sync" },
      ({ payload }: { payload: PlaybackSyncPayload }) => {
        // If current client is the host, ignore incoming broadcasts
        if (isHostRef.current) return;

        const { song, songId, position, playbackState, serverTimestamp, action } = payload;
        const transitDelay = Math.max(0, (Date.now() - serverTimestamp) / 1000);
        const expectedPos =
          playbackState === "playing" ? position + transitDelay : position;

        const curSong = usePlayerStore.getState().currentSong;

        // If song changed
        if (song && curSong?.id !== songId) {
          playSong(song);
          setTimeout(() => seekAudio(expectedPos), 300);
        } else {
          // Compare drift
          const audio = audioEngine.getAudioElement() || document.querySelector("audio");
          if (audio) {
            const drift = Math.abs(audio.currentTime - expectedPos);
            setDriftSeconds(drift);
            setIsSynced(drift < 1.5);

            // Resync if drift exceeds threshold
            if (drift > 1.5) {
              seekAudio(expectedPos);
            }
          }
        }

        // Match play / pause state
        if (playbackState === "playing") {
          setIsPlaying(true);
          audioEngine.play().catch(() => {
            const audio = audioEngine.getAudioElement() || document.querySelector("audio");
            audio?.play().catch(() => {});
          });
        } else {
          setIsPlaying(false);
          audioEngine.pause();
        }

        setRoom((prev) => ({
          ...prev,
          currentSongId: songId,
          currentSong: song || prev.currentSong,
          playbackPosition: position,
          playbackState,
          playbackUpdatedAt: new Date(serverTimestamp).toISOString(),
        }));

        if (action === "play_queue_item") {
          refreshRoomState();
        }
      }
    );

    // 2. Queue updated broadcast
    channel.on("broadcast", { event: "queue_updated" }, () => {
      refreshRoomState();
    });

    // 3. Floating reaction burst
    channel.on("broadcast", { event: "reaction_burst" }, ({ payload }: { payload: FloatingReaction }) => {
      setReactions((prev) => [...prev, payload]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== payload.id));
      }, 3500);
    });

    // 4. In-room chat messages
    channel.on("broadcast", { event: "chat_message" }, ({ payload }: { payload: RoomMessage }) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === payload.id)) return prev;
        return [...prev, payload];
      });
    });

    // 5. Host ended room or kicked participant
    channel.on("broadcast", { event: "room_ended" }, () => {
      toast.info("The host has ended this listening party.");
      setRoom((prev) => ({ ...prev, status: "ended", playbackState: "ended" }));
      setIsPlaying(false);
      const audio = document.querySelector("audio");
      audio?.pause();
    });

    channel.on("broadcast", { event: "participant_kicked" }, ({ payload }: { payload: { userId: string } }) => {
      if (payload.userId === currentUserId) {
        toast.error("You have been removed from this listening party.");
        window.location.href = "/listening-party";
      } else {
        refreshRoomState();
      }
    });

    // 6. Presence tracking
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      const onlineUsers: RoomParticipant[] = [];

      Object.values(state).forEach((presences) => {
        (presences as Array<Record<string, unknown>>).forEach((p) => {
          if (p.userId && typeof p.userId === "string") {
            onlineUsers.push({
              id: (p.id as string) || crypto.randomUUID(),
              roomId,
              userId: p.userId,
              userName: (p.userName as string) || "Listener",
              userAvatar: (p.userAvatar as string | null) || null,
              role: (p.role as RoomParticipant["role"]) || "participant",
              isActive: true,
              isMuted: false,
              joinedAt: (p.joinedAt as string) || new Date().toISOString(),
              lastSeenAt: new Date().toISOString(),
            });
          }
        });
      });

      if (onlineUsers.length > 0) {
        setParticipants(onlineUsers);
        setRoom((prev) => ({ ...prev, activeParticipantsCount: onlineUsers.length }));
      }
    });

    // Subscribe to channel
    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        setConnectionStatus("connected");

        // Track presence for current user
        if (currentUserId) {
          await channel.track({
            userId: currentUserId,
            userName: currentUserName,
            userAvatar: currentUserAvatar,
            role: isHostRef.current ? "host" : "participant",
            joinedAt: new Date().toISOString(),
          });
        }
      } else if (status === "TIMED_OUT" || status === "CHANNEL_ERROR") {
        setConnectionStatus("reconnecting");
      } else if (status === "CLOSED") {
        setConnectionStatus("disconnected");
      }
    });

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [roomId, currentUserId, currentUserName, currentUserAvatar, playSong, seekAudio, setIsPlaying, refreshRoomState]);

  // Periodic drift check & compensation loop (for participants only)
  useEffect(() => {
    if (isHost) return;

    const interval = setInterval(() => {
      const audio = document.querySelector("audio");
      if (!audio || room.playbackState !== "playing") return;

      const elapsedSinceUpdate =
        (Date.now() - new Date(room.playbackUpdatedAt).getTime()) / 1000;
      const expectedHostPos = room.playbackPosition + Math.max(0, elapsedSinceUpdate);
      const drift = Math.abs(audio.currentTime - expectedHostPos);

      setDriftSeconds(drift);
      setIsSynced(drift < 1.5);

      // Auto-compensate if drift exceeds 2.2 seconds (prevents audio stutter while keeping tight sync)
      if (drift > 2.2) {
        seekAudio(expectedHostPos);
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [isHost, room.playbackPosition, room.playbackState, room.playbackUpdatedAt, seekAudio]);

  return {
    room,
    setRoom,
    participants,
    queue,
    setQueue,
    messages,
    setMessages,
    connectionStatus,
    driftSeconds,
    isSynced,
    reactions,
    broadcastPlayback,
    triggerReaction,
    sendMessage,
    refreshRoomState,
    handleManualResync,
  };
}
