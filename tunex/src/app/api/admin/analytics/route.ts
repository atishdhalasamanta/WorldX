import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { withAdminAuth, withRateLimit, handleApiError } from "@/lib/api/middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getStartOfDay() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function getStartOfWeek() {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function getStartOfMonth() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export async function GET(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 100 }
    );
    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get("type") || "overview";
    const timeRange = searchParams.get("time_range") || "7d";

    const todayStart = getStartOfDay();
    const weekStart = getStartOfWeek();
    const monthStart = getStartOfMonth();

    switch (type) {
      case "overview": {
        const [
          totalSongs,
          totalArtists,
          totalAlbums,
          totalMovies,
          totalPlaylists,
          totalPlaysData,
          totalLikes,
          totalFavorites,
          totalReports,
          totalFusions,
          newUsersToday,
          newUsersWeek,
          newUsersMonth,
          newSongsToday,
          newSongsWeek,
          newSongsMonth,
          activeUsers,
          topSongs,
          topArtists,
          topAlbums,
          topMovies,
          dailyStreams,
          monthlyUsers,
        ] = await Promise.all([
          supabaseAdmin.from("songs").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("artists").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("albums").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("movies").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("playlists").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("songs").select("plays"),
          supabaseAdmin.from("likes").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("favorites").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("reports").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("fusions").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user").gte("created_at", todayStart),
          supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user").gte("created_at", weekStart),
          supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user").gte("created_at", monthStart),
          supabaseAdmin.from("songs").select("*", { count: "exact", head: true }).gte("created_at", todayStart),
          supabaseAdmin.from("songs").select("*", { count: "exact", head: true }).gte("created_at", weekStart),
          supabaseAdmin.from("songs").select("*", { count: "exact", head: true }).gte("created_at", monthStart),
          supabaseAdmin.from("user_presence").select("*", { count: "exact", head: true }).eq("is_online", true).gt("last_seen_at", new Date(Date.now() - 2 * 60 * 1000).toISOString()),
          supabaseAdmin.from("songs").select("title, artist, plays, cover_url").order("plays", { ascending: false }).limit(5),
          supabaseAdmin.from("artists").select("name, plays, photo_url").order("plays", { ascending: false }).limit(5),
          supabaseAdmin.from("albums").select("name, artist_name, plays").order("plays", { ascending: false }).limit(5),
          supabaseAdmin.from("movies").select("name, play_count, thumbnail_url").order("play_count", { ascending: false }).limit(5),
          supabaseAdmin.from("history").select("played_at"),
          supabaseAdmin.from("profiles").select("created_at").eq("role", "user"),
        ]);

        const totalPlaysSum = (totalPlaysData.data || []).reduce((sum, s) => sum + (s.plays || 0), 0);

        const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : timeRange === "6m" ? 6 : 12;
        const dailyStreamsData: { date: string; streams: number }[] = [];
        const now = new Date();
        if (timeRange === "6m" || timeRange === "1y") {
          for (let i = days - 1; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const prefix = d.toISOString().slice(0, 7);
            const count = (dailyStreams.data || []).filter(s => s.played_at.startsWith(prefix)).length;
            dailyStreamsData.push({
              date: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
              streams: count,
            });
          }
        } else {
          for (let i = days - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const prefix = d.toISOString().split("T")[0];
            const count = (dailyStreams.data || []).filter(s => s.played_at.startsWith(prefix)).length;
            dailyStreamsData.push({
              date: d.toLocaleDateString("en-US", { weekday: "short" }),
              streams: count,
            });
          }
        }

        const monthlyMap = new Map<string, number>();
        for (const row of (monthlyUsers.data || [])) {
          const date = new Date(row.created_at);
          const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
          monthlyMap.set(key, (monthlyMap.get(key) || 0) + 1);
        }
        const monthlyUsersData = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const key = d.toISOString().slice(0, 7);
          monthlyUsersData.push({
            month: d.toLocaleDateString("en-US", { month: "short" }),
            users: monthlyMap.get(key) || 0,
          });
        }

        return NextResponse.json({
          content: {
            totalSongs: totalSongs.count || 0,
            totalArtists: totalArtists.count || 0,
            totalAlbums: totalAlbums.count || 0,
            totalMovies: totalMovies.count || 0,
            totalPlaylists: totalPlaylists.count || 0,
            totalPlays: totalPlaysSum,
            totalLikes: totalLikes.count || 0,
            totalFavorites: totalFavorites.count || 0,
            totalReports: totalReports.count || 0,
            totalFusions: totalFusions.count || 0,
          },
          users: {
            active: activeUsers.count || 0,
            newToday: newUsersToday.count || 0,
            newThisWeek: newUsersWeek.count || 0,
            newThisMonth: newUsersMonth.count || 0,
          },
          songs: {
            newToday: newSongsToday.count || 0,
            newThisWeek: newSongsWeek.count || 0,
            newThisMonth: newSongsMonth.count || 0,
          },
          topSongs: (topSongs.data || []).map(s => ({ title: s.title, artist: s.artist, plays: s.plays || 0, cover_url: s.cover_url })),
          topArtists: (topArtists.data || []).map(a => ({ name: a.name, plays: a.plays || 0, photo_url: a.photo_url })),
          topAlbums: (topAlbums.data || []).map(a => ({ name: a.name, artist_name: a.artist_name, plays: a.plays || 0 })),
          topMovies: (topMovies.data || []).map(m => ({ name: m.name, plays: m.play_count || 0, thumbnail_url: m.thumbnail_url })),
          charts: {
            dailyStreams: dailyStreamsData,
            monthlyUsers: monthlyUsersData,
          },
        });
      }

      case "songs": {
        const [playsOverTime, topSongsData] = await Promise.all([
          supabaseAdmin.from("history").select("played_at"),
          supabaseAdmin.from("songs").select("title, artist, plays, cover_url").order("plays", { ascending: false }).limit(10),
        ]);

        const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : timeRange === "6m" ? 6 : 12;
        const playsOverTimeData: { date: string; plays: number }[] = [];
        const now = new Date();
        if (timeRange === "6m" || timeRange === "1y") {
          for (let i = days - 1; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const prefix = d.toISOString().slice(0, 7);
            const count = (playsOverTime.data || []).filter(s => s.played_at.startsWith(prefix)).length;
            playsOverTimeData.push({
              date: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
              plays: count,
            });
          }
        } else {
          for (let i = days - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const prefix = d.toISOString().split("T")[0];
            const count = (playsOverTime.data || []).filter(s => s.played_at.startsWith(prefix)).length;
            playsOverTimeData.push({
              date: d.toLocaleDateString("en-US", { weekday: "short" }),
              plays: count,
            });
          }
        }

        return NextResponse.json({
          playsOverTime: playsOverTimeData,
          topSongs: (topSongsData.data || []).map(s => ({ title: s.title, artist: s.artist, plays: s.plays || 0, cover_url: s.cover_url })),
        });
      }

      case "users": {
        const [usersOverTime, activeUsersData, newUsersData] = await Promise.all([
          supabaseAdmin.from("profiles").select("created_at").eq("role", "user"),
          supabaseAdmin.from("user_presence").select("*", { count: "exact", head: true }).eq("is_online", true).gt("last_seen_at", new Date(Date.now() - 2 * 60 * 1000).toISOString()),
          supabaseAdmin.from("profiles").select("created_at").eq("role", "user").gte("created_at", weekStart),
        ]);

        const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : timeRange === "6m" ? 6 : 12;
        const usersOverTimeData: { date: string; users: number }[] = [];
        for (let i = days - 1; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const prefix = d.toISOString().split("T")[0];
          const count = (usersOverTime.data || []).filter(u => u.created_at.startsWith(prefix)).length;
          usersOverTimeData.push({
            date: d.toLocaleDateString("en-US", { weekday: "short" }),
            users: count,
          });
        }

        return NextResponse.json({
          activeUsers: activeUsersData.count || 0,
          newThisWeek: newUsersData.count || 0,
          growthOverTime: usersOverTimeData,
        });
      }

      case "content": {
        const [songsStats, artistsStats, albumsStats, moviesStats, genreStats] = await Promise.all([
          supabaseAdmin.from("songs").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("artists").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("albums").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("movies").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("genres").select("name, song_count").order("song_count", { ascending: false }),
        ]);

        return NextResponse.json({
          songs: { total: songsStats.count || 0 },
          artists: { total: artistsStats.count || 0 },
          albums: { total: albumsStats.count || 0 },
          movies: { total: moviesStats.count || 0 },
          genres: (genreStats.data || []).slice(0, 10),
        });
      }

      case "engagement": {
        const [likesStats, favoritesStats, reportsStats, sharesStats] = await Promise.all([
          supabaseAdmin.from("likes").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("favorites").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("reports").select("*", { count: "exact", head: true }),
          supabaseAdmin.from("shares").select("*", { count: "exact", head: true }),
        ]);

        return NextResponse.json({
          likes: { total: likesStats.count || 0 },
          favorites: { total: favoritesStats.count || 0 },
          reports: { total: reportsStats.count || 0 },
          shares: { total: sharesStats.count || 0 },
        });
      }

      default:
        return NextResponse.json(
          { error: "Bad Request", message: `Invalid analytics type: ${type}. Use overview, songs, users, content, or engagement.` },
          { status: 400 }
        );
    }
  } catch (error) {
    return handleApiError(error);
  }
}
