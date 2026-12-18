"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import {
  resolveEntityImageCreate,
  resolveEntityImageUpdate,
  safeDeleteCloudinaryAsset,
} from "@/lib/cloudinary/image-service.server";
import { createArtistSchema, updateArtistSchema } from "@/lib/artists/validation";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";
import { splitArtistCredits } from "@/lib/songs/repository";
import { resolveAndLinkSongArtists } from "@/lib/artists/auto-detect";


function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Remove consecutive hyphens
    .trim();
}

async function ensureUniqueSlug(slug: string): Promise<string> {
  let finalSlug = slug;
  let counter = 1;

  while (true) {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .select("id")
      .eq("slug", finalSlug)
      .single();

    if (error || !data) {
      // Slug is unique
      return finalSlug;
    }

    // Slug exists, try with counter
    finalSlug = `${slug}-${counter}`;
    counter++;
  }
}

export async function createManualArtist(name: string): Promise<{ id: string; name: string }> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Artist name is required");
  }

  // Check if the name appears to be a collaboration string (contains separators)
  const splitNames = splitArtistCredits(trimmed);
  if (splitNames.length > 1) {
    throw new Error(
      `Artist name appears to be a collaboration string: "${trimmed}". Please create individual artist profiles for: ${splitNames.join(", ")}`
    );
  }

  const admin = await getServerAdmin();
  const detection = await resolveAndLinkSongArtists({
    manual_artists: [trimmed],
    source: "manual",
    adminId: admin?.id || null,
    enrichInBackground: true,
  });

  if (detection.links.length === 0) {
    throw new Error("Failed to resolve or create artist");
  }

  return {
    id: detection.links[0].artist_id,
    name: detection.links[0].name,
  };
}

export type Artist = {
  id: string;
  name: string;
  slug?: string | null;
  display_name?: string | null;
  photo_url?: string | null;
  photo_public_id?: string | null;
  banner_url?: string | null;
  banner_public_id?: string | null;
  cover_image_url?: string | null;
  cover_image_public_id?: string | null;
  photo_storage_path?: string | null;
  banner_storage_path?: string | null;
  cover_image_storage_path?: string | null;
  bio?: string | null;
  country?: string | null;
  genres?: string[];
  instagram_url?: string | null;
  facebook_url?: string | null;
  twitter_url?: string | null;
  threads_url?: string | null;
  youtube_url?: string | null;
  website_url?: string | null;
  social_links?: Record<string, unknown> | null;
  verification_status: "unverified" | "pending" | "verified" | "rejected";
  verification_requested_at?: string | null;
  verified_at?: string | null;
  verified_by?: string | null;
  rejection_reason?: string | null;
  is_verified: boolean;
  is_active: boolean;
  is_featured: boolean;
  is_trending: boolean;
  is_recommended: boolean;
  published: boolean;
  visibility: "public" | "private" | "unlisted";
  discovery_priority: number;
  display_order: number;
  published_at?: string | null;
  deleted_at?: string | null;
  followers: number;
  plays: number;
  metadata?: Record<string, unknown> | null;
  custom_theme?: Record<string, unknown> | null;
  normalized_name?: string | null;
  aliases?: string[];
  external_ids?: Record<string, unknown> | null;
  auto_created?: boolean;
  auto_detected_source?: string | null;
  enrichment_status?: "not_started" | "enriched" | "partial" | "failed" | "skipped";
  last_enriched_at?: string | null;
  review_notes?: string | null;
  duplicate_warning?: {
    detected_at: string;
    candidates: Array<{
      artist_id: string;
      name: string;
      slug: string | null;
      similarity: number;
      reason: string;
    }>;
  } | null;
  created_at: string;
  updated_at: string;
};

export type ArtistFilters = {
  search?: string;
  verification_status?: Artist["verification_status"];
  genre?: string;
  country?: string;
  is_active?: boolean;
};

export async function getArtists(filters: ArtistFilters = {}) {
  try {
    const allRows: Artist[] = [];
    const pageSize = 1000;

    for (let page = 0; ; page++) {
      let query = supabaseAdmin
        .from("artists")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(page * pageSize, (page + 1) * pageSize - 1);

      if (filters.search) {
        query = query.or(
          `name.ilike.%${filters.search}%,display_name.ilike.%${filters.search}%,bio.ilike.%${filters.search}%`
        );
      }

      if (filters.verification_status) {
        query = query.eq("verification_status", filters.verification_status);
      }

      if (filters.genre) {
        query = query.contains("genres", [filters.genre]);
      }

      if (filters.country) {
        query = query.eq("country", filters.country);
      }

      if (filters.is_active !== undefined) {
        query = query.eq("is_active", filters.is_active);
      }

      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) break;
      allRows.push(...(data as Artist[]));
      if (data.length < pageSize) break;
    }

    return allRows;
  } catch (error) {
    console.error("Failed to fetch artists:", error);
    throw error;
  }
}

