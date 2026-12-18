"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Song } from "@/types";

export function useRealtimeSongs() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadSongs() {
      const { createClient } = await import("@supabase/supabase-js");
      const client = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { data, error } = await client.from("songs").select("*").order("created_at", { ascending: false });
      if (!mounted) return;
      if (error) {
        console.error("[realtime/songs] load error:", error);
        setLoading(false);
        return;
      }
      setSongs((data as Song[]) ?? []);
      setLoading(false);
    }

    loadSongs();

    const channel = supabase
      .channel("songs-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "songs" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setSongs((prev) => [payload.new as Song, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            setSongs((prev) => prev.map((s) => (s.id === payload.new.id ? (payload.new as Song) : s)));
          } else if (payload.eventType === "DELETE") {
            setSongs((prev) => prev.filter((s) => s.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { songs, loading };
}
