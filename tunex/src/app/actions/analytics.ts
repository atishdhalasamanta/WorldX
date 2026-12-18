"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { logSupabaseError } from "@/lib/supabase/error-handler";

export async function getAnalyticsData() {
  try {
    const [
      totalSongs,
      totalArtists,
      totalAlbums,
      totalPlaylists,
      totalUsers,
      activeUsers,
      newUsers,
      topSongs,
      topArtists,
      topGenres,
      recentActivity
    ] = await Promise.all([
      supabaseAdmin.from("songs").select("*", { count: "exact", head: true }).eq("published", true).is("deleted_at", null),
      supabaseAdmin.from("artists").select("*", { count: "exact", head: true }).eq("published", true).is("deleted_at", null),
      supabaseAdmin.from("albums").select("*", { count: "exact", head: true }).eq("published", true).is("deleted_at", null),
      supabaseAdmin.from("playlists").select("*", { count: "exact", head: true }).eq("visibility", "public").is("deleted_at", null),
      supabaseAdmin.from("admin").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("songs").select("plays").eq("published", true).is("deleted_at", null),
      supabaseAdmin.from("admin").select("*", { count: "exact", head: true }).eq("is_online", true),
      supabaseAdmin.from("admin").select("*", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()),
      supabaseAdmin.from("songs").select("*").eq("published", true).is("deleted_at", null).order("plays", { ascending: false }).limit(10),
      supabaseAdmin.from("artists").select("*").eq("published", true).is("deleted_at", null).order("followers", { ascending: false }).limit(10),
      supabaseAdmin.from("genres").select("*").eq("status", "active").order("song_count", { ascending: false }).limit(10),
      supabaseAdmin.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(20),
    ]);

    const totalPlaysCount = totalSongs.data?.reduce((sum: number, song: Record<string, unknown>) => sum + (Number(song.plays) || 0), 0) || 0;

    return {
      overview: {
        totalSongs: totalSongs.count || 0,
        totalArtists: totalArtists.count || 0,
        totalAlbums: totalAlbums.count || 0,
        totalPlaylists: totalPlaylists.count || 0,
        totalUsers: totalUsers.count || 0,
        totalPlays: totalPlaysCount,
        activeUsers: activeUsers.count || 0,
        newUsers: newUsers.count || 0,
      },
      topSongs: topSongs.data || [],
      topArtists: topArtists.data || [],
      topGenres: topGenres.data || [],
      recentActivity: recentActivity.data || [],
    };
  } catch (error) {
    logSupabaseError({
      table: "admin/songs/artists/genres/activity_logs",
      operation: "getAnalyticsData",
      query: "Promise.all(count queries for songs, artists, albums, playlists, admin, activity_logs + select top songs/artists/genres)",
      error,
    });
    return {
      overview: {
        totalSongs: 0,
        totalArtists: 0,
        totalAlbums: 0,
        totalPlaylists: 0,
        totalUsers: 0,
        totalPlays: 0,
        activeUsers: 0,
        newUsers: 0,
      },
      topSongs: [],
      topArtists: [],
      topGenres: [],
      recentActivity: [],
    };
  }
}

export async function getAnalyticsTimeRange(timeRange: "7d" | "30d" | "90d" | "1y") {
  const days = { "7d": 7, "30d": 30, "90d": 90, "1y": 365 };
  const startDate = new Date(Date.now() - days[timeRange] * 24 * 60 * 60 * 1000).toISOString();

  try {
    const [newSongs, newArtists, newAlbums, newPlaylists] = await Promise.all([
      supabaseAdmin.from("songs").select("*", { count: "exact", head: true }).gte("created_at", startDate).eq("published", true).is("deleted_at", null),
      supabaseAdmin.from("artists").select("*", { count: "exact", head: true }).gte("created_at", startDate).eq("published", true).is("deleted_at", null),
      supabaseAdmin.from("albums").select("*", { count: "exact", head: true }).gte("created_at", startDate).eq("published", true).is("deleted_at", null),
      supabaseAdmin.from("playlists").select("*", { count: "exact", head: true }).gte("created_at", startDate).eq("visibility", "public").is("deleted_at", null),
    ]);

    return {
      newSongs: newSongs.count || 0,
      newArtists: newArtists.count || 0,
      newAlbums: newAlbums.count || 0,
      newPlaylists: newPlaylists.count || 0,
    };
  } catch (error) {
    logSupabaseError({
      table: "songs/artists/albums/playlists",
      operation: "getAnalyticsTimeRange",
      query: "Promise.all(count queries with gte created_at)",
      error,
    });
    return {
      newSongs: 0,
      newArtists: 0,
      newAlbums: 0,
      newPlaylists: 0,
    };
  }
}
