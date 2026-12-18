"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";

export interface RecommendationSettings {
  explorationRate: number; // 0 to 100
  recencyWeight: number; // 0 to 100
  genreAffinityWeight: number; // 0 to 100
  popularityBias: number; // 0 to 100
  minPlayThresholdForAffinity: number;
  autoDJEnabled: boolean;
  featuredRecommendationIds: string[];
}

export interface PlatformFeatureConfig {
  crossfadeEnabled: boolean;
  gaplessPlayback: boolean;
  lyricsTranslation: boolean;
  collaborativePlaylists: boolean;
  highQualityAudio: boolean;
  sleepTimer: boolean;
  artistFollowing: boolean;
  tuneXWrapped: boolean;
  radioMode: boolean;
  guestListening: boolean;
}

const DEFAULT_RECOMMENDATION_SETTINGS: RecommendationSettings = {
  explorationRate: 35,
  recencyWeight: 40,
  genreAffinityWeight: 75,
  popularityBias: 50,
  minPlayThresholdForAffinity: 3,
  autoDJEnabled: true,
  featuredRecommendationIds: [],
};

const DEFAULT_FEATURE_CONFIG: PlatformFeatureConfig = {
  crossfadeEnabled: true,
  gaplessPlayback: true,
  lyricsTranslation: true,
  collaborativePlaylists: true,
  highQualityAudio: true,
  sleepTimer: true,
  artistFollowing: true,
  tuneXWrapped: true,
  radioMode: true,
  guestListening: true,
};

/**
 * Fetch recommendation configuration
 */
export async function getAdminRecommendationConfig(): Promise<RecommendationSettings> {
  try {
    const { data } = await supabaseAdmin
      .from("admin_settings")
      .select("value")
      .eq("key", "recommendation_engine_config")
      .maybeSingle();

    if (data?.value) {
      return { ...DEFAULT_RECOMMENDATION_SETTINGS, ...data.value };
    }
  } catch {}
  return DEFAULT_RECOMMENDATION_SETTINGS;
}

/**
 * Save recommendation configuration
 */
export async function saveAdminRecommendationConfig(settings: RecommendationSettings): Promise<{ success: boolean; error?: string }> {
  try {
    await supabaseAdmin.from("admin_settings").upsert({
      key: "recommendation_engine_config",
      value: settings,
      updated_at: new Date().toISOString(),
    });

    // Also log to admin_audit_logs if available
    try {
      await supabaseAdmin.from("admin_audit_logs").insert({
        action: "UPDATE_RECOMMENDATION_CONFIG",
        entity: "recommendations",
        details: settings,
      });
    } catch {}

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update configuration";
    return { success: false, error: msg };
  }
}

/**
 * Fetch platform feature toggles
 */
export async function getPlatformFeatureConfig(): Promise<PlatformFeatureConfig> {
  try {
    const { data } = await supabaseAdmin
      .from("admin_settings")
      .select("value")
      .eq("key", "platform_features_config")
      .maybeSingle();

    if (data?.value) {
      return { ...DEFAULT_FEATURE_CONFIG, ...data.value };
    }
  } catch {}
  return DEFAULT_FEATURE_CONFIG;
}

/**
 * Save platform feature toggles
 */
export async function savePlatformFeatureConfig(config: PlatformFeatureConfig): Promise<{ success: boolean; error?: string }> {
  try {
    await supabaseAdmin.from("admin_settings").upsert({
      key: "platform_features_config",
      value: config,
      updated_at: new Date().toISOString(),
    });

    try {
      await supabaseAdmin.from("admin_audit_logs").insert({
        action: "UPDATE_FEATURE_FLAGS",
        entity: "features",
        details: config,
      });
    } catch {}

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update feature toggles";
    return { success: false, error: msg };
  }
}

export interface AdminArtistItem {
  id: string;
  name: string;
  followers: number;
  photo_url?: string | null;
  genres?: string[] | null;
  is_verified?: boolean;
  slug?: string | null;
}

export interface AdminArtistFollowersResponse {
  topArtists: AdminArtistItem[];
  recentFollows: Record<string, unknown>[];
  totalFollowersCount: number;
}

/**
 * Fetch artist follower analytics for admin
 */
export async function getAdminArtistFollowersData(): Promise<AdminArtistFollowersResponse> {
  try {
    const [artistsRes, followsRes] = await Promise.all([
      supabaseAdmin
        .from("artists")
        .select("id, name, followers, photo_url, genres, is_verified, slug")
        .eq("published", true)
        .order("followers", { ascending: false })
        .limit(50),
      supabaseAdmin
        .from("artist_follows")
        .select("id, artist_id, user_id, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    const topArtists: AdminArtistItem[] = (artistsRes.data || []).map((a: Record<string, unknown>) => ({
      id: String(a.id),
      name: String(a.name || "Artist"),
      followers: Number(a.followers) || 0,
      photo_url: a.photo_url ? String(a.photo_url) : null,
      genres: Array.isArray(a.genres) ? (a.genres as string[]) : null,
      is_verified: Boolean(a.is_verified),
      slug: a.slug ? String(a.slug) : null,
    }));
    const recentFollows = followsRes.data || [];
    const totalFollowersCount = topArtists.reduce((sum, a) => sum + (a.followers || 0), 0);

    return {
      topArtists,
      recentFollows,
      totalFollowersCount,
    };
  } catch (err) {
    console.error("[getAdminArtistFollowersData] Error:", err);
    return {
      topArtists: [],
      recentFollows: [],
      totalFollowersCount: 0,
    };
  }
}

export interface AdminReleaseSong {
  id: string;
  title: string;
  artist: string;
  cover_url?: string | null;
  release_date?: string | null;
  is_new?: boolean | null;
  plays?: number | null;
  genre?: string | null;
  created_at?: string | null;
}

/**
 * Fetch new releases radar data for admin
 */
export async function getAdminNewReleasesData(): Promise<AdminReleaseSong[]> {
  try {
    const { data: songs } = await supabaseAdmin
      .from("songs")
      .select("id, title, artist, cover_url, release_date, is_new, plays, genre, created_at")
      .eq("published", true)
      .order("release_date", { ascending: false })
      .limit(50);

    return (songs || []).map((s: Record<string, unknown>) => ({
      id: String(s.id),
      title: String(s.title || "Song"),
      artist: String(s.artist || "Artist"),
      cover_url: s.cover_url ? String(s.cover_url) : null,
      release_date: s.release_date ? String(s.release_date) : null,
      is_new: Boolean(s.is_new),
      plays: Number(s.plays) || 0,
      genre: s.genre ? String(s.genre) : null,
      created_at: s.created_at ? String(s.created_at) : null,
    }));
  } catch (err) {
    console.error("[getAdminNewReleasesData] Error:", err);
    return [];
  }
}

/**
 * Toggle song new release radar status
 */
export async function toggleSongNewReleaseStatus(songId: string, isNew: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("songs")
      .update({ is_new: isNew })
      .eq("id", songId);

    if (error) throw error;
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to toggle new release status";
    return { success: false, error: msg };
  }
}
