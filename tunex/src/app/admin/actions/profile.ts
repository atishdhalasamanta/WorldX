"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";

export interface AdminProfileData {
  id: string;
  admin_id: string;
  username: string | null;
  phone: string | null;
  gender: string | null;
  date_of_birth: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  address: string | null;
  language: string;
  timezone: string;
  avatar_url: string | null;
  cover_url: string | null;
  bio: string | null;
  skills: string[] | null;
  experience: string | null;
  website: string | null;
  github: string | null;
  linkedin: string | null;
  instagram: string | null;
  twitter: string | null;
  facebook: string | null;
  youtube: string | null;
  threads: string | null;
  profile_completion: number;
  preferences: Record<string, unknown>;
  notification_settings: Record<string, unknown>;
  two_factor_enabled: boolean;
  secret_code_enabled: boolean;
  recovery_email: string | null;
  recovery_phone: string | null;
  last_password_change: string | null;
  failed_login_attempts: number;
  trusted_devices: unknown[];
  connected_accounts: Record<string, unknown>;
  login_count: number;
  last_login: string | null;
  last_active: string | null;
  verified: boolean;
  email_verified: boolean;
  phone_verified: boolean;
  is_online: boolean;
  created_at: string;
  updated_at: string;
  favorite_genres: string[] | null;
  music_profile_visibility: string;
}

export interface AdminAccountData {
  id: string;
  full_name: string;
  email: string;
  admin_code: string;
  role: string;
  status: string;
  account_status: string;
  supabase_user_id: string | null;
  last_login_at: string | null;
  secret_verified: boolean;
  first_login_completed: boolean;
  created_at: string;
}

export interface UpdateProfileInput {
  full_name?: string;
  username?: string;
  phone?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  address?: string | null;
  language?: string;
  timezone?: string;
  bio?: string | null;
  skills?: string[] | null;
  experience?: string | null;
  website?: string | null;
  github?: string | null;
  linkedin?: string | null;
  instagram?: string | null;
  twitter?: string | null;
  facebook?: string | null;
  youtube?: string | null;
  threads?: string | null;
  preferences?: Record<string, unknown>;
  notification_settings?: Record<string, unknown>;
  avatar_url?: string | null;
  cover_url?: string | null;
  favorite_genres?: string[] | null;
  music_profile_visibility?: string;
}

const PROTECTED_FIELDS = new Set([
  "id",
  "admin_id",
  "role",
  "status",
  "account_status",
  "supabase_user_id",
  "admin_code",
  "password_hash",
  "approval_token",
  "token_expiry",
  "approved",
  "rejected",
  "approved_at",
  "rejected_at",
  "created_at",
  "updated_at",
  "login_count",
  "failed_login_attempts",
  "last_password_change",
  "trusted_devices",
  "connected_accounts",
  "verified",
  "email_verified",
  "phone_verified",
  "is_online",
  "last_login",
  "last_active",
  "two_factor_enabled",
  "secret_code_enabled",
  "recovery_email",
  "recovery_phone",
  "profile_completion",
]);

export async function getAdminProfile(): Promise<{ profile: AdminProfileData; account: AdminAccountData } | null> {
  const admin = await getServerAdmin();
  if (!admin) return null;

  try {
    const { data: account, error: accountError } = await supabaseAdmin
      .from("admin_accounts")
      .select("id, full_name, email, admin_code, role, status, account_status, supabase_user_id, last_login_at, secret_verified, first_login_completed")
      .eq("id", admin.id)
      .single();

    if (accountError || !account) return null;

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("admin_profiles")
      .select("*")
      .eq("admin_id", admin.id)
      .maybeSingle();

    if (profileError) return null;

    const { getAdminPresence } = await import("@/lib/admin/presence");
    const presence = await getAdminPresence(admin.id, admin.supabase_user_id ?? undefined);

    if (!profile) {
      const { data: newProfile, error: createError } = await supabaseAdmin
        .from("admin_profiles")
        .upsert({
          admin_id: admin.id,
          username: account.full_name.toLowerCase().replace(/\s+/g, "_"),
          is_online: presence.isOnline,
          last_active: presence.lastSeen,
        })
        .select("*")
        .single();

      if (createError || !newProfile) return null;

      return {
        profile: {
          ...(newProfile as AdminProfileData),
          is_online: presence.isOnline,
          last_active: presence.lastSeen ?? (newProfile as AdminProfileData).last_active,
        },
        account: account as AdminAccountData,
      };
    }

    return {
      profile: {
        ...(profile as AdminProfileData),
        is_online: presence.isOnline,
        last_active: presence.lastSeen ?? (profile as AdminProfileData).last_active,
      },
      account: account as AdminAccountData,
    };
  } catch {
    return null;
  }
}

