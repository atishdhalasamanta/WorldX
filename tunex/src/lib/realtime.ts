"use client";

import { supabase } from "@/lib/supabase/client";
import { useEffect, useRef } from "react";

type RealtimeCallback = () => void;

export function useRealtimeSubscription(
  table: string,
  callback: RealtimeCallback,
  enabled: boolean = true
) {
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const channel = supabase
      .channel(`${table}-changes`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
        },
        callback
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [table, callback, enabled]);
}

export function useRealtimeSubscriptions(
  tables: string[],
  callback: RealtimeCallback,
  enabled: boolean = true
) {
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!enabled || tables.length === 0) return;

    const channel = supabase.channel("multi-table-changes");

    tables.forEach((table) => {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
        },
        callback
      );
    });

    channel.subscribe();
    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [tables, callback, enabled]);
}

export function useHomepageRealtime(callback: RealtimeCallback, enabled: boolean = true) {
  const tables = [
    "banners",
    "songs",
    "artists",
    "albums",
    "playlists",
    "genres",
    "announcements",
    "homepage_sections",
  ];

  return useRealtimeSubscriptions(tables, callback, enabled);
}

export function useDiscoverRealtime(callback: RealtimeCallback, enabled: boolean = true) {
  const tables = ["songs", "genres"];

  return useRealtimeSubscriptions(tables, callback, enabled);
}

export function useLibraryRealtime(callback: RealtimeCallback, enabled: boolean = true) {
  const tables = ["likes", "playlists", "recently_played", "favorites"];

  return useRealtimeSubscriptions(tables, callback, enabled);
}
