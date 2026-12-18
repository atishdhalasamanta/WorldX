"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";
import {
  resolveEntityImageCreate,
  resolveEntityImageUpdate,
  safeDeleteCloudinaryAsset,
} from "@/lib/cloudinary/image-service.server";

export type Album = {
  id: string;
  name: string;
  artist_id?: string;
  artist_name: string;
  cover_url?: string;
  cover_public_id?: string;
  cover_storage_path?: string;
  release_date?: string;
  description?: string;
  is_featured: boolean;
  is_trending: boolean;
  is_recommended: boolean;
  published: boolean;
  visibility: "public" | "private" | "unlisted";
  display_order: number;
  published_at?: string;
  deleted_at?: string;
  plays: number;
  song_count?: number;
  tags?: string[];
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type AlbumFilters = {
  search?: string;
  artist_id?: string;
  artist_name?: string;
  published?: boolean;
  featured?: boolean;
};

export async function getAlbums(filters: AlbumFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("albums")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters.search) {
      query = query.or(`name.ilike.%${filters.search}%,artist_name.ilike.%${filters.search}%`);
    }

    if (filters.artist_id) {
      query = query.eq("artist_id", filters.artist_id);
    }

    if (filters.artist_name) {
      query = query.ilike("artist_name", `%${filters.artist_name}%`);
    }

    if (filters.published !== undefined) {
      query = query.eq("published", filters.published);
    }

    if (filters.featured !== undefined) {
      query = query.eq("is_featured", filters.featured);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as Album[];
  } catch (error) {
    console.error("Failed to fetch albums:", error);
    throw error;
  }
}

export async function getAlbumById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("albums")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as Album;
  } catch (error) {
    console.error("Failed to fetch album:", error);
    throw error;
  }
}

export async function createAlbum(input: Partial<Album> | FormData): Promise<Album & { success?: boolean; error?: string }> {
  try {
    let name = "";
    let artistId: string | undefined;
    let artistName = "";
    let releaseDate: string | undefined;
    let description: string | undefined;
    let coverFile: File | null = null;
    let coverUrlInput: string | null = null;
    let coverPublicIdInput: string | null = null;
    let tags: string[] = [];
    let metadata: Record<string, unknown> = {};

    if (input instanceof FormData) {
      name = (input.get("name") as string)?.trim() || "";
      artistId = (input.get("artistId") as string)?.trim() || (input.get("artist_id") as string)?.trim() || undefined;
      artistName = (input.get("artistName") as string)?.trim() || (input.get("artist_name") as string)?.trim() || "";
      releaseDate = (input.get("releaseDate") as string)?.trim() || (input.get("release_date") as string)?.trim() || undefined;
      description = (input.get("description") as string)?.trim() || undefined;
      coverFile = input.get("coverFile") as File | null;
      coverUrlInput = (input.get("coverUrl") as string)?.trim() || (input.get("cover_url") as string)?.trim() || null;
    } else {
      name = input.name?.trim() || "";
      artistId = input.artist_id?.trim() || undefined;
      artistName = input.artist_name?.trim() || "";
      releaseDate = input.release_date?.trim() || undefined;
      description = input.description?.trim() || undefined;
      coverUrlInput = input.cover_url?.trim() || null;
      coverPublicIdInput = input.cover_public_id?.trim() || null;
      tags = input.tags || [];
      metadata = input.metadata || {};
    }

    if (!name) throw new Error("Album name is required");
    if (!artistName && !artistId) throw new Error("Artist is required");

    let finalCoverUrl: string | null = null;
    let finalCoverPublicId: string | null = coverPublicIdInput;

    const imageRes = await resolveEntityImageCreate({
      file: coverFile,
      rawUrl: coverUrlInput,
      folder: "tunex/albums",
    });
    if (imageRes.url) {
      finalCoverUrl = imageRes.url;
      finalCoverPublicId = imageRes.publicId;
    }

    const { data, error } = await supabaseAdmin
      .from("albums")
      .insert({
        name,
        artist_id: artistId || null,
        artist_name: artistName,
        cover_url: finalCoverUrl,
        cover_public_id: finalCoverPublicId,
        cover_storage_path: finalCoverPublicId,
        release_date: releaseDate || null,
        description: description || null,
        is_featured: false,
        is_trending: false,
        is_recommended: false,
        published: true,
        visibility: "public",
        display_order: 0,
        plays: 0,
        tags,
        metadata,
      })
      .select()
      .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "album_created",
        description: `Created album "${data.name}"`,
        metadata: { id: data.id, name: data.name },
      });
    }

    revalidatePath("/admin/albums");
    revalidatePath("/");

    return { ...(data as Album), success: true };
  } catch (error) {
    console.error("Failed to create album:", error);
    throw error;
  }
}

