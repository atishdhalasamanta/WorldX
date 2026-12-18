"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { logSupabaseError, isMissingColumnError } from "@/lib/supabase/error-handler";

export type DashboardCounts = {
  totalUsers: number;
  activeUsers: number;
  totalAdmins: number;
  onlineAdmins: number;
  pendingRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
  todayLogins: number;
  failedLogins: number;
  totalSongs: number;
  totalVideoSongs: number;
  totalArtists: number;
  totalAlbums: number;
  totalGenres: number;
  totalPlaylists: number;
  totalMovieSongs: number;
  totalStreams: number;
  totalLikes: number;
  totalPlays: number;
  videoPlaysCount: number;
  fusionActivityCount: number;
  playlistActivityCount: number;
  storageUsed: string;
  totalPremiumUsers: number;
  activePremiumUsers: number;
};

export type ChartData = {
  dailyStreams: { date: string; streams: number }[];
  monthlyUsers: { month: string; users: number }[];
  mostPlayedSongs: { title: string; artist: string; plays: number }[];
  topArtists: { name: string; plays: number; image: string }[];
  popularAlbums: { name: string; artist_name: string; plays: number }[];
  popularMovies: { name: string; plays: number }[];
};

export type SystemHealth = {
  supabase: "online" | "degraded" | "offline";
  database: "online" | "degraded" | "offline";
  storage: "online" | "degraded" | "offline";
  api: "online" | "degraded" | "offline";
  lastRefresh: string;
};

export type RecentActivity = {
  id: string;
  action: string;
  entity: string;
  timestamp: string;
  admin: string;
};

export type RecentUser = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  joinedAt: string;
  status: string;
  is_online: boolean;
};

