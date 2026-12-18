"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { usePlayerStore } from "@/lib/playerStore";
import type {
  PartyMixRoom,
  PartyMixMember,
  PartyMixQueueItem,
  PartyMixPlaybackSyncPayload,
  PartyMixPlaybackState,
} from "@/types/partymix";
import {
  getPartyMixRoom,
  updatePartyMixPlaybackState,
} from "@/app/actions/partymix";
import { toast } from "sonner";

interface UsePartyMixSyncOptions {
  roomId: string;
  initialRoom: PartyMixRoom;
  initialMembers?: PartyMixMember[];
  initialQueue?: PartyMixQueueItem[];
  currentUserId?: string | null;
  currentUserName?: string;
  currentUserAvatar?: string | null;
  isHost: boolean;
}

export type ConnectionStatus = "connected" | "connecting" | "reconnecting" | "disconnected";

export function usePartyMixSync({
  roomId,
  initialRoom,
  initialMembers = [],
  initialQueue = [],
  currentUserId,
  currentUserName = "Listener",
  currentUserAvatar,
  isHost,
}: UsePartyMixSyncOptions) {
  const [room, setRoom] = useState<PartyMixRoom>(initialRoom);
  const [members, setMembers] = useState<PartyMixMember[]>(initialMembers);
  const [queue, setQueue] = useState<PartyMixQueueItem[]>(initialQueue);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting");
  const [driftSeconds, setDriftSeconds] = useState<number>(0);
  const [isSynced, setIsSynced] = useState<boolean>(true);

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

  // Helper to seek global audio element safely
  const seekAudio = useCallback((targetTime: number) => {
    const audio = document.querySelector("audio");
    if (audio && !isNaN(targetTime)) {
      audio.currentTime = Math.max(0, targetTime);
      usePlayerStore.getState().setCurrentTime(Math.max(0, targetTime));
    }
  }, []);

  // Authoritative refresh of room state from server
  const refreshRoomState = useCallback(async () => {
    try {
      const res = await getPartyMixRoom(roomId);
      if (res.success && res.room) {
        setRoom(res.room);
        if (res.members) setMembers(res.members);
        if (res.queue) setQueue(res.queue);

        // If not host and room has an active song, align playback
        if (!isHostRef.current && res.room.currentSong) {
          const expectedElapsed =
            res.room.playbackState === "playing"
              ? (Date.now() - new Date(res.room.playbackUpdatedAt).getTime()) / 1000
              : 0;

          const targetPos = Math.max(0, res.room.playbackPosition + Math.max(0, expectedElapsed));
          const cur = usePlayerStore.getState().currentSong;

          if (cur?.id !== res.room.currentSong.id) {
            playSong(res.room.currentSong);
            setTimeout(() => seekAudio(targetPos), 350);
          } else {
            const audio = document.querySelector("audio");
            if (audio && Math.abs(audio.currentTime - targetPos) > 1.8) {
              seekAudio(targetPos);
            }
          }

          if (res.room.playbackState === "playing" && !usePlayerStore.getState().isPlaying) {
            setIsPlaying(true);
            const audio = document.querySelector("audio");
            audio?.play().catch(() => {});
          } else if (res.room.playbackState === "paused" && usePlayerStore.getState().isPlaying) {
            setIsPlaying(false);
            const audio = document.querySelector("audio");
            audio?.pause();
          }
        }
      }
    } catch (err) {
      console.warn("[PartyMixSync] Failed to refresh room state:", err);
    }
  }, [roomId, playSong, seekAudio, setIsPlaying]);

  // Host Action: Authoritatively broadcast playback changes to all room participants
  const broadcastPlayback = useCallback(
    async (action: PartyMixPlaybackSyncPayload["action"], customPosition?: number) => {
      if (!isHostRef.current) return;

      const audio = document.querySelector("audio");
      const currentPos =
        customPosition !== undefined ? customPosition : audio?.currentTime || currentTime;

      const stateToBroadcast: PartyMixPlaybackState =
        action === "pause" ? "paused" : isPlaying || action === "play" ? "playing" : "paused";

      const payload: PartyMixPlaybackSyncPayload = {
        roomId,
        songId: currentSong?.id || null,
        song: currentSong,
        position: currentPos,
        playbackState: stateToBroadcast,
        serverTimestamp: Date.now(),
        action,
        initiatedBy: currentUserId || "host",
      };

      // 1. Broadcast over Supabase Realtime channel
      if (channelRef.current) {
        channelRef.current.send({
          type: "broadcast",
          event: "partymix:playback_sync",
          payload,
        });
      }

      // 2. Persist state to server in background
      updatePartyMixPlaybackState(roomId, {
        songId: currentSong?.id || null,
        position: currentPos,
        playbackState: stateToBroadcast,
        action,
      }).catch((e) => console.warn("[PartyMixSync] Failed to persist playback state:", e));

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

  // Broadcast queue update signal (e.g. after adding, removing, or reordering a track)
  const broadcastQueueUpdate = useCallback(() => {
    if (channelRef.current) {
      channelRef.current.send({
        type: "broadcast",
        event: "partymix:queue_update",
        payload: { roomId, timestamp: Date.now() },
      });
    }
    refreshRoomState();
  }, [roomId, refreshRoomState]);

  // Main Supabase Realtime Channel Lifecycle
  useEffect(() => {
    const channel = supabase.channel(`partymix-room:${roomId}`, {
      config: {
        broadcast: { ack: false, self: false },
        presence: { key: currentUserId || `guest_${Date.now()}` },
      },
    });

    // 1. Playback sync broadcast listener
    channel.on(
      "broadcast",
      { event: "partymix:playback_sync" },
      ({ payload }: { payload: PartyMixPlaybackSyncPayload }) => {
        // Host ignores incoming playback sync to prevent feedback loop
        if (isHostRef.current) return;

        const { song, songId, position, playbackState, serverTimestamp, action } = payload;
        const transitDelay = Math.max(0, (Date.now() - serverTimestamp) / 1000);
        const expectedPos =
          playbackState === "playing" ? position + transitDelay : position;

        const curSong = usePlayerStore.getState().currentSong;

        // Track changed
        if (song && curSong?.id !== songId) {
          playSong(song);
          setTimeout(() => seekAudio(expectedPos), 350);
        } else {
          // Drift calculation
          const audio = document.querySelector("audio");
          if (audio) {
            const drift = Math.abs(audio.currentTime - expectedPos);
            setDriftSeconds(drift);
            setIsSynced(drift < 1.8);

            // Re-align if drift exceeds 1.8s
            if (drift > 1.8) {
              seekAudio(expectedPos);
            }
          }
        }

        // Play/Pause sync
        const audio = document.querySelector("audio");
        if (playbackState === "playing") {
          setIsPlaying(true);
          audio?.play().catch(() => {});
        } else {
          setIsPlaying(false);
          audio?.pause();
        }

        setRoom((prev) => ({
          ...prev,
          currentSongId: songId,
          currentSong: song || prev.currentSong,
          playbackPosition: position,
          playbackState,
          playbackUpdatedAt: new Date(serverTimestamp).toISOString(),
        }));

        if (action === "skip" || action === "track_change" || action === "queue_advance") {
          refreshRoomState();
        }
      }
    );

    // 2. Queue updated broadcast listener
    channel.on("broadcast", { event: "partymix:queue_update" }, () => {
      refreshRoomState();
    });

    // 3. Room closed broadcast listener
    channel.on("broadcast", { event: "partymix:room_closed" }, () => {
      toast.info("The host has ended this PartyMix session.");
      setRoom((prev) => ({ ...prev, status: "ended", playbackState: "ended" }));
      setIsPlaying(false);
      const audio = document.querySelector("audio");
      audio?.pause();
    });

    // 4. Presence tracking listener
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      const onlineMembers: PartyMixMember[] = [];

      Object.values(state).forEach((presences) => {
        (presences as Array<Record<string, unknown>>).forEach((p) => {
          if (p.userId && typeof p.userId === "string") {
            onlineMembers.push({
              id: (p.id as string) || crypto.randomUUID(),
              roomId,
              userId: p.userId,
              userName: (p.userName as string) || "Listener",
              userAvatar: (p.userAvatar as string | null) || null,
              role: (p.role as PartyMixMember["role"]) || "member",
              isActive: true,
              joinedAt: (p.joinedAt as string) || new Date().toISOString(),
              lastSeenAt: new Date().toISOString(),
            });
          }
        });
      });

      if (onlineMembers.length > 0) {
        setMembers(onlineMembers);
        setRoom((prev) => ({ ...prev, activeMembersCount: onlineMembers.length }));
      }
    });

    // Subscribe to channel
    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        setConnectionStatus("connected");

        if (currentUserId) {
          await channel.track({
            userId: currentUserId,
            userName: currentUserName,
            userAvatar: currentUserAvatar,
            role: isHostRef.current ? "host" : "member",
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
  }, [
    roomId,
    currentUserId,
    currentUserName,
    currentUserAvatar,
    playSong,
    seekAudio,
    setIsPlaying,
    refreshRoomState,
  ]);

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
      setIsSynced(drift < 1.8);

      // Auto-compensate if drift exceeds 2.2 seconds
      if (drift > 2.2) {
        seekAudio(expectedHostPos);
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [isHost, room.playbackPosition, room.playbackState, room.playbackUpdatedAt, seekAudio]);

  return {
    room,
    setRoom,
    members,
    setMembers,
    queue,
    setQueue,
    connectionStatus,
    driftSeconds,
    isSynced,
    broadcastPlayback,
    broadcastQueueUpdate,
    refreshRoomState,
  };
}
