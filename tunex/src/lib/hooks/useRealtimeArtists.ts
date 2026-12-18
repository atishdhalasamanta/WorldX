"use client";

import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase/client";

type ArtistEvent = {
  eventType: "INSERT" | "UPDATE" | "DELETE";
  new?: Record<string, unknown>;
  old?: Record<string, unknown>;
};

type RealtimeArtistsCallback = (event: ArtistEvent) => void;

export function useRealtimeArtists(callback: RealtimeArtistsCallback) {
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    const channel = supabase
      .channel("artists-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "artists" },
        (payload) => {
          callbackRef.current({
            eventType: payload.eventType as ArtistEvent["eventType"],
            new: payload.new as Record<string, unknown>,
            old: payload.old as Record<string, unknown>,
          });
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