export async function getArtistById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as Artist;
  } catch (error) {
    console.error("Failed to fetch artist:", error);
    throw error;
  }
}

export async function createArtist(formData: FormData) {
  try {
    const name = (formData.get("name") as string)?.trim();
    const displayName = (formData.get("display_name") as string)?.trim() || null;
    const bio = (formData.get("bio") as string)?.trim() || null;
    const country = (formData.get("country") as string)?.trim() || null;
    const genresRaw = (formData.get("genres") as string)?.trim() || "[]";
    const socialLinksRaw = (formData.get("social_links") as string)?.trim() || "{}";
    const instagramUrl = (formData.get("instagram_url") as string)?.trim() || null;
    const facebookUrl = (formData.get("facebook_url") as string)?.trim() || null;
    const twitterUrl = (formData.get("twitter_url") as string)?.trim() || null;
    const threadsUrl = (formData.get("threads_url") as string)?.trim() || null;
    const youtubeUrl = (formData.get("youtube_url") as string)?.trim() || null;
    const websiteUrl = (formData.get("website_url") as string)?.trim() || null;
    const isVerified = formData.get("is_verified") === "true";
    const isActive = formData.get("is_active") !== "false";
    const isFeatured = formData.get("is_featured") === "true";
    const published = formData.get("published") !== "false";
    const visibility = (formData.get("visibility") as string | null) ?? "public";
    const discoveryPriorityRaw = (formData.get("discovery_priority") as string | null) ?? "0";
    const discoveryPriority = Number(discoveryPriorityRaw) || 0;
    const photoUrl = (formData.get("photo_url") as string)?.trim() || null;
    const bannerUrl = (formData.get("banner_url") as string)?.trim() || null;
    const coverImageUrl = (formData.get("cover_image_url") as string)?.trim() || null;
    const photoFile = formData.get("photo_file") as File | null;
    const bannerFile = formData.get("banner_file") as File | null;
    const coverImageFile = formData.get("cover_image_file") as File | null;
    const customThemeRaw = formData.get("customTheme") as string | null;

    let customTheme: Record<string, unknown> | null = null;
    if (customThemeRaw) {
      try {
        customTheme = JSON.parse(customThemeRaw);
      } catch {
        customTheme = null;
      }
    }

    let genres: string[] = [];
    try {
      genres = JSON.parse(genresRaw);
      if (!Array.isArray(genres)) throw new Error("Genres must be an array");
      genres = genres.filter((g: string) => g.trim()).slice(0, 10);
    } catch {
      genres = genresRaw
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean);
    }

    let socialLinks: Record<string, unknown> = {};
    try {
      socialLinks = JSON.parse(socialLinksRaw);
    } catch {
      socialLinks = {};
    }

    const validated = createArtistSchema.safeParse({
      name: name || "",
      display_name: displayName,
      bio,
      country,
      genres,
      instagram_url: instagramUrl,
      facebook_url: facebookUrl,
      twitter_url: twitterUrl,
      threads_url: threadsUrl,
      youtube_url: youtubeUrl,
      website_url: websiteUrl,
      social_links: socialLinks,
      is_verified: isVerified,
      is_active: isActive,
      is_featured: isFeatured,
      published,
      visibility,
      discovery_priority: discoveryPriority,
      photo_url: photoUrl,
      banner_url: bannerUrl,
    });

    if (!validated.success) {
      return { success: false, error: validated.error.issues[0]?.message || "Validation failed" };
    }

    if (!photoFile && !photoUrl) {
      return { success: false, error: "Please provide either a photo upload or photo URL" };
    }

    const normalizedDiscoveryPriority = (() => {
      const map: Record<string, number> = { normal: 0, high: 10, priority: 50 };
      const num = Number(discoveryPriority);
      if (Number.isFinite(num) && num >= 0) return num;
      return map[discoveryPriority] ?? 0;
    })();

    const photoRes = await resolveEntityImageCreate({
      file: photoFile,
      rawUrl: photoUrl,
      folder: "tunex/artists/profile",
    });
    const finalPhotoUrl = photoRes.url;
    const finalPhotoPublicId = photoRes.publicId;
    const finalPhotoStoragePath: string | null = null;

    const bannerRes = await resolveEntityImageCreate({
      file: bannerFile,
      rawUrl: bannerUrl,
      folder: "tunex/artists/banner",
    });
    const finalBannerUrl = bannerRes.url;
    const finalBannerPublicId = bannerRes.publicId;
    const finalBannerStoragePath: string | null = null;

    const coverRes = await resolveEntityImageCreate({
      file: coverImageFile,
      rawUrl: coverImageUrl,
      folder: "tunex/artists/cover",
    });
    const finalCoverImageUrl = coverRes.url;
    const finalCoverImagePublicId = coverRes.publicId;
    const finalCoverImageStoragePath: string | null = null;

    const baseSlug = (formData.get("slug") as string | null)?.trim() || generateSlug(name);
    const uniqueSlug = await ensureUniqueSlug(baseSlug);

    const { data, error } = await supabaseAdmin
      .from("artists")
      .insert({
        name: validated.data.name,
        display_name: validated.data.display_name,
        slug: uniqueSlug,
        bio: validated.data.bio,
        country: validated.data.country,
        genres,
        instagram_url: validated.data.instagram_url,
        facebook_url: validated.data.facebook_url,
        twitter_url: validated.data.twitter_url,
        threads_url: validated.data.threads_url,
        youtube_url: validated.data.youtube_url,
        website_url: validated.data.website_url,
        social_links: socialLinks,
        is_verified: validated.data.is_verified,
        is_active: validated.data.is_active,
        is_featured: validated.data.is_featured,
        is_trending: validated.data.is_trending ?? false,
        is_recommended: validated.data.is_recommended ?? false,
        verification_status: validated.data.is_verified ? "verified" : "unverified",
        verified_at: validated.data.is_verified ? new Date().toISOString() : null,
        photo_url: finalPhotoUrl,
        photo_public_id: finalPhotoPublicId,
        photo_storage_path: finalPhotoStoragePath,
        banner_url: finalBannerUrl,
        banner_public_id: finalBannerPublicId,
        banner_storage_path: finalBannerStoragePath,
        cover_image_url: finalCoverImageUrl,
        cover_image_public_id: finalCoverImagePublicId,
        cover_image_storage_path: finalCoverImageStoragePath,
        followers: 0,
        plays: 0,
        display_order: validated.data.display_order ?? 0,
        published,
        visibility,
        discovery_priority: normalizedDiscoveryPriority,
        metadata: {},
        custom_theme: customTheme,
      })
      .select()
      .single();

    if (error) {
      console.error("[ARTIST CREATE] Database error:", error);
      return { success: false, error: `Failed to create artist: ${error.message}` };
    }

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "artist_created",
        description: `Artist created: ${validated.data.name}`,
        metadata: { artist_id: data.id, name: validated.data.name },
      });
    }

    revalidatePath("/admin/artists");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return { success: true, data: data as Artist };
  } catch (error) {
    console.error("Failed to create artist:", error);
    return { success: false, error: "Failed to create artist" };
  }
}

