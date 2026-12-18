"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { logSupabaseError, isMissingColumnError } from "@/lib/supabase/error-handler";
import type { DownloadRecord, DownloadStats, DownloadType } from "@/lib/downloads/types";
import { canUserDownload } from "@/lib/premium-entitlement";

export async function getUserDownloads(userId: string): Promise<DownloadRecord[]> {
  try {
    const { data, error } = await supabaseAdmin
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
        songs (
          id,
          title,
          artist,
          album,
          cover_url,
          duration,
          video_url,
          has_video
        )
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      logSupabaseError({
        table: "download_history",
        operation: "getUserDownloads",
        query: `select * where user_id = ${userId} order by created_at desc`,
        error,
      });
      if (isMissingColumnError(error)) {
        console.error("Missing column in download_history — ensure migration has been applied");
      }
      return [];
    }

    return (data || []).map((row: Record<string, unknown>) => ({
      id: row.id as string,
      user_id: row.user_id as string,
      song_id: row.song_id as string,
      download_type: row.download_type as DownloadRecord["download_type"],
      file_url: row.file_url as string | null,
      file_name: row.file_name as string | null,
      file_size: row.file_size as number | null,
      status: row.status as DownloadRecord["status"],
      created_at: row.created_at as string,
      songs: row.songs
        ? {
            id: (row.songs as Record<string, unknown>).id as string,
            title: (row.songs as Record<string, unknown>).title as string,
            artist: (row.songs as Record<string, unknown>).artist as string,
            album: (row.songs as Record<string, unknown>).album as string | null,
            cover_url: (row.songs as Record<string, unknown>).cover_url as string | null,
            duration: (row.songs as Record<string, unknown>).duration as number | null,
            video_url: (row.songs as Record<string, unknown>).video_url as string | null,
            has_video: (row.songs as Record<string, unknown>).has_video as boolean | null,
          }
        : undefined,
    }));
  } catch (error) {
    logSupabaseError({
      table: "download_history",
      operation: "getUserDownloads",
      query: `select * where user_id = ${userId}`,
      error,
    });
    return [];
  }
}

export async function getUserDownloadStats(userId: string): Promise<DownloadStats & { 
  monthlyDownloadsRemaining: number;
  dailyDownloadsRemaining: number;
  isPremium: boolean;
}> {
  try {
    const { checkPremiumEntitlement } = await import("@/lib/premium-entitlement");
    const entitlement = await checkPremiumEntitlement(userId);

    const [
      totalResult,
      completedResult,
      recentResult,
    ] = await Promise.all([
      supabaseAdmin
        .from("download_history")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId),

      supabaseAdmin
        .from("download_history")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("status", "completed"),

      supabaseAdmin
        .from("download_history")
        .select("created_at")
        .eq("user_id", userId)
        .eq("status", "completed")
        .order("created_at", { ascending: false })
        .limit(1),
    ]);

    return {
      totalDownloads: totalResult.count || 0,
      availableOffline: completedResult.count || 0,
      recentlyDownloaded: recentResult.data?.[0]?.created_at || null,
      monthlyDownloadsRemaining: entitlement.monthlyDownloadsRemaining,
      dailyDownloadsRemaining: entitlement.dailyDownloadsRemaining,
      isPremium: entitlement.isPremium,
    };
  } catch (error) {
    logSupabaseError({
      table: "download_history",
      operation: "getUserDownloadStats",
      query: `count queries for user_id = ${userId}`,
      error,
    });
    return {
      totalDownloads: 0,
      availableOffline: 0,
      recentlyDownloaded: null,
      monthlyDownloadsRemaining: 10,
      dailyDownloadsRemaining: 3,
      isPremium: false,
    };
  }
}

export async function recordDownload(
  userId: string,
  songId: string,
  downloadType: DownloadType = "audio",
  fileUrl?: string,
  fileName?: string,
  fileSize?: number
): Promise<{ success: boolean; error?: string }> {
  try {
    // Check entitlement before allowing download
    const entitlementCheck = await canUserDownload(userId, downloadType);
    
    if (!entitlementCheck.canDownload) {
      return {
        success: false,
        error: entitlementCheck.reason || "Download limit reached",
      };
    }

    const { error } = await supabaseAdmin
      .from("download_history")
      .insert({
        user_id: userId,
        song_id: songId,
        download_type: downloadType,
        file_url: fileUrl || null,
        file_name: fileName || null,
        file_size: fileSize || null,
        status: "completed",
      });

    if (error) {
      logSupabaseError({
        table: "download_history",
        operation: "recordDownload",
        query: `insert user_id=${userId}, song_id=${songId}, type=${downloadType}`,
        error,
      });
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "download_history",
      operation: "recordDownload",
      query: `insert user_id=${userId}, song_id=${songId}`,
      error,
    });
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to record download",
    };
  }
}

export async function removeDownload(userId: string, downloadId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabaseAdmin
      .from("download_history")
      .delete()
      .eq("id", downloadId)
      .eq("user_id", userId);

    if (error) {
      logSupabaseError({
        table: "download_history",
        operation: "removeDownload",
        query: `delete id=${downloadId} where user_id=${userId}`,
        error,
      });
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "download_history",
      operation: "removeDownload",
      query: `delete id=${downloadId}`,
      error,
    });
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to remove download",
    };
  }
}

export async function clearDownloadHistory(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabaseAdmin
      .from("download_history")
      .delete()
      .eq("user_id", userId);

    if (error) {
      logSupabaseError({
        table: "download_history",
        operation: "clearDownloadHistory",
        query: `delete all where user_id=${userId}`,
        error,
      });
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "download_history",
      operation: "clearDownloadHistory",
      query: `delete all where user_id=${userId}`,
      error,
    });
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to clear history",
    };
  }
}

export async function isSongDownloaded(userId: string, songId: string): Promise<boolean> {
  try {
    const { count, error } = await supabaseAdmin
      .from("download_history")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("song_id", songId)
      .eq("status", "completed");

    if (error) {
      logSupabaseError({
        table: "download_history",
        operation: "isSongDownloaded",
        query: `select count where user_id=${userId} and song_id=${songId}`,
        error,
      });
      return false;
    }

    return (count || 0) > 0;
  } catch {
    return false;
  }
}