export async function getDashboardCounts(): Promise<DashboardCounts> {
  try {
     console.log("[ADMIN STATS] Total users query - querying profiles table for role='user'");
       const [
          usersResult,
          activeUsersResult,
          adminsResult,
          onlineAdminsResult,
         pendingResult,
         approvedAdminsResult,
         rejectedAdminsResult,
         todayLoginsResult,
         failedLoginsResult,
         songsResult,
         videoSongsResult,
         artistsResult,
         albumsResult,
         genresResult,
         playlistsResult,
          movieSongsResult,
         streamsResult,
         likesResult,
         playsResult,
         videoPlaysResult,
         fusionActivityResult,
         playlistActivityResult,
         premiumUsersResult,
         activePremiumUsersResult,
       ] = await Promise.all([
          supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user"),
          supabaseAdmin.from("user_presence").select("*", { count: "exact", head: true }).eq("is_online", true).gt("last_seen_at", new Date(Date.now() - 90 * 1000).toISOString()),
          supabaseAdmin.from("admin_accounts").select("*", { count: "exact", head: true }).eq("status", "approved"),
            supabaseAdmin.from("admin_sessions").select("*", { count: "exact", head: true }).eq("is_online", true).is("logout_at", null).gt("last_seen", new Date(Date.now() - 90 * 1000).toISOString()),
         supabaseAdmin.from("admin_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
         supabaseAdmin.from("admin_accounts").select("*", { count: "exact", head: true }).eq("status", "approved"),
         supabaseAdmin.from("admin_accounts").select("*", { count: "exact", head: true }).eq("status", "rejected"),
         supabaseAdmin.from("admin_activity_log").select("*", { count: "exact", head: true }).eq("activity_type", "admin_login").gte("created_at", new Date().toISOString().slice(0, 10)),
        supabaseAdmin.from("login_history").select("*", { count: "exact", head: true }).eq("status", "failed"),
        supabaseAdmin.from("songs").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("video_songs").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("artists").select("*", { count: "exact", head: true }).is("deleted_at", null),
        supabaseAdmin.from("albums").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("genres").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("playlists").select("*", { count: "exact", head: true }),
         supabaseAdmin.from("songs").select("*", { count: "exact", head: true }).not("movie_name", "is", null).neq("movie_name", ""),
        supabaseAdmin.from("history").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("likes").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("songs").select("plays", { count: "exact", head: false }),
        supabaseAdmin.from("video_songs").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("fusions").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("history").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("is_premium", true),
        supabaseAdmin.from("user_presence").select("*", { count: "exact", head: true }).eq("is_online", true).gt("last_seen_at", new Date(Date.now() - 90 * 1000).toISOString()).eq("role", "user"),
      ]);

    console.log("[ADMIN STATS] Total users result:", usersResult.count);
    console.log("[ADMIN STATS] Active users result:", activeUsersResult.count);

    let totalStorage = 0;
    for (const bucket of ["songs", "covers", "videos", "posters"]) {
      const { data } = await supabaseAdmin.storage.from(bucket).list("", { limit: 1000 });
      if (data) {
        for (const file of data) {
          totalStorage += file.metadata?.size || 0;
        }
      }
    }

    const formatStorage = (bytes: number): string => {
      if (bytes === 0) return "0 B";
      const k = 1024;
      const sizes = ["B", "KB", "MB", "GB", "TB"];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    };

    return {
      totalUsers: usersResult.count || 0,
      activeUsers: activeUsersResult.count || 0,
      totalAdmins: adminsResult.count || 0,
      onlineAdmins: onlineAdminsResult.count || 0,
      pendingRequests: pendingResult.count || 0,
      approvedRequests: approvedAdminsResult.count || 0,
      rejectedRequests: rejectedAdminsResult.count || 0,
      todayLogins: todayLoginsResult.count || 0,
      failedLogins: failedLoginsResult.count || 0,
      totalSongs: songsResult.count || 0,
      totalVideoSongs: videoSongsResult.count || 0,
      totalArtists: artistsResult.count || 0,
      totalAlbums: albumsResult.count || 0,
      totalGenres: genresResult.count || 0,
      totalPlaylists: playlistsResult.count || 0,
      totalMovieSongs: movieSongsResult.count || 0,
      totalStreams: streamsResult.count || 0,
      totalLikes: likesResult.count || 0,
      totalPlays: (playsResult.data || []).reduce((sum, song) => sum + (song.plays || 0), 0),
      videoPlaysCount: videoPlaysResult.count || 0,
      fusionActivityCount: fusionActivityResult.count || 0,
      playlistActivityCount: playlistActivityResult.count || 0,
      storageUsed: formatStorage(totalStorage),
      totalPremiumUsers: premiumUsersResult.count || 0,
      activePremiumUsers: activePremiumUsersResult.count || 0,
    };
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "getDashboardCounts",
      query: "Promise.all(count queries for profiles, admin_accounts, admin_requests, login_activity, login_history, songs, video_songs, artists, albums, genres, playlists, movies, history, likes)",
      error,
    });
    if (isMissingColumnError(error)) {
      console.error("Missing column detected in dashboard counts — ensure migration 20260731200000 has been applied");
    }
    return {
      totalUsers: 0,
      activeUsers: 0,
      totalAdmins: 0,
      onlineAdmins: 0,
      pendingRequests: 0,
      approvedRequests: 0,
      rejectedRequests: 0,
      todayLogins: 0,
      failedLogins: 0,
      totalSongs: 0,
      totalVideoSongs: 0,
      totalArtists: 0,
      totalAlbums: 0,
      totalGenres: 0,
      totalPlaylists: 0,
      totalMovieSongs: 0,
      totalStreams: 0,
      totalLikes: 0,
      totalPlays: 0,
      videoPlaysCount: 0,
      fusionActivityCount: 0,
      playlistActivityCount: 0,
      storageUsed: "0 B",
      totalPremiumUsers: 0,
      activePremiumUsers: 0,
    };
  }
}

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      date: d.toLocaleDateString("en-US", { weekday: "short" }),
      fullDate: d.toISOString().split("T")[0],
    });
  }
  return days;
}

function getLast6Months() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      month: d.toLocaleDateString("en-US", { month: "short" }),
      fullMonth: d.toISOString().slice(0, 7),
    });
  }
  return months;
}

function getLast90Days() {
  const days = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      date: d.toISOString().split("T")[0],
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    });
  }
  return days;
}

function getLast12Months() {
  const months = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      month: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
      fullMonth: d.toISOString().slice(0, 7),
    });
  }
  return months;
}

