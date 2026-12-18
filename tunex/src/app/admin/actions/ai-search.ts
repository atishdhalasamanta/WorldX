"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";

export async function aiSearchContent(query: string): Promise<unknown> {
  if (!query || query.trim().length < 2) {
    return { error: "Query must be at least 2 characters" };
  }
  try {
    const q = query.trim();
    const [songsRes, artistsRes, moviesRes] = await Promise.all([
      supabaseAdmin.from("songs").select("id, title, artist, plays").ilike("title", `%${q}%`).limit(5),
      supabaseAdmin.from("artists").select("id, name, plays").ilike("name", `%${q}%`).limit(5),
      supabaseAdmin.from("movies").select("id, name, play_count").ilike("name", `%${q}%`).limit(5),
    ]);
    return {
      songs: (songsRes.data || []).map((s: { id: string; title: string; artist: string; plays: number }) => ({ id: s.id, title: s.title, artist: s.artist, plays: s.plays })),
      artists: (artistsRes.data || []).map((a: { id: string; name: string; plays: number }) => ({ id: a.id, name: a.name, plays: a.plays })),
      movies: (moviesRes.data || []).map((m: { id: string; name: string; play_count: number }) => ({ id: m.id, name: m.name, plays: m.play_count })),
    };
  } catch {
    return { error: "Failed to search content" };
  }
}
