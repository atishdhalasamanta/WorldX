"use client";

import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase/client";
import { usePlayerStore } from "@/lib/playerStore";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";

export function usePlayerRealtimeSync() {
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel("songs-realtime-sync")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "songs",
        },
        async (payload) => {
          try {
            const songId =
              (payload.new as { id?: string | number })?.id ??
              (payload.old as { id?: string | number })?.id;

            if (songId === undefined) return;

            const { data, error } = await supabase
              .from("songs")
              .select("*")
              .eq("id", songId as string | number)
              .single();

            if (error || !data) return;

            const updatedSong = mapDbSongToPlayer(data);

            usePlayerStore.getState().setSongs((prevSongs) => {
              const existingIndex = prevSongs.findIndex(
                (s) => s.id === updatedSong.id
              );
              if (existingIndex >= 0) {
                const newSongs = [...prevSongs];
                newSongs[existingIndex] = updatedSong;
                return newSongs;
              }
              return prevSongs;
            });
          } catch {
            // sync error, non-critical
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, []);
}