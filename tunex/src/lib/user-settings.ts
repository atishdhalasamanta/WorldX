import "server-only";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export interface AppearancePreferences {
  accentPreset: string;
  playerTheme: string;
  miniPlayerStyle: string;
  lyricsTheme: string;
  layoutDensity: "comfortable" | "compact";
  dynamicAlbumBg: boolean;
  animatedBackgrounds: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  ambientGlow: boolean;
  fontSize: "normal" | "large" | "xlarge";
}

export interface NotificationPreferences {
  push: boolean;
  email: boolean;
  newReleases: boolean;
  playlistInvites: boolean;
  newFollowers: boolean;
  roomInvites: boolean;
}

export interface UserSettings {
  clerk_user_id: string;
  email: string;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  timezone: string;
  country: string | null;
  state: string | null;
  city: string | null;
  country_code: string | null;
  latitude: number | null;
  longitude: number | null;
  role: string;
  status: string;
  public_profile: boolean;
  show_activity: boolean;
  show_online_status: boolean;
  analytics_opt_out: boolean;
  preferred_moods: string[];
  preferred_genres: string[];
  preferred_languages: string[];
  notification_prefs: NotificationPreferences;
  appearance: AppearancePreferences;
}

export interface UpdateUserSettingsInput {
  timezone?: string;
  full_name?: string;
  username?: string;
  bio?: string;
  country?: string;
  state?: string;
  city?: string;
  country_code?: string;
  public_profile?: boolean;
  show_activity?: boolean;
  show_online_status?: boolean;
  analytics_opt_out?: boolean;
  preferred_moods?: string[];
  preferred_genres?: string[];
  preferred_languages?: string[];
  notification_prefs?: Partial<NotificationPreferences>;
  appearance?: Partial<AppearancePreferences>;
}

const DEFAULT_APPEARANCE: AppearancePreferences = {
  accentPreset: "cyber-indigo",
  playerTheme: "midnight-glass",
  miniPlayerStyle: "docked",
  lyricsTheme: "karaoke-glow",
  layoutDensity: "comfortable",
  dynamicAlbumBg: true,
  animatedBackgrounds: true,
  reducedMotion: false,
  highContrast: false,
  ambientGlow: true,
  fontSize: "normal",
};

const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  push: true,
  email: true,
  newReleases: true,
  playlistInvites: true,
  newFollowers: true,
  roomInvites: true,
};

export async function getCurrentUserSettings(): Promise<UserSettings | null> {
  const { userId } = await auth();
  if (!userId) return null;

  try {
    const [{ data, error }, clerkUser] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("clerk_user_id, email, full_name, username, avatar_url, image_url, timezone, country, city, role, status")
        .eq("clerk_user_id", userId)
        .maybeSingle(),
      (await clerkClient()).users.getUser(userId).catch(() => null),
    ]);

    const meta = (clerkUser?.privateMetadata?.tunexSettings as Record<string, unknown> | undefined) || {};

    if (error && !clerkUser) return null;

    const notifMeta = (meta.notification_prefs as Partial<NotificationPreferences> | undefined) || {};
    const appMeta = (meta.appearance as Partial<AppearancePreferences> | undefined) || {};

    return {
      clerk_user_id: (data?.clerk_user_id as string) || userId,
      email: (data?.email as string) || clerkUser?.emailAddresses?.[0]?.emailAddress || "",
      full_name: (data?.full_name as string | null) ?? clerkUser?.fullName ?? null,
      username: (data?.username as string | null) ?? clerkUser?.username ?? null,
      avatar_url: (data?.avatar_url as string | null) ?? (data?.image_url as string | null) ?? clerkUser?.imageUrl ?? null,
      bio: typeof meta.bio === "string" ? meta.bio : null,
      timezone: (data?.timezone as string) ?? "UTC",
      country: (data?.country as string | null) ?? null,
      state: typeof meta.state === "string" ? meta.state : null,
      city: (data?.city as string | null) ?? null,
      country_code: typeof meta.country_code === "string" ? meta.country_code : null,
      latitude: null,
      longitude: null,
      role: (data?.role as string) ?? "user",
      status: (data?.status as string) ?? "active",
      public_profile: typeof meta.public_profile === "boolean" ? meta.public_profile : false,
      show_activity: typeof meta.show_activity === "boolean" ? meta.show_activity : true,
      show_online_status: typeof meta.show_online_status === "boolean" ? meta.show_online_status : true,
      analytics_opt_out: typeof meta.analytics_opt_out === "boolean" ? meta.analytics_opt_out : false,
      preferred_moods: Array.isArray(meta.preferred_moods) ? (meta.preferred_moods as string[]) : [],
      preferred_genres: Array.isArray(meta.preferred_genres) ? (meta.preferred_genres as string[]) : [],
      preferred_languages: Array.isArray(meta.preferred_languages) ? (meta.preferred_languages as string[]) : [],
      notification_prefs: { ...DEFAULT_NOTIFICATIONS, ...notifMeta },
      appearance: { ...DEFAULT_APPEARANCE, ...appMeta },
    };
  } catch {
    return null;
  }
}

