"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { DOWNLOAD_LIMITS, type PremiumEntitlement, PremiumStatus } from "@/lib/premium-config";

/**
 * Check if a user has premium entitlement
 * This is a server-side function that should never be bypassed by client code
 */
export async function checkPremiumEntitlement(userId: string): Promise<PremiumEntitlement> {
  try {
    let isPremium = false;
    let status: PremiumStatus = "free";

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("is_premium, premium_since")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    if (profile?.is_premium) {
      isPremium = true;
      status = "premium";
    }

    // Get user's download count for current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const { count: monthlyCount } = await supabaseAdmin
      .from("download_history")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", startOfMonth.toISOString());

    // Get user's download count for today
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const { count: dailyCount } = await supabaseAdmin
      .from("download_history")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", startOfDay.toISOString());

    const monthlyDownloads = monthlyCount || 0;
    const dailyDownloads = dailyCount || 0;

    const monthlyRemaining = isPremium 
      ? DOWNLOAD_LIMITS.PREMIUM_DOWNLOADS 
      : Math.max(0, DOWNLOAD_LIMITS.FREE_MONTHLY_DOWNLOADS - monthlyDownloads);
    
    const dailyRemaining = isPremium
      ? DOWNLOAD_LIMITS.PREMIUM_DOWNLOADS
      : Math.max(0, DOWNLOAD_LIMITS.FREE_DAILY_DOWNLOADS - dailyDownloads);

    const canDownload = isPremium || (monthlyRemaining > 0 && dailyRemaining > 0);

    return {
      isPremium,
      status,
      monthlyDownloadsRemaining: monthlyRemaining,
      dailyDownloadsRemaining: dailyRemaining,
      canDownload,
      features: isPremium ? {
        UNLIMITED_DOWNLOADS: true,
        HIGH_QUALITY_AUDIO: true,
        VIDEO_DOWNLOADS: true,
        AD_FREE: true,
        OFFLINE_ACCESS: true,
      } : {
        UNLIMITED_DOWNLOADS: false,
        HIGH_QUALITY_AUDIO: false,
        VIDEO_DOWNLOADS: false,
        AD_FREE: false,
        OFFLINE_ACCESS: true, // Free users still get basic offline access
      },
    };
  } catch (error) {
    console.error("Error checking premium entitlement:", error);
    // Default to free user with limited access on error
    return {
      isPremium: false,
      status: "free",
      monthlyDownloadsRemaining: DOWNLOAD_LIMITS.FREE_MONTHLY_DOWNLOADS,
      dailyDownloadsRemaining: DOWNLOAD_LIMITS.FREE_DAILY_DOWNLOADS,
      canDownload: true,
      features: {
        UNLIMITED_DOWNLOADS: false,
        HIGH_QUALITY_AUDIO: false,
        VIDEO_DOWNLOADS: false,
        AD_FREE: false,
        OFFLINE_ACCESS: true,
      },
    };
  }
}

/**
 * Check if a user can download a specific song
 * This should be called before any download operation
 */
export async function canUserDownload(userId: string, downloadType: "audio" | "video" = "audio"): Promise<{ canDownload: boolean; reason?: string }> {
  const entitlement = await checkPremiumEntitlement(userId);

  if (!entitlement.canDownload) {
    return {
      canDownload: false,
      reason: "You have reached your download limit. Upgrade to Premium for unlimited downloads.",
    };
  }

  // Free users cannot download videos
  if (!entitlement.isPremium && downloadType === "video") {
    return {
      canDownload: false,
      reason: "Video downloads are only available for Premium users.",
    };
  }

  return { canDownload: true };
}