export async function updateAdminProfile(input: UpdateProfileInput): Promise<{ success: boolean; error?: string }> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthenticated" };
  }

  try {
    const accountUpdates: Record<string, unknown> = {};
    const profileUpdates: Record<string, unknown> = { updated_at: new Date().toISOString() };

    for (const [key, value] of Object.entries(input)) {
      if (key === "full_name") {
        accountUpdates.full_name = value;
      } else if (!PROTECTED_FIELDS.has(key)) {
        profileUpdates[key] = value;
      }
    }

    if (Object.keys(accountUpdates).length > 0) {
      const { error: accountError } = await supabaseAdmin
        .from("admin_accounts")
        .update(accountUpdates)
        .eq("id", admin.id);

      if (accountError) {
        return { success: false, error: accountError.message };
      }
    }

    if (Object.keys(profileUpdates).length > 1) {
      const { error: profileError } = await supabaseAdmin
        .from("admin_profiles")
        .update(profileUpdates)
        .eq("admin_id", admin.id);

      if (profileError) {
        return { success: false, error: profileError.message };
      }
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update profile";
    return { success: false, error: message };
  }
}

export async function getAdminFavoriteArtistIds(adminId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from("admin_favorite_artists")
    .select("artist_id")
    .eq("admin_id", adminId);

  if (error) {
    console.error("Failed to load favorite artists:", error);
    return [];
  }

  return (data ?? []).map((row: { artist_id: string }) => row.artist_id);
}

export async function getAdminFavoriteSongIds(adminId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from("admin_favorite_songs")
    .select("song_id")
    .eq("admin_id", adminId);

  if (error) {
    console.error("Failed to load favorite songs:", error);
    return [];
  }

  return (data ?? []).map((row: { song_id: string }) => row.song_id);
}

export async function setAdminFavoriteArtists(
  adminId: string,
  artistIds: string[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const uniqueIds = [...new Set(artistIds)];

    const { error: deleteError } = await supabaseAdmin
      .from("admin_favorite_artists")
      .delete()
      .eq("admin_id", adminId);

    if (deleteError) {
      return { success: false, error: deleteError.message };
    }

    if (uniqueIds.length > 0) {
      const rows = uniqueIds.map((artist_id) => ({ admin_id: adminId, artist_id }));
      const { error: insertError } = await supabaseAdmin
        .from("admin_favorite_artists")
        .insert(rows);

      if (insertError) {
        return { success: false, error: insertError.message };
      }
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update favorite artists";
    return { success: false, error: message };
  }
}

export async function setAdminFavoriteSongs(
  adminId: string,
  songIds: string[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const uniqueIds = [...new Set(songIds)];

    const { error: deleteError } = await supabaseAdmin
      .from("admin_favorite_songs")
      .delete()
      .eq("admin_id", adminId);

    if (deleteError) {
      return { success: false, error: deleteError.message };
    }

    if (uniqueIds.length > 0) {
      const rows = uniqueIds.map((song_id) => ({ admin_id: adminId, song_id }));
      const { error: insertError } = await supabaseAdmin
        .from("admin_favorite_songs")
        .insert(rows);

      if (insertError) {
        return { success: false, error: insertError.message };
      }
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update favorite songs";
    return { success: false, error: message };
  }
}

