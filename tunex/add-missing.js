const fs = require('fs');

const indexPath = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/index.ts';
let content = fs.readFileSync(indexPath, 'utf8');

const missingFunctions = `

// ==============================
// MISSING FUNCTION ALIASES
// ==============================

import { getAllSongs as getAllSongs_impl } from '@/lib/songs/repository';

export async function getAllAdmins() {
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_accounts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    logSupabaseError({
      table: "admin_accounts",
      operation: "getAllAdmins",
      error,
    });
    return { success: false, error: "Failed to fetch admins" };
  }
}

export async function getAllAlbums() {
  try {
    const data = await getAlbums_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch albums:", error);
    return { success: false, error: "Failed to fetch albums" };
  }
}

export async function getAllGenres() {
  try {
    const data = await getGenres_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch genres:", error);
    return { success: false, error: "Failed to fetch genres" };
  }
}

export async function getAllVideoSongs() {
  try {
    const data = await getVideos_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch video songs:", error);
    return { success: false, error: "Failed to fetch video songs" };
  }
}

export async function getAllSongs() {
  try {
    const data = await getAllSongs_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch songs:", error);
    return { success: false, error: "Failed to fetch songs" };
  }
}

export async function deleteVideoSong(id: string) {
  try {
    await deleteVideo_impl(id);
    return { success: true };
  } catch (error) {
    console.error("Failed to delete video song:", error);
    return { success: false, error: "Failed to delete video song" };
  }
}

export async function getUserListeningHistory(userId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("activity_logs")
      .select("*")
      .eq("entity_id", userId)
      .eq("action", "play")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    logSupabaseError({
      table: "activity_logs",
      operation: "getUserListeningHistory",
      query: \`select * where entity_id = \${userId} and action = 'play' order by created_at desc limit 50\`,
      error,
    });
    return { success: false, error: "Failed to fetch listening history" };
  }
}
`;

fs.writeFileSync(indexPath, content + missingFunctions);
console.log('Added missing functions to index.ts');
