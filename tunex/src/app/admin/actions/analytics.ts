"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { logSupabaseError } from "@/lib/supabase/error-handler";
import { getListeningAnalytics, type AnalyticsSummary } from "@/lib/services/analytics";

export async function getPlatformAnalyticsOverview(timeRange: string = "7d"): Promise<AnalyticsSummary> {
  return await getListeningAnalytics(timeRange);
}

export async function getAnalyticsStreams(timeRange: string): Promise<{ date: string; streams: number }[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("history")
      .select("played_at")
      .order("played_at", { ascending: true });

    if (error || !data || data.length === 0) {
      return [];
    }

    const days =
      timeRange === "7d"
        ? 7
        : timeRange === "30d"
          ? 30
          : timeRange === "6m"
            ? 6
            : 12;
    const result: { date: string; streams: number }[] = [];
    const now = new Date();

    if (timeRange === "6m" || timeRange === "1y") {
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const prefix = d.toISOString().slice(0, 7);
        const count = data.filter((s) => s.played_at.startsWith(prefix)).length;
        result.push({
          date: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
          streams: count,
        });
      }
    } else {
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const prefix = d.toISOString().split("T")[0];
        const count = data.filter((s) => s.played_at.startsWith(prefix)).length;
        result.push({
          date: d.toLocaleDateString("en-US", { weekday: "short" }),
          streams: count,
        });
      }
    }

    return result;
  } catch (error) {
    logSupabaseError({
      table: "history",
      operation: "getAnalyticsStreams",
      query: "select played_at from history order by played_at asc",
      error,
    });
    return [];
  }
}

export async function getAnalyticsTopSongs(): Promise<{ title: string; artist: string; plays: number }[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("title, artist, plays")
      .eq("published", true)
      .is("deleted_at", null)
      .order("plays", { ascending: false })
      .limit(5);

    if (error || !data || data.length === 0) {
      return [];
    }

    return data.map((song) => ({
      title: song.title,
      artist: song.artist,
      plays: song.plays || 0,
    }));
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "getAnalyticsTopSongs",
      query: "select title, artist, plays where published=true order by plays desc limit 5",
      error,
    });
    return [];
  }
}

export async function getAnalyticsTopArtists(): Promise<{ name: string; plays: number }[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .select("name, plays")
      .eq("published", true)
      .is("deleted_at", null)
      .order("plays", { ascending: false })
      .limit(5);

    if (error || !data || data.length === 0) {
      return [];
    }

    return data.map((artist) => ({
      name: artist.name,
      plays: artist.plays || 0,
    }));
  } catch (error) {
    logSupabaseError({
      table: "artists",
      operation: "getAnalyticsTopArtists",
      query: "select name, plays where published=true order by plays desc limit 5",
      error,
    });
    return [];
  }
}

export async function getAnalyticsDeviceStats(): Promise<{ device: string; count: number }[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("login_activity")
      .select("device_type");

    if (error || !data || data.length === 0) {
      return [];
    }

    const counts: Record<string, number> = {};
    data.forEach((row: Record<string, unknown>) => {
      const device = (row.device_type as string | undefined)?.toLowerCase() || "other";
      if (device.includes("mobile") || device.includes("phone")) counts["Mobile"] = (counts["Mobile"] || 0) + 1;
      else if (device.includes("tablet")) counts["Tablet"] = (counts["Tablet"] || 0) + 1;
      else counts["Desktop"] = (counts["Desktop"] || 0) + 1;
    });

    if (Object.keys(counts).length === 0) return [];

    return Object.entries(counts).map(([device, count]) => ({ device, count }));
  } catch (error) {
    logSupabaseError({
      table: "login_activity",
      operation: "getAnalyticsDeviceStats",
      query: "select device_type from login_activity",
      error,
    });
    return [];
  }
}

export async function getAnalyticsCountries(): Promise<{ country: string; count: number }[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("login_activity")
      .select("country")
      .not("country", "is", null);

    if (error || !data || data.length === 0) {
      return [];
    }

    const counts: Record<string, number> = {};
    data.forEach((row: Record<string, unknown>) => {
      const country = (row.country as string | undefined) || "Unknown";
      counts[country] = (counts[country] || 0) + 1;
    });

    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return sorted.map(([country, count]) => ({ country, count }));
  } catch (error) {
    logSupabaseError({
      table: "login_activity",
      operation: "getAnalyticsCountries",
      query: "select country from login_activity where country is not null",
      error,
    });
    return [];
  }
}

export async function getAnalyticsActiveUsers(limit: number): Promise<{ name: string; email: string; avatar: string; streams: number }[]> {
  try {
     const { data, error } = await supabaseAdmin
       .from("profiles")
       .select("full_name, email, avatar_url, is_online, last_seen")
       .not("clerk_user_id", "is", null)
       .eq("is_online", true)
       .order("last_seen", { ascending: false })
       .limit(limit);

    if (error || !data || data.length === 0) {
      if (error) {
        logSupabaseError({
          table: "profiles",
          operation: "getAnalyticsActiveUsers",
          query: `select full_name, email, avatar_url, is_online, last_seen where is_online=true order by last_seen desc limit ${limit}`,
          error,
        });
      }
      return [];
    }

    return data.map((user: Record<string, unknown>) => ({
      name: (user.full_name as string | undefined) || "Unknown",
      email: (user.email as string | undefined) || "",
      avatar: (user.avatar_url as string | undefined) || "",
      streams: 0,
    }));
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "getAnalyticsActiveUsers",
      query: `select full_name, email, avatar_url, is_online, last_seen where is_online=true order by last_seen desc limit ${limit}`,
      error,
    });
    return [];
  }
}
