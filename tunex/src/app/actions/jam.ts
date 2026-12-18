"use server";

import getServerSupabaseClient from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createJam(userId: string) {
  const supabase = await getServerSupabaseClient();

  try {
    // Generate unique join code
    const { data: codeData, error: codeError } = await supabase
      .rpc("generate_jam_code");

    if (codeError) throw codeError;

    const joinCode = codeData;

    // Create jam session
    const { data: jamData, error: jamError } = await supabase
      .from("jam_sessions")
      .insert({
        host_user_id: userId,
        join_code: joinCode,
        status: "active",
        max_participants: 4,
      })
      .select()
      .single();

    if (jamError) throw jamError;

    // Add host as participant
    const { error: participantError } = await supabase
      .from("jam_participants")
      .insert({
        jam_id: jamData.id,
        user_id: userId,
        role: "host",
        is_active: true,
      });

    if (participantError) throw participantError;

    // Initialize playback state
    const { error: stateError } = await supabase
      .from("jam_playback_state")
      .insert({
        jam_id: jamData.id,
        position: 0,
        is_playing: false,
      });

    if (stateError) throw stateError;

    revalidatePath("/");
    return { success: true, jam: jamData, joinCode };
  } catch (error) {
    console.error("Error creating jam:", error);
    return { success: false, error: "Failed to create jam" };
  }
}

export async function joinJam(userId: string, joinCode: string) {
  const supabase = await getServerSupabaseClient();

  try {
    // Find jam by join code
    const { data: jamData, error: jamError } = await supabase
      .from("jam_sessions")
      .select("*")
      .eq("join_code", joinCode)
      .eq("status", "active")
      .single();

    if (jamError || !jamData) {
      return { success: false, error: "Invalid or inactive jam code" };
    }

    // Check if jam is full
    const { data: participants, error: countError } = await supabase
      .from("jam_participants")
      .select("id")
      .eq("jam_id", jamData.id)
      .eq("is_active", true);

    if (countError) throw countError;

    if (participants && participants.length >= jamData.max_participants) {
      return { success: false, error: "Jam is full" };
    }

    // Check if user is already a participant
    const { data: existingParticipant } = await supabase
      .from("jam_participants")
      .select("*")
      .eq("jam_id", jamData.id)
      .eq("user_id", userId)
      .single();

    if (existingParticipant) {
      // Reactivate if inactive
      if (!existingParticipant.is_active) {
        await supabase
          .from("jam_participants")
          .update({ is_active: true, last_seen_at: new Date().toISOString() })
          .eq("id", existingParticipant.id);
      }
      return { success: true, jam: jamData };
    }

    // Add user as participant
    const { error: participantError } = await supabase
      .from("jam_participants")
      .insert({
        jam_id: jamData.id,
        user_id: userId,
        role: "participant",
        is_active: true,
      });

    if (participantError) throw participantError;

    revalidatePath("/");
    return { success: true, jam: jamData };
  } catch (error) {
    console.error("Error joining jam:", error);
    return { success: false, error: "Failed to join jam" };
  }
}

export async function leaveJam(userId: string, jamId: string) {
  const supabase = await getServerSupabaseClient();

  try {
    const { error } = await supabase
      .from("jam_participants")
      .update({ is_active: false, last_seen_at: new Date().toISOString() })
      .eq("jam_id", jamId)
      .eq("user_id", userId);

    if (error) throw error;

    // If host is leaving and no other participants, end the jam
    const { data: jamData } = await supabase
      .from("jam_sessions")
      .select("*")
      .eq("id", jamId)
      .single();

    if (jamData?.host_user_id === userId) {
      const { data: remainingParticipants } = await supabase
        .from("jam_participants")
        .select("id")
        .eq("jam_id", jamId)
        .eq("is_active", true);

      if (!remainingParticipants || remainingParticipants.length === 0) {
        await endJam(jamId);
      }
    }

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error leaving jam:", error);
    return { success: false, error: "Failed to leave jam" };
  }
}

export async function endJam(jamId: string) {
  const supabase = await getServerSupabaseClient();

  try {
    const { error } = await supabase
      .from("jam_sessions")
      .update({ status: "ended" })
      .eq("id", jamId);

    if (error) throw error;

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error ending jam:", error);
    return { success: false, error: "Failed to end jam" };
  }
}

export async function addSongToJam(
  jamId: string,
  songId: string,
  userId: string
) {
  const supabase = await getServerSupabaseClient();

  try {
    // Get current max position
    const { data: queueData } = await supabase
      .from("jam_queue")
      .select("position")
      .eq("jam_id", jamId)
      .order("position", { ascending: false })
      .limit(1);

    const nextPosition = queueData && queueData.length > 0 
      ? queueData[0].position + 1 
      : 1;

    const { error } = await supabase
      .from("jam_queue")
      .insert({
        jam_id: jamId,
        song_id: songId,
        added_by: userId,
        position: nextPosition,
        status: "pending",
      });

    if (error) throw error;

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error adding song to jam:", error);
    return { success: false, error: "Failed to add song" };
  }
}

export async function removeSongFromJam(jamId: string, queueId: string, userId: string) {
  const supabase = await getServerSupabaseClient();

  try {
    // Check if user is host or added the song
    const { data: queueItem } = await supabase
      .from("jam_queue")
      .select("*")
      .eq("id", queueId)
      .single();

    if (!queueItem) {
      return { success: false, error: "Song not found" };
    }

    const { data: jamData } = await supabase
      .from("jam_sessions")
      .select("*")
      .eq("id", jamId)
      .single();

    const isHost = jamData?.host_user_id === userId;
    const isAddedByUser = queueItem.added_by === userId;

    if (!isHost && !isAddedByUser) {
      return { success: false, error: "Not authorized" };
    }

    const { error } = await supabase
      .from("jam_queue")
      .update({ status: "removed" })
      .eq("id", queueId);

    if (error) throw error;

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error removing song from jam:", error);
    return { success: false, error: "Failed to remove song" };
  }
}

export async function updateJamPlaybackState(
  jamId: string,
  currentSongId: string | null,
  position: number,
  isPlaying: boolean
) {
  const supabase = await getServerSupabaseClient();

  try {
    const { error } = await supabase
      .from("jam_playback_state")
      .upsert({
        jam_id: jamId,
        current_song_id: currentSongId,
        position,
        is_playing: isPlaying,
        updated_at: new Date().toISOString(),
      });

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error("Error updating jam playback state:", error);
    return { success: false, error: "Failed to update playback state" };
  }
}

export async function getJamDetails(jamId: string) {
  const supabase = await getServerSupabaseClient();

  try {
    const { data: jam, error: jamError } = await supabase
      .from("jam_sessions")
      .select(`
        *,
        jam_participants (
          id,
          user_id,
          role,
          is_active,
          joined_at
        ),
        jam_queue (
          id,
          song_id,
          added_by,
          position,
          status,
          songs (
            id,
            title,
            artist,
            cover_url
          )
        ),
        jam_playback_state (
          current_song_id,
          position,
          is_playing
        )
      `)
      .eq("id", jamId)
      .single();

    if (jamError) throw jamError;

    return { success: true, jam };
  } catch (error) {
    console.error("Error getting jam details:", error);
    return { success: false, error: "Failed to get jam details" };
  }
}