export async function getDashboardCharts(timeRange: string = "7d"): Promise<ChartData> {
  try {
    console.log("[Admin Stats] Fetching charts for timeRange:", timeRange);
    const [streamsData, usersData, songsData, artistsData, albumsData, moviesData] = await Promise.all([
      supabaseAdmin.from("history").select("played_at"),
      supabaseAdmin.from("profiles").select("created_at").eq("role", "user"),
      supabaseAdmin.from("songs").select("title, artist, plays, thumbnail_url"),
      supabaseAdmin.from("artists").select("name, plays, photo_url"),
      supabaseAdmin.from("albums").select("name, artist_name, plays").order("plays", { ascending: false }).limit(5),
      supabaseAdmin.from("movies").select("name, play_count").order("play_count", { ascending: false }).limit(5),
    ]);

    let dailyStreams: { date: string; streams: number }[] = [];
    let monthlyUsers: { month: string; users: number }[] = [];

    if (timeRange === "all") {
      const allMonths = getLast12Months();
      const monthlyMap = new Map<string, number>();
      for (const row of (usersData.data || [])) {
        const date = new Date(row.created_at);
        const yearMonth = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
        monthlyMap.set(yearMonth, (monthlyMap.get(yearMonth) || 0) + 1);
      }
      monthlyUsers = allMonths.map((month) => ({
        month: month.month,
        users: monthlyMap.get(month.fullMonth) || 0,
      }));

      const streamMonthlyMap = new Map<string, number>();
      for (const row of (streamsData.data || [])) {
        const date = new Date(row.played_at);
        const yearMonth = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
        streamMonthlyMap.set(yearMonth, (streamMonthlyMap.get(yearMonth) || 0) + 1);
      }
      dailyStreams = allMonths.map((month) => ({
        date: month.month,
        streams: streamMonthlyMap.get(month.fullMonth) || 0,
      }));
    } else if (timeRange === "90d") {
      const last90Days = getLast90Days();
      const weeklyMap = new Map<string, number>();
      for (const row of (streamsData.data || [])) {
        const date = new Date(row.played_at);
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        const key = weekStart.toISOString().split("T")[0];
        weeklyMap.set(key, (weeklyMap.get(key) || 0) + 1);
      }
      dailyStreams = last90Days
        .filter((day) => day.date.endsWith("-01") || day.date.endsWith("-08") || day.date.endsWith("-15") || day.date.endsWith("-22"))
        .map((day) => ({
          date: day.label,
          streams: weeklyMap.get(day.date) || 0,
        }));

      const monthlyMap = new Map<string, number>();
      for (const row of (usersData.data || [])) {
        const date = new Date(row.created_at);
        const yearMonth = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
        monthlyMap.set(yearMonth, (monthlyMap.get(yearMonth) || 0) + 1);
      }
      const last6Months = getLast6Months();
      monthlyUsers = last6Months.map((month) => ({
        month: month.month,
        users: monthlyMap.get(month.fullMonth) || 0,
      }));
    } else if (timeRange === "30d") {
      const last30Days = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        last30Days.push({
          date: d.toLocaleDateString("en-US", { weekday: "short" }),
          fullDate: d.toISOString().split("T")[0],
        });
      }
      dailyStreams = last30Days.map((day) => {
        const count = streamsData.data?.filter((s) => s.played_at.startsWith(day.fullDate)).length || 0;
        return { date: day.date, streams: count };
      });

      const monthlyMap = new Map<string, number>();
      for (const row of (usersData.data || [])) {
        const date = new Date(row.created_at);
        const yearMonth = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
        monthlyMap.set(yearMonth, (monthlyMap.get(yearMonth) || 0) + 1);
      }
      const last6Months = getLast6Months();
      monthlyUsers = last6Months.map((month) => ({
        month: month.month,
        users: monthlyMap.get(month.fullMonth) || 0,
      }));
    } else {
      const last7Days = getLast7Days();
      dailyStreams = last7Days.map((day) => {
        const count = streamsData.data?.filter((s) => s.played_at.startsWith(day.fullDate)).length || 0;
        return { date: day.date, streams: count };
      });

      const monthlyMap = new Map<string, number>();
      for (const row of (usersData.data || [])) {
        const date = new Date(row.created_at);
        const yearMonth = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
        monthlyMap.set(yearMonth, (monthlyMap.get(yearMonth) || 0) + 1);
      }
      const last6Months = getLast6Months();
      monthlyUsers = last6Months.map((month) => ({
        month: month.month,
        users: monthlyMap.get(month.fullMonth) || 0,
      }));
    }

    const mostPlayedSongs = (songsData.data || [])
      .sort((a, b) => (b.plays || 0) - (a.plays || 0))
      .slice(0, 5)
      .map((song) => ({
        title: song.title,
        artist: song.artist,
        plays: song.plays || 0,
      }));

    const topArtists = (artistsData.data || [])
      .sort((a, b) => (b.plays || 0) - (a.plays || 0))
      .slice(0, 5)
      .map((artist) => ({
        name: artist.name,
        plays: artist.plays || 0,
        image: artist.photo_url || "",
      }));

    const popularAlbums = (albumsData.data || [])
      .map((album) => ({
        name: album.name,
        artist_name: album.artist_name,
        plays: album.plays || 0,
      }));

    const popularMovies = (moviesData.data || [])
      .map((movie) => ({
        name: movie.name,
        plays: movie.play_count || 0,
      }));

    return {
      dailyStreams,
      monthlyUsers,
      mostPlayedSongs,
      topArtists,
      popularAlbums,
      popularMovies,
    };
  } catch (error) {
    logSupabaseError({
      table: "history/profiles/songs/artists",
      operation: "getDashboardCharts",
      query: "Promise.all(select history.played_at, profiles.created_at, songs.title/artist/plays/thumbnail_url, artists.name/plays/photo_url)",
      error,
    });
    return {
      dailyStreams: [],
      monthlyUsers: [],
      mostPlayedSongs: [],
      topArtists: [],
      popularAlbums: [],
      popularMovies: [],
    };
  }
}

