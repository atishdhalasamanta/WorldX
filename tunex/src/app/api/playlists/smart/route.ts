import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveUserIdentity } from "@/lib/server/resolve-user";
import { redactSongMediaForGuest } from "@/lib/playback/server-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId } = await auth();

    const [{ data: recentlyAdded }, { data: mostPlayed }] = await Promise.all([
      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .not("audio_url", "is", null)
        .order("created_at", { ascending: false })
        .limit(15),
      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .not("audio_url", "is", null)
        .order("plays", { ascending: false })
        .order("likes", { ascending: false })
        .limit(15),
    ]);

    const favouriteSongs: Array<Record<string, unknown>> = [];
    if (userId) {
      const { textIds, uuidIds } = await resolveUserIdentity(userId);
      const [likesRes, favRes] = await Promise.all([
        textIds.length > 0
          ? supabaseAdmin
              .from("likes")
              .select("song_id, songs(*)")
              .in("user_id", textIds)
              .order("created_at", { ascending: false })
              .limit(30)
          : Promise.resolve({ data: [] }),
        uuidIds.length > 0
          ? supabaseAdmin
              .from("favorites")
              .select("song_id, songs(*)")
              .in("user_id", uuidIds)
              .limit(30)
          : Promise.resolve({ data: [] }),
      ]);

      const seen = new Set<string>();
      for (const row of [...(likesRes.data || []), ...(favRes.data || [])]) {
        const s = row.songs as unknown as Record<string, unknown> | null;
        if (s?.id && !seen.has(String(s.id))) {
          seen.add(String(s.id));
          favouriteSongs.push(s);
        }
      }
    }

    const redactIfGuest = (rows: Array<Record<string, unknown>>) =>
      userId ? rows : rows.map((r) => redactSongMediaForGuest(r));

    return NextResponse.json({
      success: true,
      data: [
        {
          id: "smart-recently-added",
          title: "Recently Added",
          subtitle: "Auto-updated latest releases in TuneX",
          songs: redactIfGuest((recentlyAdded || []) as Array<Record<string, unknown>>),
        },
        {
          id: "smart-most-played",
          title: "Most Played",
          subtitle: "Top streamed tracks across the catalogue",
          songs: redactIfGuest((mostPlayed || []) as Array<Record<string, unknown>>),
        },
        {
          id: "smart-favourites",
          title: "Favourite Songs",
          subtitle: userId ? "Synced from your liked & favourited tracks" : "Sign in to sync your liked songs",
          songs: redactIfGuest(favouriteSongs),
        },
      ],
    });
  } catch (error) {
    console.error("[api/playlists/smart] GET error:", error);
    return NextResponse.json({ success: false, error: "Failed to build smart playlists" }, { status: 500 });
  }
}