export async function updateAlbum(id: string, input: Partial<Album> | FormData): Promise<Album & { success?: boolean; error?: string }> {
  try {
    const existing = await getAlbumById(id);
    if (!existing) throw new Error("Album not found");

    const updateData: Record<string, unknown> = {};
    let oldPublicIdToCleanup: string | null = null;

    if (input instanceof FormData) {
      const name = (input.get("name") as string)?.trim();
      if (name) updateData.name = name;

      const artistId = (input.get("artistId") as string)?.trim() || (input.get("artist_id") as string)?.trim();
      if (artistId !== undefined) updateData.artist_id = artistId || null;

      const artistName = (input.get("artistName") as string)?.trim() || (input.get("artist_name") as string)?.trim();
      if (artistName) updateData.artist_name = artistName;

      const releaseDate = (input.get("releaseDate") as string)?.trim() || (input.get("release_date") as string)?.trim();
      if (releaseDate !== undefined) updateData.release_date = releaseDate || null;

      const description = (input.get("description") as string)?.trim();
      if (description !== undefined) updateData.description = description || null;

      const published = input.get("published");
      if (published !== null) updateData.published = published === "true";

      const visibility = input.get("visibility") as string | null;
      if (visibility) updateData.visibility = visibility;

      const isFeatured = input.get("isFeatured") ?? input.get("is_featured");
      if (isFeatured !== null) updateData.is_featured = isFeatured === "true";

      const isTrending = input.get("isTrending") ?? input.get("is_trending");
      if (isTrending !== null) updateData.is_trending = isTrending === "true";

      const isRecommended = input.get("isRecommended") ?? input.get("is_recommended");
      if (isRecommended !== null) updateData.is_recommended = isRecommended === "true";

      const displayOrder = input.get("displayOrder") ?? input.get("display_order");
      if (displayOrder !== null) updateData.display_order = Number(displayOrder) || 0;

      const coverFile = input.get("coverFile") as File | null;
      const coverUrl = input.get("coverUrl") as string | null;
      const removeCover = input.get("removeCover") === "true";

      const imageRes = await resolveEntityImageUpdate({
        existingUrl: existing.cover_url,
        existingPublicId: existing.cover_public_id,
        file: coverFile,
        rawUrl: coverUrl,
        remove: removeCover,
        folder: "tunex/albums",
      });

      updateData.cover_url = imageRes.url;
      updateData.cover_public_id = imageRes.publicId;
      updateData.cover_storage_path = imageRes.publicId;
      oldPublicIdToCleanup = imageRes.oldPublicIdToCleanup;
    } else {
      if (input.name !== undefined) updateData.name = input.name;
      if (input.artist_id !== undefined) updateData.artist_id = input.artist_id;
      if (input.artist_name !== undefined) updateData.artist_name = input.artist_name;
      if (input.release_date !== undefined) updateData.release_date = input.release_date;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.is_featured !== undefined) updateData.is_featured = input.is_featured;
      if (input.is_trending !== undefined) updateData.is_trending = input.is_trending;
      if (input.is_recommended !== undefined) updateData.is_recommended = input.is_recommended;
      if (input.published !== undefined) updateData.published = input.published;
      if (input.visibility !== undefined) updateData.visibility = input.visibility;
      if (input.display_order !== undefined) updateData.display_order = input.display_order;
      if (input.published_at !== undefined) updateData.published_at = input.published_at;
      if (input.deleted_at !== undefined) updateData.deleted_at = input.deleted_at;
      if (input.tags !== undefined) updateData.tags = input.tags;
      if (input.metadata !== undefined) updateData.metadata = input.metadata;

      if (input.cover_url !== undefined) {
        const removeCover = input.cover_url === null;
        const imageRes = await resolveEntityImageUpdate({
          existingUrl: existing.cover_url,
          existingPublicId: existing.cover_public_id,
          rawUrl: input.cover_url,
          remove: removeCover,
          folder: "tunex/albums",
        });

        updateData.cover_url = imageRes.url;
        updateData.cover_public_id = imageRes.publicId;
        updateData.cover_storage_path = imageRes.publicId;
        oldPublicIdToCleanup = imageRes.oldPublicIdToCleanup;
      }
    }

    const { data, error } = await supabaseAdmin
      .from("albums")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Safely delete old Cloudinary asset only AFTER database update succeeds
    if (oldPublicIdToCleanup) {
      await safeDeleteCloudinaryAsset(oldPublicIdToCleanup, { table: "albums", id });
    }

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "album_updated",
        description: `Updated album "${data.name}"`,
        metadata: { id, name: data.name },
      });
    }

    revalidatePath("/admin/albums");
    revalidatePath(`/admin/albums/${id}`);
    revalidatePath(`/admin/albums/${id}/edit`);
    revalidatePath("/");

    return { ...(data as Album), success: true };
  } catch (error) {
    console.error("Failed to update album:", error);
    throw error;
  }
}