export async function updateArtist(id: string, formData: FormData) {
  try {
    console.log("[ARTIST UPDATE] Starting update for artist ID:", id);
    const existing = await getArtistById(id);
    console.log("[ARTIST UPDATE] Existing artist:", existing.name);

    const name = (formData.get("name") as string)?.trim();
    const displayName = (formData.get("display_name") as string)?.trim() || null;
    const bio = (formData.get("bio") as string)?.trim() || null;
    const country = (formData.get("country") as string)?.trim() || null;
    const genresRaw = (formData.get("genres") as string)?.trim() || "[]";
    const socialLinksRaw = (formData.get("social_links") as string)?.trim() || "{}";
    // New separate social URL fields
    const instagramUrl = (formData.get("instagram_url") as string)?.trim() || null;
    const facebookUrl = (formData.get("facebook_url") as string)?.trim() || null;
    const twitterUrl = (formData.get("twitter_url") as string)?.trim() || null;
    const threadsUrl = (formData.get("threads_url") as string)?.trim() || null;
    const youtubeUrl = (formData.get("youtube_url") as string)?.trim() || null;
    const websiteUrl = (formData.get("website_url") as string)?.trim() || null;
    const isVerified = formData.get("is_verified") === "true";
    const isActive = formData.get("is_active") !== "false";
    const isFeatured = formData.get("is_featured") === "true";
    const published = formData.get("published") !== "false";
    const visibility = (formData.get("visibility") as string | null) ?? existing.visibility;
    const photoUrl = (formData.get("photo_url") as string)?.trim() || null;
    const bannerUrl = (formData.get("banner_url") as string)?.trim() || null;
    const coverImageUrl = (formData.get("cover_image_url") as string)?.trim() || null;
    const photoFile = formData.get("photo_file") as File | null;
    const bannerFile = formData.get("banner_file") as File | null;
    const coverImageFile = formData.get("cover_image_file") as File | null;
    const removePhoto = formData.get("remove_photo") === "true";
    const removeBanner = formData.get("remove_banner") === "true";
    const removeCoverImage = formData.get("remove_cover_image") === "true";
    const customThemeRaw = formData.get("customTheme") as string | null;

    let customTheme: Record<string, unknown> | null = null;
    if (customThemeRaw) {
      try {
        customTheme = JSON.parse(customThemeRaw);
      } catch {
        customTheme = null;
      }
    }

    let genres: string[] = [];
    try {
      genres = JSON.parse(genresRaw);
      if (!Array.isArray(genres)) throw new Error("Genres must be an array");
      genres = genres.filter((g: string) => g.trim()).slice(0, 10);
    } catch {
      genres = genresRaw
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean);
    }

    let socialLinks: Record<string, unknown> = {};
    try {
      socialLinks = JSON.parse(socialLinksRaw);
    } catch {
      socialLinks = {};
    }

    const isTrending = formData.get("is_trending") === "true";
    const isRecommended = formData.get("is_recommended") === "true";
    const displayOrderRaw = formData.get("display_order");
    const displayOrder = displayOrderRaw ? Math.max(0, parseInt(displayOrderRaw as string, 10) || 0) : existing.display_order;
    const normalizedDiscoveryPriority = (() => {
      const raw = (formData.get("discovery_priority") as string | null) ?? String(existing.discovery_priority ?? 0);
      const map: Record<string, number> = { normal: 0, high: 10, priority: 50 };
      return map[raw] ?? Number(raw) ?? 0;
    })();

    const validated = updateArtistSchema.safeParse({
      id,
      name: name || existing.name,
      display_name: displayName ?? existing.display_name,
      bio: bio ?? existing.bio,
      country: country ?? existing.country,
      genres: genres.length > 0 ? genres : existing.genres,
      instagram_url: instagramUrl,
      facebook_url: facebookUrl,
      twitter_url: twitterUrl,
      threads_url: threadsUrl,
      youtube_url: youtubeUrl,
      website_url: websiteUrl,
      social_links: Object.keys(socialLinks).length > 0 ? socialLinks : existing.social_links,
      is_verified: isVerified,
      is_active: isActive,
      is_featured: isFeatured,
      is_trending: isTrending,
      is_recommended: isRecommended,
      published,
      visibility,
      discovery_priority: normalizedDiscoveryPriority,
      photo_url: photoUrl,
      banner_url: bannerUrl,
    });

    if (!validated.success) {
      console.error("[ARTIST UPDATE] Validation failed:", validated.error.issues);
      return { success: false, error: validated.error.issues[0]?.message || "Validation failed" };
    }

    console.log("[ARTIST UPDATE] Validation passed");

    if (!name) {
      console.error("[ARTIST UPDATE] Name is required");
      return { success: false, error: "Artist name is required" };
    }

    const oldAssetsToCleanup: string[] = [];

    const photoRes = await resolveEntityImageUpdate({
      existingUrl: existing.photo_url,
      existingPublicId: existing.photo_public_id,
      file: photoFile,
      rawUrl: photoUrl,
      remove: removePhoto,
      folder: "tunex/artists/profile",
    });
    if (photoRes.oldPublicIdToCleanup) oldAssetsToCleanup.push(photoRes.oldPublicIdToCleanup);

    const bannerRes = await resolveEntityImageUpdate({
      existingUrl: existing.banner_url,
      existingPublicId: existing.banner_public_id,
      file: bannerFile,
      rawUrl: bannerUrl,
      remove: removeBanner,
      folder: "tunex/artists/banner",
    });
    if (bannerRes.oldPublicIdToCleanup) oldAssetsToCleanup.push(bannerRes.oldPublicIdToCleanup);

    const coverRes = await resolveEntityImageUpdate({
      existingUrl: existing.cover_image_url,
      existingPublicId: existing.cover_image_public_id,
      file: coverImageFile,
      rawUrl: coverImageUrl,
      remove: removeCoverImage,
      folder: "tunex/artists/cover",
    });
    if (coverRes.oldPublicIdToCleanup) oldAssetsToCleanup.push(coverRes.oldPublicIdToCleanup);

    const finalPhotoUrl = photoRes.url;
    const finalPhotoPublicId = photoRes.publicId;
    const finalPhotoStoragePath: string | null = null;

    const finalBannerUrl = bannerRes.url;
    const finalBannerPublicId = bannerRes.publicId;
    const finalBannerStoragePath: string | null = null;

    const finalCoverImageUrl = coverRes.url;
    const finalCoverImagePublicId = coverRes.publicId;
    const finalCoverImageStoragePath: string | null = null;


    const slugRaw = formData.get("slug") as string | null;
    let finalSlug = existing.slug;
    if (slugRaw && slugRaw.trim()) {
      finalSlug = await ensureUniqueSlug(slugRaw.trim());
    } else if (name !== existing.name) {
      const baseSlug = generateSlug(name);
      finalSlug = await ensureUniqueSlug(baseSlug);
    }

    console.log("[ARTIST UPDATE] Updating database...");
    const { data, error } = await supabaseAdmin
      .from("artists")
      .update({
        name: validated.data.name,
        slug: finalSlug,
        display_name: validated.data.display_name,
        bio: validated.data.bio,
        country: validated.data.country,
        genres: validated.data.genres,
        instagram_url: validated.data.instagram_url,
        facebook_url: validated.data.facebook_url,
        twitter_url: validated.data.twitter_url,
        threads_url: validated.data.threads_url,
        youtube_url: validated.data.youtube_url,
        website_url: validated.data.website_url,
        social_links: socialLinks,
        is_verified: isVerified,
        is_active: isActive,
        is_featured: isFeatured,
        is_trending: isTrending,
        is_recommended: isRecommended,
        published,
        visibility,
        discovery_priority: normalizedDiscoveryPriority,
        display_order: displayOrder,
        photo_url: finalPhotoUrl,
        photo_public_id: finalPhotoPublicId,
        photo_storage_path: finalPhotoStoragePath,
        banner_url: finalBannerUrl,
        banner_public_id: finalBannerPublicId,
        banner_storage_path: finalBannerStoragePath,
        cover_image_url: finalCoverImageUrl,
        cover_image_public_id: finalCoverImagePublicId,
        cover_image_storage_path: finalCoverImageStoragePath,
        verification_status: isVerified
          ? "verified"
          : existing.verification_status === "pending"
            ? "pending"
            : "unverified",
        verified_at: isVerified && !existing.verified_at ? new Date().toISOString() : existing.verified_at,
        custom_theme: customTheme,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("[ARTIST UPDATE] Database update failed:", error);
      return { success: false, error: `Failed to update artist: ${error.message}` };
    }

    console.log("[ARTIST UPDATE] Database update successful:", data.name);

    // Only after database update succeeds, safely clean up old replaced/removed assets
    for (const oldId of oldAssetsToCleanup) {
      await safeDeleteCloudinaryAsset(oldId, { table: "artists", id });
    }

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "artist_updated",
        description: `Artist updated: ${name || existing.name}`,
        metadata: { artist_id: id, name: name || existing.name },
      });
    }

    revalidatePath("/admin/artists");
    revalidatePath(`/admin/artists/${id}`);
    revalidatePath(`/admin/artists/${id}/edit`);
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/songs");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return { success: true, data: data as Artist };
  } catch (error) {
    console.error("[ARTIST UPDATE] Failed to update artist:", error);
    return { success: false, error: "Failed to update artist" };
  }
}

