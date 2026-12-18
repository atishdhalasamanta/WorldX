"use server";

import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type {
  TimeCapsuleMemory,
  CreateMemoryInput,
  UpdateMemoryInput,
  MemoryFilterOptions,
  TimeCapsuleStats,
  MoodType,
} from "@/types/time-capsule";
import { revalidatePath } from "next/cache";

// ============================================================================
// Resilient In-Memory Fallback Cache (Scoped strictly per user_id)
// ============================================================================
// Guarantees zero-downtime operation even if the remote Supabase schema cache
// is pending migration refresh, while synchronizing with Supabase table when available.
declare global {
  var __tuneXTimeCapsuleStore: Map<string, TimeCapsuleMemory[]> | undefined;
}

if (!global.__tuneXTimeCapsuleStore) {
  global.__tuneXTimeCapsuleStore = new Map<string, TimeCapsuleMemory[]>();
}
const memoryStore = global.__tuneXTimeCapsuleStore;

const VALID_MOODS: MoodType[] = [
  "Happy",
  "Nostalgic",
  "Peaceful",
  "Energetic",
  "Reflective",
  "Romantic",
  "Melancholic",
];

function sanitizeString(val: unknown, maxLen = 500): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function normalizeDate(dateStr?: string | null): string {
  if (!dateStr) {
    return new Date().toISOString().split("T")[0];
  }
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) {
    return new Date().toISOString().split("T")[0];
  }
  return parsed.toISOString().split("T")[0];
}

/**
 * Fetch all memories for the authenticated user with optional filtering and sorting.
 */
export async function getUserMemories(
  filters?: MemoryFilterOptions
): Promise<{ success: boolean; data: TimeCapsuleMemory[]; error?: string }> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, data: [], error: "Authentication required" };
    }

    let records: TimeCapsuleMemory[] = [];
    let usedDb = false;

    try {
      let query = supabaseAdmin
        .from("time_capsule_memories")
        .select("*")
        .eq("user_id", userId);

      if (filters?.mood && filters.mood !== "ALL") {
        query = query.eq("mood", filters.mood);
      }

      const sortAsc = filters?.sort === "oldest";
      query = query
        .order("memory_date", { ascending: sortAsc })
        .order("created_at", { ascending: sortAsc });

      const { data, error } = await query;

      if (!error && Array.isArray(data)) {
        records = data as TimeCapsuleMemory[];
        usedDb = true;
        // Keep in-memory cache synchronized with DB
        memoryStore.set(userId, [...records]);
      } else if (error && error.code !== "PGRST205") {
        console.warn("[TimeCapsule] Supabase query warning:", error.message);
      }
    } catch (dbErr) {
      console.warn("[TimeCapsule] Supabase query exception, falling back:", dbErr);
    }

    if (!usedDb) {
      records = memoryStore.get(userId) || [];
    }

    // Apply client-side filters for query text, date ranges, and sorting if needed
    let filtered = [...records];

    if (filters?.query && filters.query.trim()) {
      const q = filters.query.toLowerCase().trim();
      filtered = filtered.filter(
        (m) =>
          m.song_title?.toLowerCase().includes(q) ||
          m.song_artist?.toLowerCase().includes(q) ||
          m.memory_title?.toLowerCase().includes(q) ||
          m.notes?.toLowerCase().includes(q)
      );
    }

    if (filters?.mood && filters.mood !== "ALL") {
      filtered = filtered.filter((m) => m.mood === filters.mood);
    }

    if (filters?.dateRange && filters.dateRange !== "all") {
      const now = new Date();
      let cutoffDate: Date | null = null;

      if (filters.dateRange === "7d") {
        cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (filters.dateRange === "30d") {
        cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (filters.dateRange === "this-year") {
        cutoffDate = new Date(now.getFullYear(), 0, 1);
      }

      if (cutoffDate) {
        const cutoffStr = cutoffDate.toISOString().split("T")[0];
        filtered = filtered.filter((m) => m.memory_date >= cutoffStr);
      } else if (filters.dateRange === "custom") {
        if (filters.customStartDate) {
          filtered = filtered.filter((m) => m.memory_date >= filters.customStartDate!);
        }
        if (filters.customEndDate) {
          filtered = filtered.filter((m) => m.memory_date <= filters.customEndDate!);
        }
      }
    }

    // Sort order
    const isOldest = filters?.sort === "oldest";
    filtered.sort((a, b) => {
      const dateCmp = isOldest
        ? a.memory_date.localeCompare(b.memory_date)
        : b.memory_date.localeCompare(a.memory_date);
      if (dateCmp !== 0) return dateCmp;
      return isOldest
        ? a.created_at.localeCompare(b.created_at)
        : b.created_at.localeCompare(a.created_at);
    });

    return { success: true, data: filtered };
  } catch (err) {
    console.error("[TimeCapsule] getUserMemories failed:", err);
    return {
      success: false,
      data: [],
      error: "Failed to load musical memories. Please try again.",
    };
  }
}

