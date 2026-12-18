"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type VideoSong = {
  id: string;
  title: string;
  artist: string;
  artist_id?: string;
  album?: string;
  genre: string;
  duration?: number;
  thumbnail_url?: string;
  thumbnail_storage_path?: string;
  thumbnail_public_id?: string;
  video_url?: string;
  video_storage_path?: string;
  video_public_id?: string;
  lyrics?: string;
  status: "active" | "inactive" | "draft";
  is_featured: boolean;
  is_trending: boolean;
  is_recommended: boolean;
  published: boolean;
  visibility: "public" | "private" | "unlisted";
  display_order: number;
  published_at?: string;
  deleted_at?: string;
  plays: number;
  likes: number;
  tags?: string[];
  mood?: string;
  language?: string;
  metadata?: Record<string, unknown>;
  created_by?: string;
  created_at: string;
  updated_at: string;
};

export type VideoFilters = {
  search?: string;
  genre?: string;
  language?: string;
  status?: string;
  featured?: boolean;
  artist?: string;
};

export async function getVideos(filters: VideoFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("video_songs")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,artist.ilike.%${filters.search}%`);
    }

    if (filters.genre) {
      query = query.eq("genre", filters.genre);
    }

    if (filters.language) {
      query = query.eq("language", filters.language);
    }

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.featured !== undefined) {
      query = query.eq("is_featured", filters.featured);
    }

    if (filters.artist) {
      query = query.ilike("artist", `%${filters.artist}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as VideoSong[];
  } catch (error) {
    console.error("Failed to fetch videos:", error);
    throw error;
  }
}

export async function getVideoById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("video_songs")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as VideoSong;
  } catch (error) {
    console.error("Failed to fetch video:", error);
    throw error;
  }
}

export async function createVideo(video: Partial<VideoSong>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("video_songs")
      .insert({
        title: video.title,
        artist: video.artist,
        artist_id: video.artist_id,
        album: video.album,
        genre: video.genre,
        duration: video.duration,
        thumbnail_url: video.thumbnail_url,
        thumbnail_storage_path: video.thumbnail_storage_path,
        thumbnail_public_id: video.thumbnail_public_id,
        video_url: video.video_url,
        video_storage_path: video.video_storage_path,
        video_public_id: video.video_public_id,
        lyrics: video.lyrics,
        status: video.status || "draft",
        is_featured: false,
        is_trending: false,
        is_recommended: false,
        published: true,
        visibility: "public",
        display_order: 0,
        plays: 0,
        likes: 0,
        tags: video.tags || [],
        mood: video.mood,
        language: video.language,
        metadata: video.metadata || {},
        created_by: video.created_by,
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/video-music");
    revalidatePath("/");

    return data as VideoSong;
  } catch (error) {
    console.error("Failed to create video:", error);
    throw error;
  }
}

export async function updateVideo(id: string, video: Partial<VideoSong>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("video_songs")
      .update({
        title: video.title,
        artist: video.artist,
        artist_id: video.artist_id,
        album: video.album,
        genre: video.genre,
        duration: video.duration,
        thumbnail_url: video.thumbnail_url,
        video_url: video.video_url,
        thumbnail_storage_path: video.thumbnail_storage_path,
        video_storage_path: video.video_storage_path,
        lyrics: video.lyrics,
        status: video.status,
        is_featured: video.is_featured,
        is_trending: video.is_trending,
        is_recommended: video.is_recommended,
        published: video.published,
        visibility: video.visibility,
        display_order: video.display_order,
        published_at: video.published_at,
        deleted_at: video.deleted_at,
        tags: video.tags,
        mood: video.mood,
        language: video.language,
        metadata: video.metadata,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/video-music");
    revalidatePath("/");

    return data as VideoSong;
  } catch (error) {
    console.error("Failed to update video:", error);
    throw error;
  }
}

export async function deleteVideo(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("video_songs")
      .delete()
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/video-music");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete video:", error);
    throw error;
  }
}

export async function softDeleteVideo(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("video_songs")
      .update({ deleted_at: new Date().toISOString(), published: false })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/video-music");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to soft delete video:", error);
    throw error;
  }
}

export async function restoreVideo(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("video_songs")
      .update({ deleted_at: null, published: true, status: "active" })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/video-music");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to restore video:", error);
    throw error;
  }
}

export async function bulkFeatureVideos(ids: string[], featured: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("video_songs")
      .update({ is_featured: featured })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/video-music");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk feature videos:", error);
    throw error;
  }
}

export async function bulkTrendingVideos(ids: string[], trending: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("video_songs")
      .update({ is_trending: trending })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/video-music");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk trending videos:", error);
    throw error;
  }
}

export async function bulkRecommendedVideos(ids: string[], recommended: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("video_songs")
      .update({ is_recommended: recommended })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/video-music");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk recommended videos:", error);
    throw error;
  }
}

export async function bulkPublishVideos(ids: string[], published: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("video_songs")
      .update({ 
        published, 
        published_at: published ? new Date().toISOString() : null,
        status: published ? "active" : "draft"
      })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/video-music");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk publish videos:", error);
    throw error;
  }
}

export async function setVideoVisibility(id: string, visibility: "public" | "private" | "unlisted") {
  return updateVideo(id, { visibility });
}

export async function setVideoDisplayOrder(id: string, order: number) {
  return updateVideo(id, { display_order: order });
}

export async function getVideoGenres() {
  try {
    const { data, error } = await supabaseAdmin
      .from("video_songs")
      .select("genre")
      .order("genre");

    if (error) throw error;

    const genres = [...new Set(data?.map((v: Record<string, unknown>) => v.genre).filter(Boolean))];
    return genres;
  } catch (error) {
    console.error("Failed to fetch video genres:", error);
    return [];
  }
}

export async function incrementVideoPlays(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("video_songs")
      .select("plays")
      .eq("id", id)
      .single();

    if (current) {
      await supabaseAdmin
        .from("video_songs")
        .update({ plays: (current.plays || 0) + 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to increment video plays:", error);
  }
}
