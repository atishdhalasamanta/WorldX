"use server";

import getServerSupabaseClient from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import {
  registerServerDeviceSession,
  updateServerDeviceHeartbeat as updateHeartbeatServer,
  revokeServerDeviceSession,
} from "@/lib/auth/device-session";

export async function registerDeviceSession(
  userId: string,
  deviceName: string,
  deviceType: "desktop" | "mobile" | "tablet" | "other",
  platform: string,
  browser: string,
  sessionId: string
) {
  try {
    const { userId: clerkUserId } = await auth();
    if (clerkUserId) {
      await registerServerDeviceSession({
        sessionId,
        clerkUserId,
        deviceName,
        deviceType,
        platform,
        browser,
      });
    }

    const supabase = await getServerSupabaseClient();
    const { error } = await supabase.rpc("update_device_heartbeat", {
      p_session_id: sessionId,
      p_is_online: true,
      p_current_song_id: null,
      p_playback_position: 0,
      p_is_playing: false,
    });

    if (error) throw error;

    // Update device info if session exists
    const { error: updateError } = await supabase
      .from("device_sessions")
      .update({
        device_name: deviceName,
        device_type: deviceType,
        platform,
        browser,
        updated_at: new Date().toISOString(),
      })
      .eq("session_id", sessionId)
      .eq("user_id", userId);

    if (updateError) {
      // If update fails, session might not exist, insert new
      const { error: insertError } = await supabase
        .from("device_sessions")
        .insert({
          user_id: userId,
          device_name: deviceName,
          device_type: deviceType,
          platform,
          browser,
          session_id: sessionId,
          is_online: true,
        });

      if (insertError) throw insertError;
    }

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error registering device session:", error);
    return { success: false, error: "Failed to register device" };
  }
}

export async function renameDevice(sessionId: string, newName: string) {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  const supabase = await getServerSupabaseClient();

  try {
    const { error } = await supabase
      .from("device_sessions")
      .update({
        device_name: newName,
        updated_at: new Date().toISOString(),
      })
      .eq("session_id", sessionId)
      .eq("user_id", userId);

    if (error) throw error;

    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    console.error("Error renaming device:", error);
    return { success: false, error: "Failed to rename device" };
  }
}

export async function removeDevice(sessionId: string) {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  const supabase = await getServerSupabaseClient();

  try {
    const { error } = await supabase
      .from("device_sessions")
      .delete()
      .eq("session_id", sessionId)
      .eq("user_id", userId);

    if (error) throw error;

    await revokeServerDeviceSession(sessionId, userId);

    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    console.error("Error removing device:", error);
    return { success: false, error: "Failed to remove device" };
  }
}

export async function updateDeviceHeartbeat(
  sessionId: string,
  currentSongId: string | null,
  playbackPosition: number,
  isPlaying: boolean
) {
  try {
    const { userId: clerkUserId } = await auth();
    if (clerkUserId) {
      const serverRes = await updateHeartbeatServer(sessionId, clerkUserId, {
        currentSongId,
        playbackPosition,
        isPlaying,
      });
      if (serverRes.expired) {
        return { success: false, expired: true, error: "Session expired" };
      }
    }

    const supabase = await getServerSupabaseClient();
    const { error } = await supabase.rpc("update_device_heartbeat", {
      p_session_id: sessionId,
      p_is_online: true,
      p_current_song_id: currentSongId,
      p_playback_position: playbackPosition,
      p_is_playing: isPlaying,
    });

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error("Error updating device heartbeat:", error);
    return { success: false, error: "Failed to update heartbeat" };
  }
}

export async function markDeviceOffline(sessionId: string) {
  try {
    const { userId: clerkUserId } = await auth();
    if (clerkUserId) {
      await revokeServerDeviceSession(sessionId, clerkUserId);
    }

    const supabase = await getServerSupabaseClient();
    const { error } = await supabase.rpc("mark_device_offline", {
      p_session_id: sessionId,
    });

    if (error) throw error;

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error marking device offline:", error);
    return { success: false, error: "Failed to mark device offline" };
  }
}

export async function getUserDevices(userId: string) {
  const supabase = await getServerSupabaseClient();

  try {
    const { data: devices, error } = await supabase
      .from("device_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("last_seen_at", { ascending: false });

    if (error) throw error;

    return { success: true, devices };
  } catch (error) {
    console.error("Error getting user devices:", error);
    return { success: false, error: "Failed to get devices" };
  }
}

export async function transferPlaybackToDevice(
  sessionId: string,
  currentSongId: string | null,
  playbackPosition: number,
  isPlaying: boolean
) {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  const supabase = await getServerSupabaseClient();

  try {
    // Get user's Supabase ID
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    if (!profile) {
      return { success: false, error: "Profile not found" };
    }

    // Update target device state
    const { error } = await supabase
      .from("device_sessions")
      .update({
        current_song_id: currentSongId,
        playback_position: playbackPosition,
        is_playing: isPlaying,
        is_online: true,
        last_seen_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("session_id", sessionId)
      .eq("user_id", profile.id);

    if (error) throw error;

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error transferring playback:", error);
    return { success: false, error: "Failed to transfer playback" };
  }
}

export async function setCurrentDevice(sessionId: string) {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  const supabase = await getServerSupabaseClient();

  try {
    // Get user's Supabase ID
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    if (!profile) {
      return { success: false, error: "Profile not found" };
    }

    // Mark device as online and update last seen
    const { error } = await supabase
      .from("device_sessions")
      .update({
        is_online: true,
        last_seen_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("session_id", sessionId)
      .eq("user_id", profile.id);

    if (error) throw error;

    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    console.error("Error setting current device:", error);
    return { success: false, error: "Failed to set current device" };
  }
}

export async function disconnectDevice(sessionId: string) {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  const supabase = await getServerSupabaseClient();

  try {
    // Get user's Supabase ID
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    if (!profile) {
      return { success: false, error: "Profile not found" };
    }

    // Mark device as offline
    const { error } = await supabase
      .from("device_sessions")
      .update({
        is_online: false,
        is_playing: false,
        last_seen_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("session_id", sessionId)
      .eq("user_id", profile.id);

    if (error) throw error;

    await revokeServerDeviceSession(sessionId, userId);

    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    console.error("Error disconnecting device:", error);
    return { success: false, error: "Failed to disconnect device" };
  }
}
