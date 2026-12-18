// ============================================================================
// TuneX Premium Download Configuration
// ============================================================================
// Centralized configuration for download limits and premium entitlements
// ============================================================================

export const DOWNLOAD_LIMITS = {
  FREE_MONTHLY_DOWNLOADS: 10,
  FREE_DAILY_DOWNLOADS: 3,
  PREMIUM_DOWNLOADS: Infinity, // Unlimited for premium users
} as const;

export const PREMIUM_FEATURES = {
  UNLIMITED_DOWNLOADS: true,
  HIGH_QUALITY_AUDIO: true,
  VIDEO_DOWNLOADS: true,
  AD_FREE: true,
  OFFLINE_ACCESS: true,
} as const;

export type PremiumStatus = "free" | "premium" | "premium_expired";

export interface PremiumEntitlement {
  isPremium: boolean;
  status: PremiumStatus;
  monthlyDownloadsRemaining: number;
  dailyDownloadsRemaining: number;
  canDownload: boolean;
  features: {
    UNLIMITED_DOWNLOADS: boolean;
    HIGH_QUALITY_AUDIO: boolean;
    VIDEO_DOWNLOADS: boolean;
    AD_FREE: boolean;
    OFFLINE_ACCESS: boolean;
  };
}
