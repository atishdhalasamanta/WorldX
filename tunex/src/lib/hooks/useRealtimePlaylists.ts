"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Playlist } from "@/types";

export function useRealtimePlaylists(userId?: string) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadPlaylists() {
      const { createClient } = await import("@supabase/supabase-js");
      const client = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      let query = client.from("playlists").select("*");
      if (userId) {
        query = query.or(`user_id.eq.${userId},visibility.eq.public`);
      } else {
        query = query.eq("visibility", "public");
      }

      const { data, error } = await query.order("updated_at", { ascending: false });
      if (!mounted) return;
      if (error) {
        console.error("[realtime/playlists] load error:", error);
        setLoading(false);
        return;
      }
      setPlaylists((data as Playlist[]) ?? []);
      setLoading(false);
    }

     loadPlaylists();

     // Remove any previously cached channel with the same name to avoid
     // "cannot add postgres_changes callbacks after subscribe()" errors
     // when the component re-renders or multiple instances exist.
     supabase.removeChannel(
       supabase.channel("playlists-changes"),
     );

     const channel = supabase
       .channel("playlists-changes")
       .on(
         "postgres_changes",
         { event: "*", schema: "public", table: "playlists" },
         (payload) => {
          if (payload.eventType === "INSERT") {
            const newPl = payload.new as Playlist;
            if (!userId || newPl.user_id === userId || newPl.visibility === "public") {
              setPlaylists((prev) => [newPl, ...prev]);
            }
          } else if (payload.eventType === "UPDATE") {
            setPlaylists((prev) => prev.map((p) => (p.id === payload.new.id ? (payload.new as Playlist) : p)));
          } else if (payload.eventType === "DELETE") {
            setPlaylists((prev) => prev.filter((p) => p.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return { playlists, loading };
}
