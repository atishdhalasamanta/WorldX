import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { withAdminAuth, withRateLimit, handleApiError } from "@/lib/api/middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 100 }
    );
    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [
      songsCount,
      artistsCount,
      albumsCount,
      moviesCount,
      playlistsCount,
      usersCount,
      totalPlaysResult,
      videoPlaysResult,
      favoritesCount,
      likesCount,
      reportsStats,
      fusionsCount,
      activeFusionsCount,
      newUsersToday,
      newUsersWeek,
      newUsersMonth,
      newSongsToday,
      newSongsWeek,
      newSongsMonth,
      topSongs,
      topArtists,
      topAlbums,
      topMovies,
      loginToday,
      loginWeek,
    ] = await Promise.all([
      supabaseAdmin.from("songs").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("artists").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("albums").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("movies").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("playlists").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user"),
      supabaseAdmin.from("songs").select("plays"),
      supabaseAdmin.from("video_songs").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("favorites").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("likes").select("*", { count: "exact", head: true }),
      Promise.all([
        supabaseAdmin.from("reports").select("*", { count: "exact", head: true }).eq("status", "pending"),
        supabaseAdmin.from("reports").select("*", { count: "exact", head: true }).eq("status", "reviewing"),
        supabaseAdmin.from("reports").select("*", { count: "exact", head: true }).eq("status", "resolved"),
        supabaseAdmin.from("reports").select("*", { count: "exact", head: true }).eq("status", "dismissed"),
      ]).then(([pending, reviewing, resolved, dismissed]) => ({
        pending: pending.count || 0,
        reviewing: reviewing.count || 0,
        resolved: resolved.count || 0,
        dismissed: dismissed.count || 0,
        total: (pending.count || 0) + (reviewing.count || 0) + (resolved.count || 0) + (dismissed.count || 0),
      })),
      supabaseAdmin.from("fusions").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("fusions").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user").gte("created_at", todayStart),
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user").gte("created_at", weekStart),
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user").gte("created_at", monthStart),
      supabaseAdmin.from("songs").select("*", { count: "exact", head: true }).gte("created_at", todayStart),
      supabaseAdmin.from("songs").select("*", { count: "exact", head: true }).gte("created_at", weekStart),
      supabaseAdmin.from("songs").select("*", { count: "exact", head: true }).gte("created_at", monthStart),
      supabaseAdmin.from("songs").select("title, artist, plays, cover_url").order("plays", { ascending: false }).limit(5),
      supabaseAdmin.from("artists").select("name, plays, photo_url").order("plays", { ascending: false }).limit(5),
      supabaseAdmin.from("albums").select("name, artist_name, plays").order("plays", { ascending: false }).limit(5),
      supabaseAdmin.from("movies").select("name, play_count, thumbnail_url").order("play_count", { ascending: false }).limit(5),
      supabaseAdmin.from("admin_activity_log").select("*", { count: "exact", head: true }).eq("activity_type", "admin_login").gte("created_at", todayStart),
      supabaseAdmin.from("admin_activity_log").select("*", { count: "exact", head: true }).eq("activity_type", "admin_login").gte("created_at", weekStart),
    ]);

    const totalPlays = (totalPlaysResult.data || []).reduce((sum, song) => sum + (song.plays || 0), 0);

    return NextResponse.json({
      content: {
        totalSongs: songsCount.count || 0,
        totalArtists: artistsCount.count || 0,
        totalAlbums: albumsCount.count || 0,
        totalMovies: moviesCount.count || 0,
        totalPlaylists: playlistsCount.count || 0,
        totalUsers: usersCount.count || 0,
        totalPlays,
        totalVideoPlays: videoPlaysResult.count || 0,
        totalFavorites: favoritesCount.count || 0,
        totalLikes: likesCount.count || 0,
      },
      reports: reportsStats,
      fusions: {
        total: fusionsCount.count || 0,
        active: activeFusionsCount.count || 0,
      },
      newUsers: {
        today: newUsersToday.count || 0,
        thisWeek: newUsersWeek.count || 0,
        thisMonth: newUsersMonth.count || 0,
      },
      newSongs: {
        today: newSongsToday.count || 0,
        thisWeek: newSongsWeek.count || 0,
        thisMonth: newSongsMonth.count || 0,
      },
      topSongs: (topSongs.data || []).map(s => ({ title: s.title, artist: s.artist, plays: s.plays || 0, cover_url: s.cover_url })),
      topArtists: (topArtists.data || []).map(a => ({ name: a.name, plays: a.plays || 0, photo_url: a.photo_url })),
      topAlbums: (topAlbums.data || []).map(a => ({ name: a.name, artist_name: a.artist_name, plays: a.plays || 0 })),
      topMovies: (topMovies.data || []).map(m => ({ name: m.name, plays: m.play_count || 0, thumbnail_url: m.thumbnail_url })),
      loginActivity: {
        today: loginToday.count || 0,
        thisWeek: loginWeek.count || 0,
      },
      serverHealth: {
        status: "healthy",
        timestamp: now.toISOString(),
      },
      timestamp: now.toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
