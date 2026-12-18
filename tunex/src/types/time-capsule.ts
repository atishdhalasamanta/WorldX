/**
 * TuneX Time Capsule — Type Definitions
 * Musical memories journal types, moods, filters, and payloads.
 */

export type MoodType =
  | "Happy"
  | "Nostalgic"
  | "Peaceful"
  | "Energetic"
  | "Reflective"
  | "Romantic"
  | "Melancholic";

export interface TimeCapsuleMemory {
  id: string;
  user_id: string;
  song_id: string | null;
  memory_title: string | null;
  notes: string | null;
  mood: MoodType;
  memory_date: string; // YYYY-MM-DD
  song_title: string;
  song_artist: string;
  song_image: string | null;
  song_audio_url: string | null;
  song_duration: number | null;
  created_at: string;
  updated_at: string;
}

export interface CreateMemoryInput {
  song_id?: string | null;
  memory_title?: string | null;
  notes?: string | null;
  mood: MoodType;
  memory_date?: string; // YYYY-MM-DD
  song_title: string;
  song_artist: string;
  song_image?: string | null;
  song_audio_url?: string | null;
  song_duration?: number | null;
}

export interface UpdateMemoryInput {
  memory_title?: string | null;
  notes?: string | null;
  mood?: MoodType;
  memory_date?: string;
}

export type DateRangeFilter = "all" | "7d" | "30d" | "this-year" | "custom";

export interface MemoryFilterOptions {
  query?: string;
  mood?: MoodType | "ALL";
  dateRange?: DateRangeFilter;
  customStartDate?: string;
  customEndDate?: string;
  sort?: "newest" | "oldest";
}

export interface TimeCapsuleStats {
  totalMemories: number;
  mostFrequentMood: MoodType | null;
  oldestMemoryDate: string | null;
  newestMemoryDate: string | null;
  uniqueArtistsCount: number;
}
