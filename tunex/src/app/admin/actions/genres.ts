"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type Genre = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  color: string;
  gradient_from: string;
  gradient_to: string;
  cover_url?: string;
  cover_storage_path?: string;
  song_count: number;
  is_featured: boolean;
  priority: number;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
};

export type GenreFilters = {
  search?: string;
  status?: Genre["status"];
  featured?: boolean;
};

export async function getGenres(filters: GenreFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("genres")
      .select("*")
      .order("priority", { ascending: true });

    if (filters.search) {
      query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.featured !== undefined) {
      query = query.eq("is_featured", filters.featured);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as Genre[];
  } catch (error) {
    console.error("Failed to fetch genres:", error);
    throw error;
  }
}

export async function getGenreById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("genres")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as Genre;
  } catch (error) {
    console.error("Failed to fetch genre:", error);
    throw error;
  }
}

export async function getGenreBySlug(slug: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("genres")
      .select("*")
      .eq("slug", slug)
      .single();

    if (error) throw error;

    return data as Genre;
  } catch (error) {
    console.error("Failed to fetch genre by slug:", error);
    throw error;
  }
}

export async function createGenre(genre: Partial<Genre>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("genres")
      .insert({
        name: genre.name,
        slug: genre.slug || genre.name?.toLowerCase().replace(/\s+/g, "-"),
        description: genre.description,
        icon: genre.icon,
        color: genre.color || "#0ea5e9",
        gradient_from: genre.gradient_from || "#0ea5e9",
        gradient_to: genre.gradient_to || "#7c3aed",
        cover_url: genre.cover_url,
        cover_storage_path: genre.cover_storage_path,
        song_count: 0,
        is_featured: genre.is_featured || false,
        priority: genre.priority || 0,
        status: genre.status || "active",
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/genres");
    revalidatePath("/");

    return data as Genre;
  } catch (error) {
    console.error("Failed to create genre:", error);
    throw error;
  }
}

export async function updateGenre(id: string, genre: Partial<Genre>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("genres")
      .update({
        name: genre.name,
        slug: genre.slug,
        description: genre.description,
        icon: genre.icon,
        color: genre.color,
        gradient_from: genre.gradient_from,
        gradient_to: genre.gradient_to,
        cover_url: genre.cover_url,
        cover_storage_path: genre.cover_storage_path,
        is_featured: genre.is_featured,
        priority: genre.priority,
        status: genre.status,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/genres");
    revalidatePath("/");

    return data as Genre;
  } catch (error) {
    console.error("Failed to update genre:", error);
    throw error;
  }
}

export async function deleteGenre(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("genres")
      .delete()
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/genres");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete genre:", error);
    throw error;
  }
}

export async function bulkFeatureGenres(ids: string[], featured: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("genres")
      .update({ is_featured: featured })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/genres");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk feature genres:", error);
    throw error;
  }
}

export async function bulkUpdateGenreStatus(ids: string[], status: Genre["status"]) {
  try {
    const { error } = await supabaseAdmin
      .from("genres")
      .update({ status })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/genres");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk update genre status:", error);
    throw error;
  }
}

export async function setGenrePriority(id: string, priority: number) {
  return updateGenre(id, { priority });
}

export async function incrementGenreSongCount(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("genres")
      .select("song_count")
      .eq("id", id)
      .single();

    if (current) {
      await supabaseAdmin
        .from("genres")
        .update({ song_count: (current.song_count || 0) + 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to increment genre song count:", error);
  }
}

export async function decrementGenreSongCount(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("genres")
      .select("song_count")
      .eq("id", id)
      .single();

    if (current && current.song_count > 0) {
      await supabaseAdmin
        .from("genres")
        .update({ song_count: current.song_count - 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to decrement genre song count:", error);
  }
}
