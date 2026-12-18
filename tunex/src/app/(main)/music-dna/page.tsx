import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  getMusicDnaProfile,
  getDnaRecommendations,
  generateDnaPlaylist,
  getOnboardingStarterData,
  type DnaPlaylistTrack,
} from "@/app/actions/music-dna";
import { MusicDnaClient } from "@/components/music-dna/MusicDnaClient";
import type { Song } from "@/lib/playerStore";

export const metadata: Metadata = {
  title: "TuneX Music DNA — Personal Music Taste Map",
  description:
    "Explore your interactive sound frequencies, acoustic archetypes, discovery horizon, and dynamic DNA playlists on TuneX — Powered by WorldX Team.",
};

export const dynamic = "force-dynamic";

export default async function MusicDnaPage() {
  const { userId } = await auth();

  // 1. Fetch Profile, Recommendations, and Starter Data in parallel
  const [profile, initialRecommendations, starterData, catalogueRes] =
    await Promise.all([
      getMusicDnaProfile(userId || undefined),
      getDnaRecommendations({
        userId: userId || undefined,
        mode: "balanced",
        limit: 12,
      }),
      getOnboardingStarterData(),
      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(40),
    ]);

  // 2. Normalize catalogue songs
  const catalogueSongs: Song[] = (catalogueRes.data || []).map((raw) => {
    const coverUrl =
      (raw.cover_url as string) ||
      (raw.image_url as string) ||
      (raw.thumbnail_url as string) ||
      "/placeholder-album.png";
    const audioUrl = (raw.audio_url as string) || "";

    return {
      id: String(raw.id),
      title: String(raw.title || "Untitled Track"),
      artist: String(raw.artist || "Unknown Artist"),
      image: coverUrl,
      audio: audioUrl,
      album: (raw.album as string) || undefined,
      genre: (raw.genre as string) || undefined,
      duration: typeof raw.duration === "number" ? raw.duration : 0,
      cover_url: coverUrl,
      audio_url: audioUrl,
      plays:
        typeof raw.plays === "number"
          ? raw.plays
          : typeof raw.play_count === "number"
          ? (raw.play_count as number)
          : 0,
      artist_id: (raw.artist_id as string) || undefined,
      movie_id: (raw.movie_id as string) || undefined,
    };
  });

  // 3. Extract unique genres & languages from catalogue
  const genreSet = new Set<string>();
  const languageSet = new Set<string>();

  catalogueSongs.forEach((song) => {
    if (song.genre) {
      song.genre
        .split(/[,/&]+/)
        .map((g) => g.trim())
        .filter(Boolean)
        .forEach((g) => genreSet.add(g));
    }
    const rawSong = (catalogueRes.data || []).find((s) => s.id === song.id);
    if (rawSong && typeof rawSong.language === "string" && rawSong.language.trim()) {
      languageSet.add(rawSong.language.trim());
    }
  });

  const availableGenres = Array.from(genreSet);
  const availableLanguages = Array.from(languageSet);

  // 4. Pre-generate initial DNA playlist tracks if user is authenticated
  let initialGeneratedTracks: DnaPlaylistTrack[] = [];
  if (profile.isAuthenticated && profile.hasSufficientData) {
    initialGeneratedTracks = await generateDnaPlaylist({
      durationMinutes: 30,
      discoveryBlend: "balanced",
    });
  }

  return (
    <MusicDnaClient
      profile={profile}
      initialRecommendations={initialRecommendations}
      catalogueSongs={catalogueSongs}
      availableGenres={availableGenres}
      availableLanguages={availableLanguages}
      starterSongs={starterData.starterSongs}
      starterArtists={starterData.starterArtists}
      initialGeneratedTracks={initialGeneratedTracks}
    />
  );
}
