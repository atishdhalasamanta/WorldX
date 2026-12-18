import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalizeTimezone, isValidTimezone, getDetectedTimezone } from "@/lib/timezone";

export interface ResolvedTimezone {
  timezone: string;
  source: "profile" | "browser" | "fallback";
  persisted: boolean;
}

/**
 * Centralized server-side timezone resolver.
 *
 * Priority:
 * 1. Authenticated user's saved profile timezone (from Supabase profiles or admin_profiles)
 * 2. Browser/device IANA timezone (from forwarded header)
 * 3. UTC fallback
 *
 * For Clerk-authenticated users, this queries the `profiles` table.
 * For Supabase Auth users (admins), this queries the `admin_profiles` table
 * (joined through `admin_accounts` which holds the `supabase_user_id`).
 */
export async function getUserTimezone(options?: {
  clerkUserId?: string;
  supabaseUserId?: string;
  browserTimezone?: string;
}): Promise<ResolvedTimezone> {
  const fallback = "UTC";
  const browserTz = options?.browserTimezone || getDetectedTimezone();
  const safeBrowserTz = isValidTimezone(browserTz) ? normalizeTimezone(browserTz) : fallback;

  // 1. Try Clerk user's profile timezone
  if (options?.clerkUserId) {
    try {
      const { data: profile, error } = await supabaseAdmin
        .from("profiles")
        .select("timezone")
        .eq("clerk_user_id", options.clerkUserId)
        .not("timezone", "is", null)
        .maybeSingle();

      if (!error && profile?.timezone && isValidTimezone(profile.timezone)) {
        const tz = normalizeTimezone(profile.timezone);
        return { timezone: tz, source: "profile", persisted: true };
      }
    } catch {
      // ignore
    }
  }

  // 2. Try Supabase Auth admin's admin_profiles timezone.
  //    admin_profiles.admin_id -> admin_accounts.id -> admin_accounts.supabase_user_id
  if (options?.supabaseUserId) {
    try {
      // First find the admin_accounts row by supabase_user_id
      const { data: adminAccount } = await supabaseAdmin
        .from("admin_accounts")
        .select("id")
        .eq("supabase_user_id", options.supabaseUserId)
        .maybeSingle();

      if (adminAccount?.id) {
        const { data: adminProfile, error } = await supabaseAdmin
          .from("admin_profiles")
          .select("timezone")
          .eq("admin_id", adminAccount.id)
          .not("timezone", "is", null)
          .maybeSingle();

        if (!error && adminProfile?.timezone && isValidTimezone(adminProfile.timezone)) {
          const tz = normalizeTimezone(adminProfile.timezone);
          return { timezone: tz, source: "profile", persisted: true };
        }
      }
    } catch {
      // ignore
    }
  }

  // 3. Fall back to browser timezone
  return { timezone: safeBrowserTz, source: "browser", persisted: false };
}

/**
 * Persists a timezone to the user's profile.
 * For Clerk users: updates `profiles` table (matched by clerk_user_id).
 * For Supabase Auth users: updates `admin_profiles` table (matched via admin_accounts.supabase_user_id).
 */
export async function updateUserTimezone(
  userId: string,
  timezone: string,
  options?: { clerkUserId?: boolean }
): Promise<{ success: boolean; error?: string }> {
  const safeTimezone = normalizeTimezone(timezone);

  if (!isValidTimezone(safeTimezone)) {
    return { success: false, error: "Invalid timezone" };
  }

  try {
    if (options?.clerkUserId) {
      const { error } = await supabaseAdmin
        .from("profiles")
        .update({ timezone: safeTimezone })
        .eq("clerk_user_id", userId);

      if (error) {
        return { success: false, error: error.message };
      }
    } else {
      // For Supabase Auth users, find the admin_accounts row by supabase_user_id,
      // then update admin_profiles via admin_id.
      const { data: adminAccount } = await supabaseAdmin
        .from("admin_accounts")
        .select("id")
        .eq("supabase_user_id", userId)
        .maybeSingle();

      if (!adminAccount?.id) {
        return { success: false, error: "Admin account not found" };
      }

      const { error } = await supabaseAdmin
        .from("admin_profiles")
        .update({ timezone: safeTimezone })
        .eq("admin_id", adminAccount.id);

      if (error) {
        return { success: false, error: error.message };
      }
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update timezone";
    return { success: false, error: message };
  }
}