export async function getSystemHealth(): Promise<SystemHealth> {
  const now = new Date().toISOString();
  let supabase: "online" | "degraded" | "offline" = "offline";
  let database: "online" | "degraded" | "offline" = "offline";
  let storage: "online" | "degraded" | "offline" = "offline";
  const api: "online" | "degraded" | "offline" = "online";

  try {
    const { error } = await supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).limit(1);
    if (!error) {
      supabase = "online";
      database = "online";
    } else if (error.code === "PGRST301" || error.code === "42P01") {
      database = "degraded";
      supabase = "online";
    }
  } catch {
    supabase = "offline";
    database = "offline";
  }

  try {
    const { error: storageError } = await supabaseAdmin.storage.from("songs").list("", { limit: 1 });
    if (!storageError) {
      storage = "online";
    } else {
      storage = "degraded";
    }
  } catch {
    storage = "offline";
  }

  return {
    supabase,
    database,
    storage,
    api,
    lastRefresh: now,
  };
}

export async function getRecentActivity(): Promise<RecentActivity[]> {
  try {
    console.log("[Dashboard] Querying recent activity...");
    const { data, error } = await supabaseAdmin
      .from("admin_activity_log")
      .select("id, activity_type, activity_description, created_at, admin_id")
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      logSupabaseError({
        table: "admin_activity_log",
        operation: "getRecentActivity",
        query: "select id, activity_type, activity_description, created_at, admin_id order by created_at desc limit 10",
        error,
      });
      return [];
    }

    console.log("[Dashboard] Recent activity count:", data?.length || 0);
    return (data || []).map((row: { id: string; activity_type: string; activity_description: string | null; created_at: string; admin_id: string }) => ({
      id: row.id,
      action: row.activity_type,
      entity: row.activity_description || "",
      timestamp: row.created_at,
      admin: row.admin_id,
    }));
  } catch (error) {
    logSupabaseError({
      table: "admin_activity_log",
      operation: "getRecentActivity",
      query: "select * order by created_at desc limit 10",
      error,
    });
    return [];
  }
}

export async function getRecentUsers(): Promise<RecentUser[]> {
  try {
    console.log("[Admin Stats] Fetching latest registered users...");
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, email, avatar_url, created_at, status, is_online")
      .eq("role", "user")
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      console.error("[Admin Stats] Latest users fetch failed:", error.code, error.message);
      return [];
    }

    console.log("[Admin Stats] Latest users fetched successfully");
    return (data || []).map((u) => ({
      id: u.id,
      name: u.full_name ?? "",
      email: u.email,
      avatar: u.avatar_url || "",
      joinedAt: u.created_at,
      status: u.status,
      is_online: u.is_online,
    }));
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "getRecentUsers",
      query: "select id, full_name, email, avatar_url, created_at, status, is_online where role='user' order by created_at desc limit 10",
      error,
    });
    return [];
  }
}

export async function getDashboardCalendarStats() {
  try {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();

    const { data: settings } = await supabaseAdmin
      .from("company_calendar_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    const { data: events } = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("status", "active")
      .lte("start_date", `${year}-${String(month + 1).padStart(2, "0")}-31`)
      .gte("end_date", `${year}-${String(month + 1).padStart(2, "0")}-01`);

    const { getMonthSummary, getCompanyWorkStatus, COMPANY_TIMEZONE } = await import("@/lib/calendar-utils");
    const summary = getMonthSummary(year, month, events || [], settings, settings?.timezone || COMPANY_TIMEZONE);

    const todayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const todayStatus = getCompanyWorkStatus(new Date(`${todayStr}T00:00:00`), events || [], settings, settings?.timezone || COMPANY_TIMEZONE);

    return {
      success: true,
      data: {
        workingDays: summary.workingDays,
        holidays: summary.holidays,
        halfDays: summary.halfDays,
        companyEvents: summary.companyEvents,
        totalDays: summary.totalDays,
        workingDayPercentage: summary.workingDayPercentage,
        todayStatus: todayStatus.status,
        todayEvent: todayStatus.event,
      },
    };
  } catch (error) {
    console.error("[dashboard] calendar stats error:", error);
    return {
      success: false,
      error: "Failed to load calendar stats",
    };
  }
}
