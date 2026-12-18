"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Song } from "@/types";

export interface FollowedArtist {
  id: string;
  name: string;
  slug?: string;
  photo_url?: string;
  followers: number;
  genres?: string[];
  followed_at: string;
}

/**
 * Resolve Clerk user ID ('user_xxx') to Supabase profile UUID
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
 * Check if the user is following the given artist
 */
export async function isFollowingArtist(artistId: string, userId: string): Promise<boolean> {
  if (!artistId || !userId) return false;
  try {
    const profileUuid = await resolveProfileId(userId);

    const { data, error } = await supabaseAdmin
      .from("artist_follows")
      .select("id")
      .eq("artist_id", artistId)
      .or(`user_id.eq.${profileUuid},user_id.eq.${userId}`)
      .limit(1);

    if (error) return false;
    return Boolean(data && data.length > 0);
  } catch {
    return false;
  }
}

/**
 * Toggle follow/unfollow for an artist
 */
export async function toggleArtistFollow(artistId: string, userId: string): Promise<{ success: boolean; isFollowing: boolean; followersCount: number }> {
  if (!artistId || !userId) {
    throw new Error("Missing artistId or userId");
  }

  const profileUuid = await resolveProfileId(userId);
  const targetUserId = profileUuid || userId;

  // 1. Check existing follow
  const { data: existing } = await supabaseAdmin
    .from("artist_follows")
    .select("id")
    .eq("artist_id", artistId)
    .or(`user_id.eq.${profileUuid},user_id.eq.${userId}`)
    .maybeSingle();

  // 2. Fetch current artist followers count
  const { data: artistData } = await supabaseAdmin
    .from("artists")
    .select("followers")
    .eq("id", artistId)
    .single();

  const currentCount = artistData?.followers || 0;

  if (existing) {
    // Unfollow
    await supabaseAdmin
      .from("artist_follows")
      .delete()
      .eq("id", existing.id);

    const newCount = Math.max(0, currentCount - 1);
    await supabaseAdmin
      .from("artists")
      .update({ followers: newCount })
      .eq("id", artistId);

    return { success: true, isFollowing: false, followersCount: newCount };
  } else {
    // Follow
    await supabaseAdmin
      .from("artist_follows")
      .insert({
        user_id: targetUserId,
        artist_id: artistId,
      });

    const newCount = currentCount + 1;
    await supabaseAdmin
      .from("artists")
      .update({ followers: newCount })
      .eq("id", artistId);

    return { success: true, isFollowing: true, followersCount: newCount };
  }
}

/**
 * Get all artists followed by the user
 */
export async function getFollowedArtists(userId: string): Promise<FollowedArtist[]> {
  if (!userId) return [];
  try {
    const profileUuid = await resolveProfileId(userId);

    const { data: follows, error } = await supabaseAdmin
      .from("artist_follows")
      .select("artist_id, followed_at")
      .or(`user_id.eq.${profileUuid},user_id.eq.${userId}`)
      .order("followed_at", { ascending: false });

    if (error || !follows || follows.length === 0) return [];

    const artistIds = follows.map((f) => f.artist_id);
    const { data: artists } = await supabaseAdmin
      .from("artists")
      .select("id, name, slug, photo_url, followers, genres")
      .in("id", artistIds);

    const artistMap = new Map((artists || []).map((a) => [a.id, a]));

    const result: FollowedArtist[] = [];
    for (const f of follows) {
      const art = artistMap.get(f.artist_id);
      if (art) {
        result.push({
          id: art.id,
          name: art.name,
          slug: art.slug || art.name.toLowerCase().replace(/\s+/g, "-"),
          photo_url: art.photo_url || undefined,
          followers: art.followers || 0,
          genres: art.genres || [],
          followed_at: f.followed_at,
        });
      }
    }

    return result;
  } catch (error) {
    console.error("[ArtistFollow] getFollowedArtists error:", error);
    return [];
  }
}

/**
 * Get recent song drops from artists the user follows
 */
export async function getFollowedArtistsReleases(userId: string, limit = 10): Promise<Song[]> {
  if (!userId) return [];
  try {
    const followed = await getFollowedArtists(userId);
    if (followed.length === 0) return [];

    const artistIds = followed.map((a) => a.id);

    // Query songs where artist_id is in artistIds or linked via song_artists
    const { data: directSongs } = await supabaseAdmin
      .from("songs")
      .select("*")
      .in("artist_id", artistIds)
      .eq("published", true)
      .is("deleted_at", null)
      .order("release_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    return (directSongs || []) as unknown as Song[];
  } catch (error) {
    console.error("[ArtistFollow] getFollowedArtistsReleases error:", error);
    return [];
  }
}
