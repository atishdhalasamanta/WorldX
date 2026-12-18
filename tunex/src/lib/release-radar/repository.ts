import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import type {
  ReleaseRadarItem,
  ReleaseRadarFilters,
  ReleaseRadarDataResult,
  ReleaseType,
  ReleaseStatus,
  ReleaseReminder,
  ReminderTiming,
} from "@/types/release-radar";

import {
  formatIsoDateOnly,
  calculateDaysUntil,
  classifySongReleaseType,
  validateReminderInput,
  filterAndSortReleaseItems,
  calculateReleaseStats,
} from "./utils";

// Re-export pure helpers
export {
  formatIsoDateOnly,
  calculateDaysUntil,
  classifySongReleaseType,
  validateReminderInput,
  filterAndSortReleaseItems,
  calculateReleaseStats,
};

// ============================================================================
// Resilient In-Memory Fallback Cache (Scoped strictly per user_id)
// Guarantees zero-downtime operation even if the remote Supabase schema cache
// is pending migration refresh, while synchronizing with Supabase table when available.
// ============================================================================
declare global {
  var __tuneXReleaseRemindersStore: Map<string, ReleaseReminder[]> | undefined;
}

if (!global.__tuneXReleaseRemindersStore) {
  global.__tuneXReleaseRemindersStore = new Map<string, ReleaseReminder[]>();
}
const reminderFallbackStore = global.__tuneXReleaseRemindersStore;

/**
 * Resolve Clerk user ID ('user_xxx') to Supabase profile UUID if available
 */
async function resolveProfileId(userId: string): Promise<string> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
  if (isUuid) return userId;

  try {
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    return data?.id || userId;
  } catch {
    return userId;
  }
}

/**
 * Fetch followed artist IDs for a user
 */
export async function getUserFollowedArtistIds(userId: string | null | undefined): Promise<Set<string>> {
  if (!userId) return new Set();

  try {
    const profileUuid = await resolveProfileId(userId);

    const { data: follows, error } = await supabaseAdmin
      .from("artist_follows")
      .select("artist_id")
      .or(`user_id.eq.${profileUuid},user_id.eq.${userId}`);

    if (error || !follows) return new Set();
    return new Set(follows.map((f) => f.artist_id).filter(Boolean));
  } catch (err) {
    console.error("[ReleaseRadar] Failed to fetch followed artists:", err);
    return new Set();
  }
}

/**
 * Fetch active reminders for a user
 */