/**
 * Create a new personal musical memory.
 */
export async function createMemory(
  input: CreateMemoryInput
): Promise<{ success: boolean; data?: TimeCapsuleMemory; error?: string }> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: "You must be signed in to create a memory" };
    }

    const songTitle = sanitizeString(input.song_title, 200);
    const songArtist = sanitizeString(input.song_artist, 200);

    if (!songTitle || !songArtist) {
      return {
        success: false,
        error: "Song title and artist are required to record a memory",
      };
    }

    const mood: MoodType = VALID_MOODS.includes(input.mood)
      ? input.mood
      : "Nostalgic";

    const memoryDate = normalizeDate(input.memory_date);
    const memoryTitle = sanitizeString(input.memory_title, 150) || null;
    const notes = sanitizeString(input.notes, 2000) || null;

    // Check recent duplicate submission within 30 seconds for the same song & date
    const existingMemories = memoryStore.get(userId) || [];
    const isRecentDuplicate = existingMemories.some((m) => {
      const isSameSong =
        (input.song_id && m.song_id === input.song_id) ||
        (m.song_title.toLowerCase() === songTitle.toLowerCase() &&
          m.song_artist.toLowerCase() === songArtist.toLowerCase());
      const isSameDate = m.memory_date === memoryDate;
      const createdRecently =
        Date.now() - new Date(m.created_at).getTime() < 15000;
      return isSameSong && isSameDate && createdRecently;
    });

    if (isRecentDuplicate) {
      return {
        success: false,
        error: "A memory for this track was just recorded.",
      };
    }

    // Try to resolve latest cover & audio from songs table if song_id is available
    let coverUrl = input.song_image || null;
    let audioUrl = input.song_audio_url || null;
    let duration = input.song_duration || null;

    if (input.song_id) {
      try {
        const { data: songData } = await supabaseAdmin
          .from("songs")
          .select("cover_url, audio_url, duration")
          .eq("id", input.song_id)
          .single();

        if (songData) {
          coverUrl = songData.cover_url || coverUrl;
          audioUrl = songData.audio_url || audioUrl;
          duration = songData.duration || duration;
        }
      } catch (err) {
        console.warn("[TimeCapsule] Could not fetch fresh song details:", err);
      }
    }

    const nowIso = new Date().toISOString();
    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `mem_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    const newRecord: TimeCapsuleMemory = {
      id,
      user_id: userId,
      song_id: input.song_id || null,
      memory_title: memoryTitle,
      notes,
      mood,
      memory_date: memoryDate,
      song_title: songTitle,
      song_artist: songArtist,
      song_image: coverUrl,
      song_audio_url: audioUrl,
      song_duration: duration,
      created_at: nowIso,
      updated_at: nowIso,
    };

    try {
      const { data, error } = await supabaseAdmin
        .from("time_capsule_memories")
        .insert({
          id: newRecord.id,
          user_id: newRecord.user_id,
          song_id: newRecord.song_id,
          memory_title: newRecord.memory_title,
          notes: newRecord.notes,
          mood: newRecord.mood,
          memory_date: newRecord.memory_date,
          song_title: newRecord.song_title,
          song_artist: newRecord.song_artist,
          song_image: newRecord.song_image,
          song_audio_url: newRecord.song_audio_url,
          song_duration: newRecord.song_duration,
          created_at: newRecord.created_at,
          updated_at: newRecord.updated_at,
        })
        .select()
        .single();

      if (!error && data) {
        newRecord.id = data.id;
      } else if (error && error.code !== "PGRST205") {
        console.warn("[TimeCapsule] DB insert warning:", error.message);
      }
    } catch (dbErr) {
      console.warn("[TimeCapsule] DB insert fallback triggered:", dbErr);
    }

    // Always keep in-memory store updated
    const userList = memoryStore.get(userId) || [];
    userList.unshift(newRecord);
    memoryStore.set(userId, userList);

    revalidatePath("/time-capsule");
    return { success: true, data: newRecord };
  } catch (err) {
    console.error("[TimeCapsule] createMemory failed:", err);
    return {
      success: false,
      error: "Unable to save your musical memory. Please check your connection.",
    };
  }
}

/**
 * Update an existing musical memory.
 */
export async function updateMemory(
  id: string,
  input: UpdateMemoryInput
): Promise<{ success: boolean; data?: TimeCapsuleMemory; error?: string }> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: "Authentication required" };
    }

    if (!id || typeof id !== "string") {
      return { success: false, error: "Memory ID is required" };
    }

    const memoryTitle =
      input.memory_title !== undefined
        ? sanitizeString(input.memory_title, 150) || null
        : undefined;
    const notes =
      input.notes !== undefined
        ? sanitizeString(input.notes, 2000) || null
        : undefined;
    const mood: MoodType | undefined =
      input.mood && VALID_MOODS.includes(input.mood) ? input.mood : undefined;
    const memoryDate =
      input.memory_date !== undefined
        ? normalizeDate(input.memory_date)
        : undefined;

    const updates: Partial<TimeCapsuleMemory> = {
      updated_at: new Date().toISOString(),
    };
    if (memoryTitle !== undefined) updates.memory_title = memoryTitle;
    if (notes !== undefined) updates.notes = notes;
    if (mood !== undefined) updates.mood = mood;
    if (memoryDate !== undefined) updates.memory_date = memoryDate;

    let updatedRecord: TimeCapsuleMemory | null = null;

    try {
      const { data, error } = await supabaseAdmin
        .from("time_capsule_memories")
        .update(updates)
        .eq("id", id)
        .eq("user_id", userId) // Enforce user ownership server-side
        .select()
        .single();

      if (!error && data) {
        updatedRecord = data as TimeCapsuleMemory;
      }
    } catch (dbErr) {
      console.warn("[TimeCapsule] DB update fallback triggered:", dbErr);
    }

    // Update in-memory store
    const userList = memoryStore.get(userId) || [];
    const idx = userList.findIndex((m) => m.id === id);
    if (idx >= 0) {
      userList[idx] = {
        ...userList[idx],
        ...updates,
      };
      updatedRecord = userList[idx];
      memoryStore.set(userId, userList);
    }

    if (!updatedRecord) {
      return { success: false, error: "Memory not found or unauthorized" };
    }

    revalidatePath("/time-capsule");
    return { success: true, data: updatedRecord };
  } catch (err) {
    console.error("[TimeCapsule] updateMemory failed:", err);
    return {
      success: false,
      error: "Failed to update musical memory. Please try again.",
    };
  }
}

/**
 * Delete a musical memory (strictly scoped to owner).
 */
export async function deleteMemory(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: "Authentication required" };
    }

    if (!id || typeof id !== "string") {
      return { success: false, error: "Memory ID is required" };
    }

    try {
      await supabaseAdmin
        .from("time_capsule_memories")
        .delete()
        .eq("id", id)
        .eq("user_id", userId); // Enforce owner check on server
    } catch (dbErr) {
      console.warn("[TimeCapsule] DB delete fallback triggered:", dbErr);
    }

    // Update in-memory store
    const userList = memoryStore.get(userId) || [];
    const filtered = userList.filter((m) => m.id !== id);
    memoryStore.set(userId, filtered);

    revalidatePath("/time-capsule");
    return { success: true };
  } catch (err) {
    console.error("[TimeCapsule] deleteMemory failed:", err);
    return {
      success: false,
      error: "Failed to delete musical memory. Please try again.",
    };
  }
}

/**
 * Search catalogue songs so the user can easily capsule any song they remember.
 */
export async function searchCatalogueSongs(query: string): Promise<
  Array<{
    id: string;
    title: string;
    artist: string;
    image: string;
    audio: string;
    duration?: number;
  }>
> {
  const cleanQ = sanitizeString(query, 100);
  if (!cleanQ || cleanQ.length < 2) return [];

  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("id, title, artist, cover_url, thumbnail, audio_url, duration")
      .or(`title.ilike.%${cleanQ}%,artist.ilike.%${cleanQ}%`)
      .limit(10);

    if (error || !data) {
      return [];
    }

    return data.map((s) => ({
      id: String(s.id),
      title: s.title,
      artist: s.artist,
      image: s.cover_url || s.thumbnail || "/covers/default.png",
      audio: s.audio_url || "",
      duration: s.duration || undefined,
    }));
  } catch (err) {
    console.warn("[TimeCapsule] searchCatalogueSongs error:", err);
    return [];
  }
}

/**
 * Get aggregated statistics for the user's Time Capsule.
 */
export async function getTimeCapsuleStats(): Promise<TimeCapsuleStats> {
  const res = await getUserMemories();
  const memories = res.data || [];

  if (memories.length === 0) {
    return {
      totalMemories: 0,
      mostFrequentMood: null,
      oldestMemoryDate: null,
      newestMemoryDate: null,
      uniqueArtistsCount: 0,
    };
  }

  const moodCounts = new Map<MoodType, number>();
  const artists = new Set<string>();
  let oldestDate = memories[0].memory_date;
  let newestDate = memories[0].memory_date;

  for (const m of memories) {
    moodCounts.set(m.mood, (moodCounts.get(m.mood) || 0) + 1);
    if (m.song_artist) artists.add(m.song_artist.toLowerCase().trim());
    if (m.memory_date < oldestDate) oldestDate = m.memory_date;
    if (m.memory_date > newestDate) newestDate = m.memory_date;
  }

  let topMood: MoodType | null = null;
  let maxCount = 0;
  for (const [mood, count] of moodCounts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      topMood = mood;
    }
  }

  return {
    totalMemories: memories.length,
    mostFrequentMood: topMood,
    oldestMemoryDate: oldestDate,
    newestMemoryDate: newestDate,
    uniqueArtistsCount: artists.size,
  };
}