export async function deleteArtist(id: string) {
  try {
    const existing = await getArtistById(id);

    const [songsResult, songArtistsResult] = await Promise.all([
      supabaseAdmin
        .from("songs")
        .select("id, title")
        .eq("artist_id", id)
        .limit(100),
      supabaseAdmin
        .from("song_artists")
        .select("song_id, songs!inner (title)")
        .eq("artist_id", id)
        .limit(100),
    ]);

    const blockingSongs: { id: string; title: string }[] = [
      ...(songsResult.data || []),
      ...(songArtistsResult.data || []).map((r: { song_id: string; songs: Array<{ title: string }> }) => ({
        id: r.song_id,
        title: r.songs[0]?.title || "",
      })),
    ];

    const uniqueBlocking = Array.from(new Map(blockingSongs.map(s => [s.id, s])).values());

    if (uniqueBlocking.length > 0) {
      return {
        success: false,
        error: `Cannot delete artist "${existing.name}" because ${uniqueBlocking.length} song(s) reference this artist: ${uniqueBlocking.map((s) => s.title).join(", ")}. Reassign or update those songs first.`,
      };
    }

    const { error } = await supabaseAdmin
      .from("artists")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Safely clean up assets only after database record is successfully deleted
    if (existing.photo_public_id) {
      await safeDeleteCloudinaryAsset(existing.photo_public_id, { table: "artists", id });
    }
    if (existing.banner_public_id) {
      await safeDeleteCloudinaryAsset(existing.banner_public_id, { table: "artists", id });
    }
    if (existing.cover_image_public_id) {
      await safeDeleteCloudinaryAsset(existing.cover_image_public_id, { table: "artists", id });
    }

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "artist_deleted",
        description: `Artist deleted: ${existing.name}`,
        metadata: { artist_id: id, name: existing.name },
      });
    }

    revalidatePath("/admin/artists");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete artist:", error);
    return { success: false, error: "Failed to delete artist" };
  }
}

