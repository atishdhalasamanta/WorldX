"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { logSupabaseError, isMissingColumnError } from "@/lib/supabase/error-handler";
import type { AdminDownloadStats } from "@/lib/downloads/types";

export async function getAllDownloads(options: {
  search?: string;
  filter?: string;
  dateFilter?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  data: {
    id: string;
    user_id: string;
    song_id: string;
    download_type: string;
    file_url: string | null;
    file_name: string | null;
    file_size: number | null;
    status: string;
    created_at: string;
    profiles?: {
      full_name: string;
      email: string;
      clerk_user_id: string;
    } | null;
    songs?: {
      title: string;
      artist: string;
      album: string | null;
      cover_url: string | null;
      duration: number | null;
    } | null;
  }[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  try {
    const page = options.page || 1;
    const pageSize = options.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabaseAdmin
      .from("download_history")
      .select(`
        id,
        user_id,
        song_id,
        download_type,
        file_url,
        file_name,
        file_size,
        status,
        created_at,
        profiles (
          full_name,
          email,
          clerk_user_id
        ),
        songs (
          title,
          artist,
          album,
          cover_url,
          duration
        )
      `, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (options.search && options.search.trim()) {
      const search = options.search.trim();
      query = query.or(`profiles.full_name.ilike.%${search}%,profiles.email.ilike.%${search}%,songs.title.ilike.%${search}%,songs.artist.ilike.%${search}%`);
    }

    if (options.filter && options.filter !== "all") {
      if (options.filter === "audio") {
        query = query.eq("download_type", "audio");
      } else if (options.filter === "video") {
        query = query.eq("download_type", "video");
      }
    }

    if (options.dateFilter && options.dateFilter !== "all") {
      const now = new Date();
      let startDate: Date;

      switch (options.dateFilter) {
        case "today":
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case "week":
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case "month":
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        default:
          startDate = new Date(0);
      }

      query = query.gte("created_at", startDate.toISOString());
    }

    const { data, error, count } = await query;

    if (error) {
      logSupabaseError({
        table: "download_history",
        operation: "getAllDownloads",
        query: `select with filters: search=${options.search}, filter=${options.filter}, date=${options.dateFilter}`,
        error,
      });
      if (isMissingColumnError(error)) {
        console.error("Missing column in download_history — ensure migration has been applied");
      }
      return { data: [], total: 0, page, pageSize, totalPages: 0 };
    }

    const total = count || 0;
    const totalPages = Math.ceil(total / pageSize) || 1;

    const formatted = (data || []).map((row: Record<string, unknown>) => ({
      id: row.id as string,
      user_id: row.user_id as string,
      song_id: row.song_id as string,
      download_type: row.download_type as string,
      file_url: row.file_url as string | null,
      file_name: row.file_name as string | null,
      file_size: row.file_size as number | null,
      status: row.status as string,
      created_at: row.created_at as string,
      profiles: row.profiles
        ? {
            full_name: (row.profiles as Record<string, unknown>).full_name as string,
            email: (row.profiles as Record<string, unknown>).email as string,
            clerk_user_id: (row.profiles as Record<string, unknown>).clerk_user_id as string,
          }
        : null,
      songs: row.songs
        ? {
            title: (row.songs as Record<string, unknown>).title as string,
            artist: (row.songs as Record<string, unknown>).artist as string,
            album: (row.songs as Record<string, unknown>).album as string | null,
            cover_url: (row.songs as Record<string, unknown>).cover_url as string | null,
            duration: (row.songs as Record<string, unknown>).duration as number | null,
          }
        : null,
    }));

    return { data: formatted, total, page, pageSize, totalPages };
  } catch (error) {
    logSupabaseError({
      table: "download_history",
      operation: "getAllDownloads",
      query: `select with filters`,
      error,
    });
    return { data: [], total: 0, page: options.page || 1, pageSize: options.pageSize || 20, totalPages: 0 };
  }
}

export async function getAdminDownloadStats(): Promise<AdminDownloadStats> {
  try {
    const [
      totalResult,
      todayResult,
      weekResult,
      videoResult,
      mostDownloadedResult,
    ] = await Promise.all([
      supabaseAdmin
        .from("download_history")
        .select("*", { count: "exact", head: true }),

      supabaseAdmin
        .from("download_history")
        .select("*", { count: "exact", head: true })
        .gte("created_at", new Date(new Date().setHours(0, 0, 0, 0)).toISOString()),

      supabaseAdmin
        .from("download_history")
        .select("*", { count: "exact", head: true })
        .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),

      supabaseAdmin
        .from("download_history")
        .select("*", { count: "exact", head: true })
        .eq("download_type", "video"),

      supabaseAdmin
        .from("download_history")
        .select(`
          song_id,
          songs (
            title,
            artist
          )
        `)
        .eq("status", "completed"),
    ]);

    const songCounts = new Map<string, { title: string; artist: string; count: number }>();
    for (const row of (mostDownloadedResult.data || [])) {
      const songId = row.song_id as string;
      const song = row.songs as unknown as { title: string; artist: string } | null;
      const existing = songCounts.get(songId);
      if (existing) {
        existing.count += 1;
      } else if (song) {
        songCounts.set(songId, { title: song.title, artist: song.artist, count: 1 });
      }
    }

    const mostDownloaded = Array.from(songCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalDownloads: totalResult.count || 0,
      todayDownloads: todayResult.count || 0,
      weekDownloads: weekResult.count || 0,
      videoDownloads: videoResult.count || 0,
      mostDownloaded,
    };
  } catch (error) {
    logSupabaseError({
      table: "download_history",
      operation: "getAdminDownloadStats",
      query: "count queries for total, today, week, video, most downloaded",
      error,
    });
    return {
      totalDownloads: 0,
      todayDownloads: 0,
      weekDownloads: 0,
      videoDownloads: 0,
      mostDownloaded: [],
    };
  }
}

export async function getDownloadActivityForAdmin(options: {
  search?: string;
  filter?: string;
  dateFilter?: string;
  page?: number;
  pageSize?: number;
}) {
  return getAllDownloads(options);
}
