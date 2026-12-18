import { Suspense } from "react";
import type { Metadata } from "next";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  getArchitectMetadata,
  generateArchitectPlaylist,
} from "@/app/actions/playlist-architect";
import { PlaylistStudioClient } from "@/components/playlist-studio/PlaylistStudioClient";
import type { Song } from "@/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Playlist Studio — TuneX Smart Playlist Architect",
  description:
    "Architect and synthesize personalized playlists matching your exact mood, language, favorite artists, and duration using real audio catalogue metadata.",
};

function PlaylistStudioSkeleton() {
  return (
    <div className="relative min-h-full w-full px-4 sm:px-6 lg:px-8 pt-6 pb-32 animate-pulse">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Hero banner skeleton */}
        <div className="h-44 rounded-[30px] bg-violet-950/20 border border-violet-500/10" />

        {/* Studio grid skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 h-[620px] rounded-[28px] bg-violet-950/20 border border-violet-500/10" />
          <div className="lg:col-span-7 h-[620px] rounded-[28px] bg-violet-950/20 border border-violet-500/10" />
        </div>
      </div>
    </div>
  );
}

export default async function PlaylistStudioPage() {
  const [metadata, { data: rawSongs }, initialResult] = await Promise.all([
    getArchitectMetadata(),
    supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .not("audio_url", "is", null)
      .order("created_at", { ascending: false }),
    generateArchitectPlaylist({
      mood: "Romantic",
      language: "Hindi",
      genre: "all",
      artistIds: [],
      targetDurationMinutes: 30,
      includeLiked: true,
      excludeLiked: false,
      excludeRecentlyPlayed: false,
      allowDuplicates: false,
      tempoCurve: "all",
    }),
  ]);

  const playableSongs = ((rawSongs || []) as unknown) as Song[];

  return (
    <Suspense fallback={<PlaylistStudioSkeleton />}>
      <PlaylistStudioClient
        initialMetadata={metadata}
        initialPlayableSongs={playableSongs}
        initialResult={initialResult}
      />
    </Suspense>
  );
}
