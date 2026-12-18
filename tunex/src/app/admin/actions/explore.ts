"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type ExploreSection = {
  id: string;
  title: string;
  icon?: string;
  color: string;
  banner?: string;
  banner_storage_path?: string;
  description?: string;
  priority: number;
  status: "active" | "inactive";
  song_count: number;
  created_at: string;
  updated_at: string;
};

export type ExploreSectionSong = {
  id: string;
  section_id: string;
  song_id?: string;
  video_id?: string;
  position: number;
  added_at: string;
  songs?: Record<string, unknown>;
  video_songs?: Record<string, unknown>;
};

export async function getExploreSections() {
  try {
    const { data, error } = await supabaseAdmin
      .from("explore_sections")
      .select("*")
      .order("priority", { ascending: true });
    if (error) throw error;
    return (data || []) as ExploreSection[];
  } catch (error) {
    console.error("Failed to fetch explore sections:", error);
    throw error;
  }
}

export async function getExploreSectionById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("explore_sections")
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data as ExploreSection;
  } catch (error) {
    console.error("Failed to fetch explore section:", error);
    throw error;
  }
}

export async function createExploreSection(section: Partial<ExploreSection>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("explore_sections")
      .insert({
        title: section.title,
        icon: section.icon,
        color: section.color || "#0ea5e9",
        banner: section.banner,
        banner_storage_path: section.banner_storage_path,
        description: section.description,
        priority: section.priority || 0,
        status: section.status || "active",
        song_count: section.song_count || 0,
      })
      .select()
      .single();
    if (error) throw error;
    revalidatePath("/admin/explore");
    revalidatePath("/explore");
    revalidatePath("/");
    return data as ExploreSection;
  } catch (error) {
    console.error("Failed to create explore section:", error);
    throw error;
  }
}

export async function updateExploreSection(id: string, section: Partial<ExploreSection>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("explore_sections")
      .update({
        title: section.title,
        icon: section.icon,
        color: section.color,
        banner: section.banner,
        banner_storage_path: section.banner_storage_path,
        description: section.description,
        priority: section.priority,
        status: section.status,
        song_count: section.song_count,
      })
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    revalidatePath("/admin/explore");
    revalidatePath("/explore");
    revalidatePath("/");
    return data as ExploreSection;
  } catch (error) {
    console.error("Failed to update explore section:", error);
    throw error;
  }
}

export async function deleteExploreSection(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("explore_sections")
      .delete()
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/admin/explore");
    revalidatePath("/explore");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete explore section:", error);
    throw error;
  }
}

export async function reorderExploreSections(sections: { id: string; priority: number }[]) {
  try {
    for (const section of sections) {
      await supabaseAdmin
        .from("explore_sections")
        .update({ priority: section.priority })
        .eq("id", section.id);
    }
    revalidatePath("/admin/explore");
    revalidatePath("/explore");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to reorder explore sections:", error);
    throw error;
  }
}

export async function toggleExploreSectionStatus(id: string, status: "active" | "inactive") {
  try {
    const { data, error } = await supabaseAdmin
      .from("explore_sections")
      .update({ status })
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    revalidatePath("/admin/explore");
    revalidatePath("/explore");
    revalidatePath("/");
    return data as ExploreSection;
  } catch (error) {
    console.error("Failed to toggle explore section status:", error);
    throw error;
  }
}

export async function getActiveExploreSections() {
  try {
    const { data, error } = await supabaseAdmin
      .from("explore_sections")
      .select("*")
      .eq("status", "active")
      .order("priority", { ascending: true });
    if (error) throw error;
    return (data || []) as ExploreSection[];
  } catch (error) {
    console.error("Failed to fetch active explore sections:", error);
    return [];
  }
}

export async function addSongToExploreSection(sectionId: string, songId: string, videoId?: string) {
  try {
    const { data: existingSongs } = await supabaseAdmin
      .from("explore_section_songs")
      .select("position")
      .eq("section_id", sectionId)
      .order("position", { ascending: false })
      .limit(1);

    const newPosition = (existingSongs?.[0]?.position || 0) + 1;

    const { data, error } = await supabaseAdmin
      .from("explore_section_songs")
      .insert({
        section_id: sectionId,
        song_id: songId,
        video_id: videoId,
        position: newPosition,
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/explore");
    revalidatePath("/explore");
    revalidatePath("/");
    return data as ExploreSectionSong;
  } catch (error) {
    console.error("Failed to add song to explore section:", error);
    throw error;
  }
}

export async function removeSongFromExploreSection(sectionId: string, songId?: string, videoId?: string) {
  try {
    let query = supabaseAdmin
      .from("explore_section_songs")
      .delete()
      .eq("section_id", sectionId);
    if (songId) query = query.eq("song_id", songId);
    if (videoId) query = query.eq("video_id", videoId);
    const { error } = await query;
    if (error) throw error;
    revalidatePath("/admin/explore");
    revalidatePath("/explore");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to remove song from explore section:", error);
    throw error;
  }
}

export async function getExploreSectionSongs(sectionId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("explore_section_songs")
      .select(`
        *,
        songs (id, title, artist, cover_url, duration, play_count, has_video, video_url, thumbnail_url, is_verified, lyrics, lyrics_type, album, genre),
        video_songs (id, title, artist, thumbnail_url, duration, video_url, genre)
      `)
      .eq("section_id", sectionId)
      .order("position", { ascending: true });
    if (error) throw error;
    return (data || []) as ExploreSectionSong[];
  } catch (error) {
    console.error("Failed to fetch explore section songs:", error);
    throw error;
  }
}

export async function addVideoToExploreSection(sectionId: string, videoId: string) {
  try {
    const { data: existingSongs } = await supabaseAdmin
      .from("explore_section_songs")
      .select("position")
      .eq("section_id", sectionId)
      .order("position", { ascending: false })
      .limit(1);

    const newPosition = (existingSongs?.[0]?.position || 0) + 1;

    const { data, error } = await supabaseAdmin
      .from("explore_section_songs")
      .insert({
        section_id: sectionId,
        video_id: videoId,
        position: newPosition,
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/explore");
    revalidatePath("/explore");
    revalidatePath("/");
    return data as ExploreSectionSong;
  } catch (error) {
    console.error("Failed to add video to explore section:", error);
    throw error;
  }
}

export async function reorderExploreSectionSongs(sectionId: string, items: Array<{ id: string; position: number }>) {
  try {
    const updates = items.map(item =>
      supabaseAdmin
        .from("explore_section_songs")
        .update({ position: item.position })
        .eq("id", item.id)
    );

    await Promise.all(updates);

    revalidatePath("/admin/explore");
    revalidatePath("/explore");
    return { success: true };
  } catch (error) {
    console.error("Failed to reorder explore section songs:", error);
    throw error;
  }
}