export async function bulkDeleteArtists(ids: string[]) {
  try {
    const { error } = await supabaseAdmin
      .from("artists")
      .delete()
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/artists");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk delete artists:", error);
    return { success: false, error: "Failed to bulk delete artists" };
  }
}

export async function softDeleteArtist(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("artists")
      .update({ deleted_at: new Date().toISOString(), published: false, is_active: false })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return { success: true };
  } catch (error) {
    console.error("Failed to soft delete artist:", error);
    return { success: false, error: "Failed to soft delete artist" };
  }
}

export async function restoreArtist(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("artists")
      .update({ deleted_at: null, published: true, is_active: true })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return { success: true };
  } catch (error) {
    console.error("Failed to restore artist:", error);
    return { success: false, error: "Failed to restore artist" };
  }
}

export async function bulkFeatureArtists(ids: string[], featured: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("artists")
      .update({ is_featured: featured })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk feature artists:", error);
    throw error;
  }
}

export async function bulkTrendingArtists(ids: string[], trending: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("artists")
      .update({ is_trending: trending })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk trending artists:", error);
    throw error;
  }
}

export async function bulkRecommendedArtists(ids: string[], recommended: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("artists")
      .update({ is_recommended: recommended })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk recommended artists:", error);
    throw error;
  }
}