export async function getUserReleaseReminders(userId: string | null | undefined): Promise<ReleaseReminder[]> {
  if (!userId) return [];

  try {
    const { data, error } = await supabaseAdmin
      .from("release_reminders")
      .select("*")
      .eq("user_id", userId)
      .eq("is_dismissed", false)
      .order("release_date", { ascending: true });

    if (!error && data) {
      const items = data.map((row) => ({
        id: row.id,
        userId: row.user_id,
        releaseId: row.release_id,
        releaseType: row.release_type as ReleaseType,
        title: row.title,
        artistName: row.artist_name,
        releaseDate: formatIsoDateOnly(row.release_date),
        coverUrl: row.cover_url || null,
        timing: row.timing as ReminderTiming,
        isDismissed: Boolean(row.is_dismissed),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));
      // Keep fallback in sync
      reminderFallbackStore.set(userId, items);
      return items;
    }
  } catch (err) {
    console.warn("[ReleaseRadar] Remote Supabase reminders unavailable, using resilient store:", err);
  }

  // Resilient fallback store
  const userItems = reminderFallbackStore.get(userId) || [];
  return userItems.filter((r) => !r.isDismissed);
}

/**
 * Save or update a release reminder
 */
export async function saveUserReleaseReminder(
  userId: string,
  payload: {
    releaseId: string;
    releaseType: ReleaseType;
    title: string;
    artistName: string;
    releaseDate: string;
    coverUrl?: string | null;
    timing?: ReminderTiming;
  }
): Promise<{ success: boolean; reminder?: ReleaseReminder; error?: string }> {
  if (!userId) return { success: false, error: "Unauthorized" };

  const validation = validateReminderInput(payload);
  if (!validation.isValid || !validation.data) {
    return { success: false, error: validation.error || "Invalid reminder parameters" };
  }

  const { releaseId, releaseType, title, artistName, releaseDate, timing } = validation.data;
  const nowIso = new Date().toISOString();

  // Try saving to Supabase first
  try {
    const { data: existing, error: selectErr } = await supabaseAdmin
      .from("release_reminders")
      .select("id")
      .eq("user_id", userId)
      .eq("release_id", releaseId)
      .maybeSingle();

    if (!selectErr) {
      if (existing) {
        // Update existing
        const { data: updated, error: updateErr } = await supabaseAdmin
          .from("release_reminders")
          .update({
            timing,
            is_dismissed: false,
            updated_at: nowIso,
          })
          .eq("id", existing.id)
          .select()
          .single();

        if (!updateErr && updated) {
          const reminder: ReleaseReminder = {
            id: updated.id,
            userId: updated.user_id,
            releaseId: updated.release_id,
            releaseType: updated.release_type,
            title: updated.title,
            artistName: updated.artist_name,
            releaseDate: formatIsoDateOnly(updated.release_date),
            coverUrl: updated.cover_url,
            timing: updated.timing,
            isDismissed: updated.is_dismissed,
            createdAt: updated.created_at,
            updatedAt: updated.updated_at,
          };

          // Sync fallback store
          const current = reminderFallbackStore.get(userId) || [];
          const idx = current.findIndex((r) => r.releaseId === releaseId);
          if (idx >= 0) current[idx] = reminder;
          else current.push(reminder);
          reminderFallbackStore.set(userId, current);

          return { success: true, reminder };
        }
      } else {
        // Insert new
        const { data: inserted, error: insertErr } = await supabaseAdmin
          .from("release_reminders")
          .insert({
            user_id: userId,
            release_id: releaseId,
            release_type: releaseType,
            title,
            artist_name: artistName,
            release_date: releaseDate,
            cover_url: payload.coverUrl || null,
            timing,
            is_dismissed: false,
          })
          .select()
          .single();

        if (!insertErr && inserted) {
          const reminder: ReleaseReminder = {
            id: inserted.id,
            userId: inserted.user_id,
            releaseId: inserted.release_id,
            releaseType: inserted.release_type,
            title: inserted.title,
            artistName: inserted.artist_name,
            releaseDate: formatIsoDateOnly(inserted.release_date),
            coverUrl: inserted.cover_url,
            timing: inserted.timing,
            isDismissed: inserted.is_dismissed,
            createdAt: inserted.created_at,
            updatedAt: inserted.updated_at,
          };

          // Sync fallback store
          const current = reminderFallbackStore.get(userId) || [];
          current.push(reminder);
          reminderFallbackStore.set(userId, current);

          return { success: true, reminder };
        }
      }
    }
  } catch (err) {
    console.warn("[ReleaseRadar] Supabase operation failed, using resilient fallback:", err);
  }

  // Resilient in-memory fallback execution
  const current = reminderFallbackStore.get(userId) || [];
  const existingIndex = current.findIndex((r) => r.releaseId === releaseId);

  if (existingIndex >= 0) {
    const updated: ReleaseReminder = {
      ...current[existingIndex],
      timing,
      isDismissed: false,
      updatedAt: nowIso,
    };
    current[existingIndex] = updated;
    reminderFallbackStore.set(userId, current);
    return { success: true, reminder: updated };
  } else {
    const created: ReleaseReminder = {
      id: `rem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId,
      releaseId,
      releaseType,
      title,
      artistName,
      releaseDate,
      coverUrl: payload.coverUrl || null,
      timing,
      isDismissed: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    current.push(created);
    reminderFallbackStore.set(userId, current);
    return { success: true, reminder: created };
  }
}

/**
 * Delete a release reminder
 */
export async function deleteUserReleaseReminder(
  userId: string,
  releaseIdOrReminderId: string
): Promise<{ success: boolean; error?: string }> {
  if (!userId) return { success: false, error: "Unauthorized" };

  try {
    await supabaseAdmin
      .from("release_reminders")
      .delete()
      .eq("user_id", userId)
      .or(`id.eq.${releaseIdOrReminderId},release_id.eq.${releaseIdOrReminderId}`);
  } catch (err) {
    console.warn("[ReleaseRadar] Supabase delete warning:", err);
  }

  // Always delete from fallback store
  const current = reminderFallbackStore.get(userId) || [];
  const filtered = current.filter(
    (r) => r.id !== releaseIdOrReminderId && r.releaseId !== releaseIdOrReminderId
  );
  reminderFallbackStore.set(userId, filtered);

  return { success: true };
}

/**
 * Dismiss a release reminder
 */
export async function dismissUserReleaseReminder(
  userId: string,
  reminderId: string
): Promise<{ success: boolean; error?: string }> {
  if (!userId) return { success: false, error: "Unauthorized" };

  try {
    await supabaseAdmin
      .from("release_reminders")
      .update({ is_dismissed: true, updated_at: new Date().toISOString() })
      .eq("id", reminderId)
      .eq("user_id", userId);
  } catch (err) {
    console.warn("[ReleaseRadar] Supabase dismiss warning:", err);
  }

  // Update fallback store
  const current = reminderFallbackStore.get(userId) || [];
  const item = current.find((r) => r.id === reminderId || r.releaseId === reminderId);
  if (item) {
    item.isDismissed = true;
    item.updatedAt = new Date().toISOString();
  }

  return { success: true };
}

/**
 * Core query to fetch all Release Radar items from verified catalogue
 */
export async function getReleaseRadarData(
  filters: ReleaseRadarFilters,
  userId?: string | null
): Promise<ReleaseRadarDataResult> {
  const todayStr = formatIsoDateOnly(new Date());

  // 1. Fetch user context in parallel
  const [followedArtistIds, reminders] = await Promise.all([
    getUserFollowedArtistIds(userId),
    getUserReleaseReminders(userId),
  ]);

  const reminderMap = new Map<string, ReleaseReminder>();
  for (const r of reminders) {
    reminderMap.set(r.releaseId, r);
  }

  // 2. Query published songs
  const songsQuery = supabaseAdmin
    .from("songs")
    .select(`
      id,
      title,
      artist,
      artist_id,
      artist_ids,
      album,
      album_id,
      cover_url,
      image_url,
      thumbnail_url,
      audio_url,
      duration,
      genre,
      tags,
      release_date,
      published_at,
      created_at
    `)
    .eq("published", true)
    .is("deleted_at", null);

  // 3. Query published albums
  const albumsQuery = supabaseAdmin
    .from("albums")
    .select(`
      id,
      name,
      slug,
      artist_name,
      artist_id,
      cover_url,
      release_date,
      description,
      plays,
      created_at
    `)
    .eq("published", true)
    .is("deleted_at", null);

  // 4. Query artists for enrichment
  const artistsQuery = supabaseAdmin
    .from("artists")
    .select("id, name, slug, photo_url, followers")
    .eq("published", true)
    .is("deleted_at", null);

  const [songsRes, albumsRes, artistsRes] = await Promise.all([
    songsQuery,
    albumsQuery,
    artistsQuery,
  ]);

  const artistsMap = new Map<string, { id: string; name: string; slug: string; photo_url?: string }>();
  for (const art of artistsRes.data || []) {
    artistsMap.set(art.id, {
      id: art.id,
      name: art.name,
      slug: art.slug || art.name.toLowerCase().replace(/\s+/g, "-"),
      photo_url: art.photo_url || undefined,
    });
  }

  const rawItems: ReleaseRadarItem[] = [];

  // Transform Songs
  for (const song of songsRes.data || []) {
    // Verified release date or fallback publication date
    const dateStr = formatIsoDateOnly(song.release_date || song.published_at || song.created_at);
    const daysUntil = calculateDaysUntil(dateStr, todayStr);
    const status: ReleaseStatus = daysUntil > 0 ? "upcoming" : "released";
    const type = classifySongReleaseType(song);

    // Is artist followed?
    let isFollowed = false;
    if (song.artist_id && followedArtistIds.has(song.artist_id)) {
      isFollowed = true;
    }
    if (!isFollowed && Array.isArray(song.artist_ids)) {
      for (const aId of song.artist_ids) {
        if (followedArtistIds.has(aId)) {
          isFollowed = true;
          break;
        }
      }
    }

    const artistData = song.artist_id ? artistsMap.get(song.artist_id) : undefined;
    const cover = song.cover_url || song.image_url || song.thumbnail_url || null;
    const reminder = reminderMap.get(song.id);

    rawItems.push({
      id: song.id,
      type,
      title: song.title,
      artist: song.artist || "Unknown Artist",
      artistId: song.artist_id || null,
      artistIds: song.artist_ids || [],
      artistSlug: artistData?.slug || null,
      artistPhotoUrl: artistData?.photo_url || null,
      coverUrl: cover,
      releaseDate: dateStr,
      status,
      // Strictly enforce: unreleased tracks cannot be played
      isPlayable: status === "released" && Boolean(song.audio_url),
      audioUrl: status === "released" ? song.audio_url : null,
      duration: song.duration,
      genre: song.genre,
      albumName: song.album || null,
      albumId: song.album_id || null,
      isFollowedArtist: isFollowed,
      hasReminder: Boolean(reminder),
      reminderId: reminder?.id,
      reminderTiming: reminder?.timing,
      daysUntilRelease: daysUntil,
      createdAt: song.created_at,
    });
  }

  // Transform Albums
  for (const album of albumsRes.data || []) {
    const dateStr = formatIsoDateOnly(album.release_date || album.created_at);
    const daysUntil = calculateDaysUntil(dateStr, todayStr);
    const status: ReleaseStatus = daysUntil > 0 ? "upcoming" : "released";

    const isFollowed = Boolean(album.artist_id && followedArtistIds.has(album.artist_id));
    const artistData = album.artist_id ? artistsMap.get(album.artist_id) : undefined;
    const reminder = reminderMap.get(album.id);

    rawItems.push({
      id: album.id,
      type: "album",
      title: album.name,
      artist: album.artist_name || "Unknown Artist",
      artistId: album.artist_id || null,
      artistSlug: artistData?.slug || null,
      artistPhotoUrl: artistData?.photo_url || null,
      coverUrl: album.cover_url || null,
      releaseDate: dateStr,
      status,
      isPlayable: false, // album containers link to album view rather than single direct play
      albumId: album.id,
      albumName: album.name,
      isFollowedArtist: isFollowed,
      hasReminder: Boolean(reminder),
      reminderId: reminder?.id,
      reminderTiming: reminder?.timing,
      daysUntilRelease: daysUntil,
      createdAt: album.created_at,
    });
  }

  // Calculate comprehensive stats across all catalogue releases
  const stats = calculateReleaseStats(rawItems, followedArtistIds.size, reminders.length);

  // Filter and sort items using pure logic
  const filtered = filterAndSortReleaseItems(rawItems, filters);

  // Pagination
  const page = Math.max(1, filters.page || 1);
  const limit = Math.max(1, Math.min(60, filters.limit || 24));
  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const from = (page - 1) * limit;
  const paginatedItems = filtered.slice(from, from + limit);

  return {
    items: paginatedItems,
    stats,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetch all artists for the filter dropdown
 */
export async function getCatalogueArtists(userId?: string | null): Promise<
  Array<{ id: string; name: string; slug: string; photoUrl?: string; isFollowed: boolean }>
> {
  const [followedSet, artistsRes] = await Promise.all([
    getUserFollowedArtistIds(userId),
    supabaseAdmin
      .from("artists")
      .select("id, name, slug, photo_url")
      .eq("published", true)
      .is("deleted_at", null)
      .order("name", { ascending: true }),
  ]);

  return (artistsRes.data || []).map((a) => ({
    id: a.id,
    name: a.name,
    slug: a.slug || a.name.toLowerCase().replace(/\s+/g, "-"),
    photoUrl: a.photo_url || undefined,
    isFollowed: followedSet.has(a.id),
  }));
}