export async function updateCurrentUserSettings(
  input: UpdateUserSettingsInput
): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, error: "Unauthenticated" };
  }

  const profileUpdates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (input.full_name !== undefined) profileUpdates.full_name = input.full_name.trim().slice(0, 120);
  if (input.username !== undefined) profileUpdates.username = input.username.trim().slice(0, 60);
  if (input.timezone !== undefined) profileUpdates.timezone = input.timezone;
  if (input.country !== undefined) profileUpdates.country = input.country.trim().slice(0, 100);
  if (input.city !== undefined) profileUpdates.city = input.city.trim().slice(0, 100);

  try {
    // 1. Update guaranteed columns on profiles
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update(profileUpdates)
      .eq("clerk_user_id", userId);

    if (profileError) {
      console.warn("[user-settings] profiles update warning:", profileError.message);
    }

    // 2. Persist extended settings into Clerk privateMetadata (reliable across all environments)
    const client = await clerkClient();
    const clerkUser = await client.users.getUser(userId);
    const existingPrivate = (clerkUser.privateMetadata || {}) as Record<string, unknown>;
    const existingSettings = (existingPrivate.tunexSettings as Record<string, unknown> | undefined) || {};

    const nextSettings: Record<string, unknown> = {
      ...existingSettings,
    };

    if (input.bio !== undefined) nextSettings.bio = input.bio.trim().slice(0, 500);
    if (input.state !== undefined) nextSettings.state = input.state.trim().slice(0, 100);
    if (input.country_code !== undefined) nextSettings.country_code = input.country_code.trim().slice(0, 10);
    if (input.public_profile !== undefined) nextSettings.public_profile = Boolean(input.public_profile);
    if (input.show_activity !== undefined) nextSettings.show_activity = Boolean(input.show_activity);
    if (input.show_online_status !== undefined) nextSettings.show_online_status = Boolean(input.show_online_status);
    if (input.analytics_opt_out !== undefined) nextSettings.analytics_opt_out = Boolean(input.analytics_opt_out);
    if (input.preferred_moods !== undefined) nextSettings.preferred_moods = input.preferred_moods.slice(0, 12);
    if (input.preferred_genres !== undefined) nextSettings.preferred_genres = input.preferred_genres.slice(0, 20);
    if (input.preferred_languages !== undefined) nextSettings.preferred_languages = input.preferred_languages.slice(0, 20);
    if (input.notification_prefs !== undefined) {
      nextSettings.notification_prefs = {
        ...DEFAULT_NOTIFICATIONS,
        ...((existingSettings.notification_prefs as Record<string, unknown>) || {}),
        ...input.notification_prefs,
      };
    }
    if (input.appearance !== undefined) {
      nextSettings.appearance = {
        ...DEFAULT_APPEARANCE,
        ...((existingSettings.appearance as Record<string, unknown>) || {}),
        ...input.appearance,
      };
    }

    await client.users.updateUserMetadata(userId, {
      privateMetadata: {
        ...existingPrivate,
        tunexSettings: nextSettings,
      },
      publicMetadata: {
        ...((clerkUser.publicMetadata || {}) as Record<string, unknown>),
        publicProfile: nextSettings.public_profile ?? false,
        showActivity: nextSettings.show_activity ?? true,
        showOnlineStatus: nextSettings.show_online_status ?? true,
        bio: nextSettings.bio ?? "",
      },
    });

    // 3. Best-effort sync to extended Supabase tables if migration 3208 is applied
    if (input.appearance !== undefined) {
      const app = nextSettings.appearance as AppearancePreferences;
      await supabaseAdmin
        .from("user_appearance_settings")
        .upsert(
          {
            user_id: userId,
            accent_preset: app.accentPreset,
            player_theme: app.playerTheme,
            mini_player_style: app.miniPlayerStyle,
            lyrics_theme: app.lyricsTheme,
            layout_density: app.layoutDensity,
            dynamic_album_bg: app.dynamicAlbumBg,
            animated_backgrounds: app.animatedBackgrounds,
            reduced_motion: app.reducedMotion,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        )
        .then(() => {});
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update settings";
    return { success: false, error: message };
  }
}