export async function bulkPublishArtists(ids: string[], published: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("artists")
      .update({
        published,
        published_at: published ? new Date().toISOString() : null,
      })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk publish artists:", error);
    throw error;
  }
}

export async function setArtistVisibility(id: string, visibility: "public" | "private" | "unlisted") {
  return updateArtistPartial(id, { visibility });
}

export async function setArtistDisplayOrder(id: string, order: number) {
  return updateArtistPartial(id, { display_order: order });
}

export async function verifyArtist(
  id: string,
  adminId: string,
  adminName: string,
  adminEmail: string
) {
  try {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .update({
        verification_status: "verified",
        is_verified: true,
        verified_at: new Date().toISOString(),
        verified_by: adminId,
        rejection_reason: null,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await supabaseAdmin.rpc("log_admin_action", {
      p_admin_id: adminId,
      p_admin_name: adminName,
      p_admin_email: adminEmail,
      p_action: "verify_artist",
      p_table_name: "artists",
      p_record_id: id,
      p_old_values: { verification_status: "pending" },
      p_new_values: { verification_status: "verified" },
      p_success: true,
    });

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return data as Artist;
  } catch (error) {
    console.error("Failed to verify artist:", error);
    throw error;
  }
}

export async function rejectArtist(
  id: string,
  adminId: string,
  adminName: string,
  adminEmail: string,
  reason: string
) {
  try {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .update({
        verification_status: "rejected",
        is_verified: false,
        rejection_reason: reason,
        verified_at: null,
        verified_by: null,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await supabaseAdmin.rpc("log_admin_action", {
      p_admin_id: adminId,
      p_admin_name: adminName,
      p_admin_email: adminEmail,
      p_action: "reject_artist",
      p_table_name: "artists",
      p_record_id: id,
      p_old_values: { verification_status: "pending" },
      p_new_values: { verification_status: "rejected", rejection_reason: reason },
      p_success: true,
    });

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return data as Artist;
  } catch (error) {
    console.error("Failed to reject artist:", error);
    throw error;
  }
}

export async function requestVerification(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .update({
        verification_status: "pending",
        verification_requested_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return data as Artist;
  } catch (error) {
    console.error("Failed to request verification:", error);
    throw error;
  }
}

export async function bulkVerifyArtists(
  ids: string[],
  adminId: string,
  adminName: string,
  adminEmail: string
) {
  try {
    const results = [];

    for (const id of ids) {
      try {
        const result = await verifyArtist(id, adminId, adminName, adminEmail);
        results.push({ id, success: true, data: result });
      } catch (err) {
        results.push({ id, success: false, error: err });
      }
    }

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return { success: true, results };
  } catch (error) {
    console.error("Failed to bulk verify artists:", error);
    throw error;
  }
}

export async function bulkRejectArtists(
  ids: string[],
  adminId: string,
  adminName: string,
  adminEmail: string,
  reason: string
) {
  try {
    const results = [];

    for (const id of ids) {
      try {
        const result = await rejectArtist(id, adminId, adminName, adminEmail, reason);
        results.push({ id, success: true, data: result });
      } catch (err) {
        results.push({ id, success: false, error: err });
      }
    }

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return { success: true, results };
  } catch (error) {
    console.error("Failed to bulk reject artists:", error);
    throw error;
  }
}

export async function getArtistSongsCount(artistId: string): Promise<number> {
  try {
    const { count, error } = await supabaseAdmin
      .from("song_artists")
      .select("*", { count: "exact", head: true })
      .eq("artist_id", artistId);

    if (error) throw error;
    return count || 0;
  } catch (error) {
    console.error("Failed to fetch artist songs count:", error);
    return 0;
  }
}

export async function getArtistsSongsCounts(artistIds: string[]): Promise<Record<string, number>> {
  if (!artistIds || artistIds.length === 0) return {};
  try {
    const { data, error } = await supabaseAdmin
      .from("song_artists")
      .select("artist_id")
      .in("artist_id", artistIds);

    if (error) throw error;
    const counts: Record<string, number> = {};
    for (const id of artistIds) {
      counts[id] = 0;
    }
    for (const row of data || []) {
      if (row.artist_id) {
        counts[row.artist_id] = (counts[row.artist_id] || 0) + 1;
      }
    }
    return counts;
  } catch (error) {
    console.error("Failed to fetch artists songs counts:", error);
    const fallback: Record<string, number> = {};
    for (const id of artistIds) {
      fallback[id] = 0;
    }
    return fallback;
  }
}

export async function getArtistAlbumsCount(artistId: string): Promise<number> {
  try {
    const { count, error } = await supabaseAdmin
      .from("albums")
      .select("*", { count: "exact", head: true })
      .eq("artist_id", artistId)
      .eq("published", true)
      .eq("is_active", true)
      .is("deleted_at", null);

    if (error) throw error;
    return count || 0;
  } catch (error) {
    console.error("Failed to fetch artist albums count:", error);
    return 0;
  }
}

export async function getArtistFollowersCount(artistId: string): Promise<number> {
  try {
    const { count, error } = await supabaseAdmin
      .from("artist_follows")
      .select("*", { count: "exact", head: true })
      .eq("artist_id", artistId);

    if (error) throw error;
    return count || 0;
  } catch (error) {
    console.error("Failed to fetch artist followers count:", error);
    return 0;
  }
}

export async function getArtistStats() {
  try {
    const [unverified, pending, verified, rejected] = await Promise.all([
      supabaseAdmin.from("artists").select("*", { count: "exact", head: true }).is("deleted_at", null).eq("verification_status", "unverified"),
      supabaseAdmin.from("artists").select("*", { count: "exact", head: true }).is("deleted_at", null).eq("verification_status", "pending"),
      supabaseAdmin.from("artists").select("*", { count: "exact", head: true }).is("deleted_at", null).eq("verification_status", "verified"),
      supabaseAdmin.from("artists").select("*", { count: "exact", head: true }).is("deleted_at", null).eq("verification_status", "rejected"),
    ]);

    return {
      unverified: unverified.count || 0,
      pending: pending.count || 0,
      verified: verified.count || 0,
      rejected: rejected.count || 0,
      total: (unverified.count || 0) + (pending.count || 0) + (verified.count || 0) + (rejected.count || 0),
    };
  } catch (error) {
    console.error("Failed to fetch artist stats:", error);
    return {
      unverified: 0,
      pending: 0,
      verified: 0,
      rejected: 0,
      total: 0,
    };
  }
}

export async function getArtistGenres(): Promise<string[]> {
  try {
    const genreSet = new Set<string>();
    const pageSize = 1000;
    for (let page = 0; ; page++) {
      const { data, error } = await supabaseAdmin
        .from("artists")
        .select("genres")
        .is("deleted_at", null)
        .not("genres", "is", null)
        .order("id", { ascending: true })
        .range(page * pageSize, (page + 1) * pageSize - 1);

      if (error) throw error;
      if (!data || data.length === 0) break;
      for (const a of data as Array<{ genres: string[] | null }>) {
        for (const g of a.genres || []) {
          if (g && g.trim()) genreSet.add(g.trim());
        }
      }
      if (data.length < pageSize) break;
    }
    return Array.from(genreSet);
  } catch (error) {
    console.error("Failed to fetch artist genres:", error);
    return [];
  }
}

export async function getArtistCountries(): Promise<string[]> {
  try {
    const countrySet = new Set<string>();
    const pageSize = 1000;
    for (let page = 0; ; page++) {
      const { data, error } = await supabaseAdmin
        .from("artists")
        .select("country")
        .is("deleted_at", null)
        .not("country", "is", null)
        .order("id", { ascending: true })
        .range(page * pageSize, (page + 1) * pageSize - 1);

      if (error) throw error;
      if (!data || data.length === 0) break;
      for (const a of data as Array<{ country: string | null }>) {
        if (a.country && a.country.trim()) countrySet.add(a.country.trim());
      }
      if (data.length < pageSize) break;
    }
    return Array.from(countrySet);
  } catch (error) {
    console.error("Failed to fetch artist countries:", error);
    return [];
  }
}

export type ArtistPreviewSong = {
  id: string;
  title: string;
  artist: string;
};

export async function getArtistSongsList(artistId: string): Promise<ArtistPreviewSong[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("song_artists")
      .select(`
        position,
        songs!inner (
          id,
          title,
          artist,
          published,
          deleted_at
        )
      `)
      .eq("artist_id", artistId)
      .eq("songs.published", true)
      .is("songs.deleted_at", null)
      .order("position", { ascending: true });

    if (error) {
      console.error("Failed to fetch artist songs list:", error);
      return [];
    }

    const raw = data as unknown as Array<{ songs: { id: string; title: string; artist: string } }> | null;
    return (raw || []).map((row) => ({
      id: row.songs.id,
      title: row.songs.title,
      artist: row.songs.artist,
    }));
  } catch (error) {
    console.error("Failed to fetch artist songs list:", error);
    return [];
  }
}

async function updateArtistPartial(id: string, patch: Partial<Artist>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .update(patch)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/artists");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/artists");

    return data as Artist;
  } catch (error) {
    console.error("Failed to update artist:", error);
    throw error;
  }
}

/**
 * Check if a social link URL is already used by another artist
 */
export async function checkDuplicateSocialLink(url: string, currentArtistId?: string): Promise<{ isDuplicate: boolean; duplicateArtistName?: string; field?: string }> {
  try {
    if (!url || typeof url !== "string") return { isDuplicate: false };
    const trimmed = url.trim();
    if (!trimmed) return { isDuplicate: false };

    // Normalize for comparison
    let normalized = trimmed.toLowerCase();
    try {
      const fullUrl = trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
      const parsed = new URL(fullUrl);
      let host = parsed.hostname.toLowerCase();
      if (host.startsWith("www.")) host = host.slice(4);
      const pathname = parsed.pathname.replace(/\/+$/, "");
      normalized = `${host}${pathname}`;
    } catch {
      normalized = trimmed.toLowerCase().replace(/\/+$/, "");
    }

    const artists: Array<{
      id: string;
      name: string;
      instagram_url: string | null;
      youtube_url: string | null;
      facebook_url: string | null;
      twitter_url: string | null;
      threads_url: string | null;
      website_url: string | null;
    }> = [];
    const pageSize = 1000;
    for (let page = 0; ; page++) {
      const { data, error } = await supabaseAdmin
        .from("artists")
        .select("id, name, instagram_url, youtube_url, facebook_url, twitter_url, threads_url, website_url")
        .is("deleted_at", null)
        .order("id", { ascending: true })
        .range(page * pageSize, (page + 1) * pageSize - 1);
      if (error || !data || data.length === 0) break;
      artists.push(...data);
      if (data.length < pageSize) break;
    }

    if (artists.length === 0) return { isDuplicate: false };

    const fields = ["instagram_url", "youtube_url", "facebook_url", "twitter_url", "threads_url", "website_url"] as const;

    for (const a of artists) {
      if (currentArtistId && a.id === currentArtistId) continue;
      for (const f of fields) {
        const val = a[f];
        if (val && typeof val === "string") {
          let aNorm = val.trim().toLowerCase();
          try {
            const parsed = new URL(val.startsWith("http") ? val : `https://${val}`);
            let host = parsed.hostname.toLowerCase();
            if (host.startsWith("www.")) host = host.slice(4);
            const pathname = parsed.pathname.replace(/\/+$/, "");
            aNorm = `${host}${pathname}`;
          } catch {
            aNorm = val.trim().toLowerCase().replace(/\/+$/, "");
          }
          if (aNorm === normalized) {
            return {
              isDuplicate: true,
              duplicateArtistName: a.name,
              field: f,
            };
          }
        }
      }
    }

    return { isDuplicate: false };
  } catch (err) {
    console.error("Error checking duplicate social link:", err);
    return { isDuplicate: false };
  }
}