export async function deleteAlbum(id: string) {
  try {
    const existing = await getAlbumById(id);

    const { error } = await supabaseAdmin
      .from("albums")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Delete asset only after record is successfully deleted
    if (existing.cover_public_id) {
      await safeDeleteCloudinaryAsset(existing.cover_public_id, { table: "albums", id });
    }

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "album_deleted",
        description: `Deleted album "${existing.name}"`,
        metadata: { id },
      });
    }

    revalidatePath("/admin/albums");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete album:", error);
    return { success: false, error: "Failed to delete album" };
  }
}

export async function softDeleteAlbum(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("albums")
      .update({ deleted_at: new Date().toISOString(), published: false })
      .eq("id", id);

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "album_updated",
        description: `Soft deleted album "${id}"`,
        metadata: { id },
      });
    }

    revalidatePath("/admin/albums");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to soft delete album:", error);
    throw error;
  }
}

export async function restoreAlbum(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("albums")
      .update({ deleted_at: null, published: true })
      .eq("id", id);

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "album_updated",
        description: `Restored album "${id}"`,
        metadata: { id },
      });
    }

    revalidatePath("/admin/albums");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to restore album:", error);
    throw error;
  }
}

export async function bulkFeatureAlbums(ids: string[], featured: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("albums")
      .update({ is_featured: featured })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/albums");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk feature albums:", error);
    throw error;
  }
}

export async function bulkTrendingAlbums(ids: string[], trending: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("albums")
      .update({ is_trending: trending })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/albums");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk trending albums:", error);
    throw error;
  }
}

export async function bulkRecommendedAlbums(ids: string[], recommended: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("albums")
      .update({ is_recommended: recommended })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/albums");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk recommended albums:", error);
    throw error;
  }
}

export async function bulkPublishAlbums(ids: string[], published: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("albums")
      .update({ 
        published, 
        published_at: published ? new Date().toISOString() : null
      })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/albums");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk publish albums:", error);
    throw error;
  }
}

export async function setAlbumVisibility(id: string, visibility: "public" | "private" | "unlisted") {
  return updateAlbum(id, { visibility });
}

export async function setAlbumDisplayOrder(id: string, order: number) {
  return updateAlbum(id, { display_order: order });
}

export async function getAlbumArtists() {
  try {
    const { data, error } = await supabaseAdmin
      .from("albums")
      .select("artist_name");

    if (error) throw error;

    const artists = [...new Set(data?.map((a: Record<string, unknown>) => a.artist_name).filter(Boolean))];
    return artists;
  } catch (error) {
    console.error("Failed to fetch album artists:", error);
    return [];
  }
}
