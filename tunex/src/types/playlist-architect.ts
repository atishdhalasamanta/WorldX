import type { Song } from "@/types";

export type PlaylistMood =
  | "Romantic"
  | "Chill"
  | "Happy"
  | "Focus"
  | "Workout"
  | "Party"
  | "Sad"
  | "Travel"
  | "Devotional";

export type PlaylistDurationOption = 15 | 30 | 45 | 60;

export interface MoodMetadata {
  id: PlaylistMood;
  name: string;
  tagline: string;
  neonColor: string; // Tailwind color class or hex
  gradient: string;
  keywords: string[];
}

export interface ArchitectArtistOption {
  id: string;
  name: string;
  slug?: string;
  photo_url?: string | null;
  genres?: string[];
  followers?: number;
}

export interface ArchitectConfig {
  mood: PlaylistMood | "all";
  language: string; // e.g. "Hindi", "English", "Punjabi", "Bengali", "Odia", or "all"
  genre: string; // e.g. "Action Pop", "Romantic Ballad", or "all"
  artistIds: string[]; // selected artist IDs
  targetDurationMinutes: PlaylistDurationOption;
  includeLiked: boolean; // prioritize / include liked songs
  excludeLiked: boolean; // discover mode: exclude songs already liked
  excludeRecentlyPlayed: boolean; // avoid recently played songs
  allowDuplicates: boolean; // whether same song can be repeated to fill duration
  tempoCurve?: "all" | "high_energy" | "chill" | "dynamic";
  seed?: number;
}

export interface ArchitectSongMatch {
  song: Song;
  matchScore: number;
  matchExplanation: string;
  matchTags: string[];
  isLiked?: boolean;
  isRecentlyPlayed?: boolean;
  position: number;
}

export interface ArchitectGenerationResult {
  tracks: ArchitectSongMatch[];
  totalDurationSeconds: number;
  targetDurationSeconds: number;
  durationDifferenceSeconds: number;
  percentageMet: number;
  matchingSongsInCatalogue: number;
  totalCataloguePlayableSongs: number;
  catalogueNotice?: string | null;
  suggestedTitle: string;
  suggestedDescription: string;
  generatedAt: string;
}

export interface ArchitectMetadataResponse {
  moods: MoodMetadata[];
  languages: string[];
  genres: Array<{ id: string; name: string }>;
  artists: ArchitectArtistOption[];
  userStats?: {
    likedCount: number;
    recentlyPlayedCount: number;
  };
}

export interface SaveArchitectPlaylistPayload {
  title: string;
  description?: string;
  coverUrl?: string;
  visibility: "public" | "private";
  songIds: string[];
}
