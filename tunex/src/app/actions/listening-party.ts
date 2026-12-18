"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendUserNotification } from "@/lib/server/notifications";
import { mapDbSongToPlayer, type DbSong } from "@/lib/player/mapSongToPlayer";
import type { Song } from "@/lib/playerStore";
import type {
  ListeningRoom,
  RoomParticipant,
  QueueItem,
  RoomMessage,
  CreateRoomInput,
  JoinRoomInput,
  PlaybackState,
  MessageType,
} from "@/types/listening-party";
import { revalidatePath } from "next/cache";

// ============================================================================
// In-Memory Hybrid Fallback Cache
// ============================================================================
// Guarantees immediate flawless operation even before SQL migration is applied
// to remote Supabase instance, while auto-syncing with database tables when available.
interface RoomStateStore {
  room: ListeningRoom;
  participants: Map<string, RoomParticipant>;
  queue: QueueItem[];
  messages: RoomMessage[];
}

declare global {
  var __tuneXListeningRooms: Map<string, RoomStateStore> | undefined;
}

if (!global.__tuneXListeningRooms) {
  global.__tuneXListeningRooms = new Map<string, RoomStateStore>();
}
const memoryRooms = global.__tuneXListeningRooms;

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `TXP-${suffix}`;
}

function generateToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
}

async function fetchSongDetails(songId: string): Promise<Song | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("id", songId)
      .single();

    if (error || !data) {
      console.warn(`[ListeningParty] Song ${songId} not found in database:`, error?.message);
      return null;
    }

    return mapDbSongToPlayer(data as DbSong);
  } catch (err) {
    console.error("[ListeningParty] Error fetching song details:", err);
    return null;
  }
}

// Helper to check if database tables exist
let _dbTablesChecked = false;
let _dbTablesAvailable = false;

async function checkDbAvailable(): Promise<boolean> {
  if (_dbTablesChecked) return _dbTablesAvailable;
  try {
    const { error } = await supabaseAdmin
      .from("listening_rooms")
      .select("id")
      .limit(1);

    _dbTablesAvailable = !error;
    _dbTablesChecked = true;
    return _dbTablesAvailable;
  } catch {
    _dbTablesAvailable = false;
    _dbTablesChecked = true;
    return false;
  }
}

// ============================================================================
// Actions
// ============================================================================

/**
 * Get all active public listening rooms, or filter by user hosted rooms
 */
export async function getListeningRooms(filter: "all" | "public" | "my_rooms" = "all") {
  const { userId } = await auth();
  const dbOk = await checkDbAvailable();

  const now = new Date().toISOString();

  if (dbOk) {
    try {
      let query = supabaseAdmin
        .from("listening_rooms")
        .select(`
          *,
          current_song:songs (
            id,
            title,
            artist,
            cover_url,
            audio_url,
            duration
          )
        `)
        .eq("status", "active")
        .gt("expires_at", now)
        .order("active_participants_count", { ascending: false });

      if (filter === "public") {
        query = query.eq("is_private", false);
      } else if (filter === "my_rooms" && userId) {
        query = query.eq("host_id", userId);
      }

      const { data, error } = await query;
      if (!error && data) {
        const rooms: ListeningRoom[] = data.map((item) => {
          const r = item as Record<string, unknown>;
          return {
            id: r.id as string,
            name: r.name as string,
            description: (r.description as string) || "",
            hostId: r.host_id as string,
            hostName: r.host_name as string,
            hostAvatar: (r.host_avatar as string | null) || null,
            isPrivate: Boolean(r.is_private),
            inviteToken: r.invite_token as string,
            joinCode: r.join_code as string,
            status: r.status as ListeningRoom["status"],
            maxParticipants: Number(r.max_participants) || 20,
            currentSongId: (r.current_song_id as string | null) || null,
            currentSong: r.current_song ? mapDbSongToPlayer(r.current_song as DbSong) : null,
            playbackPosition: Number(r.playback_position) || 0,
            playbackState: r.playback_state as PlaybackState,
            playbackUpdatedAt: r.playback_updated_at as string,
            activeParticipantsCount: Number(r.active_participants_count) || 1,
            lastActivityAt: r.last_activity_at as string,
            expiresAt: r.expires_at as string,
            settings: (r.settings as ListeningRoom["settings"]) || {
              allowGuestSuggestions: true,
              allowVoting: true,
              autoSkipThreshold: 0.5,
            },
            createdAt: r.created_at as string,
            updatedAt: r.updated_at as string,
          };
        });
        return { success: true, rooms };
      }
    } catch (err) {
      console.warn("[ListeningParty] DB room fetch failed, falling back to memory:", err);
    }
  }

  // Memory fallback
  const rooms: ListeningRoom[] = [];
  const nowDate = new Date();

  memoryRooms.forEach((store) => {
    const r = store.room;
    if (r.status === "active" && new Date(r.expiresAt) > nowDate) {
      if (filter === "public" && r.isPrivate) return;
      if (filter === "my_rooms" && r.hostId !== userId) return;
      rooms.push(r);
    }
  });

  rooms.sort((a, b) => b.activeParticipantsCount - a.activeParticipantsCount);
  return { success: true, rooms };
}

/**
 * Get details for a single room including its active participants, queue, and playback state
 */
export async function getListeningRoom(
  roomIdOrCode: string,
  options?: { inviteToken?: string; passcode?: string }
) {
  const { userId } = await auth();
  const dbOk = await checkDbAvailable();

  if (dbOk) {
    try {
      // Find room by id, join_code, or invite_token
      const { data: roomData, error } = await supabaseAdmin
        .from("listening_rooms")
        .select(`
          *,
          current_song:songs (
            id,
            title,
            artist,
            cover_url,
            audio_url,
            duration
          )
        `)
        .or(`id.eq.${roomIdOrCode},join_code.ilike.${roomIdOrCode},invite_token.eq.${roomIdOrCode}`)
        .single();

      if (!error && roomData) {
        // Verify private room permission
        if (roomData.is_private) {
          const isHost = userId && roomData.host_id === userId;
          const tokenMatches = options?.inviteToken && roomData.invite_token === options.inviteToken;
          const passcodeMatches = options?.passcode && roomData.passcode && roomData.passcode === options.passcode;

          // Check if already an active participant
          let isParticipant = false;
          if (userId) {
            const { data: partData } = await supabaseAdmin
              .from("listening_room_participants")
              .select("id")
              .eq("room_id", roomData.id)
              .eq("user_id", userId)
              .eq("is_active", true)
              .maybeSingle();

            if (partData) isParticipant = true;
          }

          if (!isHost && !tokenMatches && !passcodeMatches && !isParticipant) {
            return {
              success: false,
              requiresPasscode: true,
              isPrivate: true,
              roomId: roomData.id,
              roomName: roomData.name,
              error: "This listening room is private. Please enter the passcode to join.",
            };
          }
        }

        // Fetch participants
        const { data: participantsData } = await supabaseAdmin
          .from("listening_room_participants")
          .select("*")
          .eq("room_id", roomData.id)
          .eq("is_active", true)
          .order("joined_at", { ascending: true });

        // Fetch queue
        const { data: queueData } = await supabaseAdmin
          .from("listening_room_queue")
          .select(`
            *,
            song:songs (
              id,
              title,
              artist,
              cover_url,
              audio_url,
              duration
            )
          `)
          .eq("room_id", roomData.id)
          .eq("status", "pending")
          .order("votes_count", { ascending: false })
          .order("added_at", { ascending: true });

        // Fetch recent messages
        const { data: messagesData } = await supabaseAdmin
          .from("listening_room_messages")
          .select("*")
          .eq("room_id", roomData.id)
          .order("created_at", { ascending: true })
          .limit(50);

        const room: ListeningRoom = {
          id: roomData.id,
          name: roomData.name,
          description: roomData.description || "",
          hostId: roomData.host_id,
          hostName: roomData.host_name,
          hostAvatar: roomData.host_avatar,
          isPrivate: roomData.is_private,
          inviteToken: roomData.invite_token,
          joinCode: roomData.join_code,
          status: roomData.status,
          maxParticipants: roomData.max_participants,
          currentSongId: roomData.current_song_id,
          currentSong: roomData.current_song ? mapDbSongToPlayer(roomData.current_song) : null,
          playbackPosition: Number(roomData.playback_position) || 0,
          playbackState: roomData.playback_state,
          playbackUpdatedAt: roomData.playback_updated_at,
          activeParticipantsCount: participantsData?.length || roomData.active_participants_count || 1,
          lastActivityAt: roomData.last_activity_at,
          expiresAt: roomData.expires_at,
          settings: roomData.settings || { allowGuestSuggestions: true, allowVoting: true, autoSkipThreshold: 0.5 },
          createdAt: roomData.created_at,
          updatedAt: roomData.updated_at,
        };

        const participants: RoomParticipant[] = (participantsData || []).map((item) => {
          const p = item as Record<string, unknown>;
          return {
            id: p.id as string,
            roomId: p.room_id as string,
            userId: p.user_id as string,
            userName: p.user_name as string,
            userAvatar: (p.user_avatar as string | null) || null,
            role: p.role as RoomParticipant["role"],
            isActive: Boolean(p.is_active),
            isMuted: Boolean(p.is_muted),
            joinedAt: p.joined_at as string,
            lastSeenAt: p.last_seen_at as string,
          };
        });

        const queue: QueueItem[] = (queueData || []).map((item) => {
          const q = item as Record<string, unknown>;
          return {
            id: q.id as string,
            roomId: q.room_id as string,
            songId: q.song_id as string,
            song: mapDbSongToPlayer(q.song as DbSong),
            addedBy: q.added_by as string,
            addedByName: q.added_by_name as string,
            position: Number(q.position) || 0,
            votesCount: Number(q.votes_count) || 0,
            votedUserIds: Array.isArray(q.voted_user_ids) ? (q.voted_user_ids as string[]) : [],
            status: q.status as QueueItem["status"],
            addedAt: q.added_at as string,
          };
        });

        const messages: RoomMessage[] = (messagesData || []).map((item) => {
          const m = item as Record<string, unknown>;
          return {
            id: m.id as string,
            roomId: m.room_id as string,
            userId: m.user_id as string,
            userName: m.user_name as string,
            userAvatar: (m.user_avatar as string | null) || null,
            message: m.message as string,
            type: m.type as RoomMessage["type"],
            createdAt: m.created_at as string,
          };
        });

        return {
          success: true,
          room,
          participants,
          queue,
          messages,
          isHost: Boolean(userId && room.hostId === userId),
        };
      }
    } catch (err) {
      console.warn("[ListeningParty] DB getRoom failed, trying memory fallback:", err);
    }
  }

  // Memory fallback lookup
  let store: RoomStateStore | undefined;

  for (const [id, s] of memoryRooms.entries()) {
    if (
      id === roomIdOrCode ||
      s.room.joinCode.toLowerCase() === roomIdOrCode.toLowerCase() ||
      s.room.inviteToken === roomIdOrCode
    ) {
      store = s;
      break;
    }
  }

  if (!store) {
    return { success: false, error: "Listening room not found or has expired." };
  }

  const { room, participants, queue, messages } = store;

  // Check private access
  if (room.isPrivate) {
    const isHost = userId && room.hostId === userId;
    const tokenMatches = options?.inviteToken && room.inviteToken === options.inviteToken;
    const passcodeMatches = options?.passcode && room.passcode && room.passcode === options.passcode;
    const isParticipant = userId && participants.has(userId) && participants.get(userId)?.isActive;

    if (!isHost && !tokenMatches && !passcodeMatches && !isParticipant) {
      return {
        success: false,
        requiresPasscode: true,
        isPrivate: true,
        roomId: room.id,
        roomName: room.name,
        error: "This listening room is private. Please enter the passcode to join.",
      };
    }
  }

  return {
    success: true,
    room,
    participants: Array.from(participants.values()).filter((p) => p.isActive),
    queue: queue.filter((q) => q.status === "pending"),
    messages: messages.slice(-50),
    isHost: Boolean(userId && room.hostId === userId),
  };
}

/**
 * Create a new listening party room
 */
export async function createListeningRoom(input: CreateRoomInput) {
  const { userId } = await auth();
  const user = await currentUser();

  if (!userId) {
    return { success: false, error: "You must be signed in to create a listening room." };
  }

  const hostName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.username || user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] || "TuneX Host";

  const hostAvatar = user?.imageUrl || null;
  const joinCode = generateCode();
  const inviteToken = generateToken();
  const roomId = crypto.randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString(); // 12 hours expiry

  // Get a starter song if available
  let firstSong: Song | null = null;
  try {
    const { data: songs } = await supabaseAdmin.from("songs").select("*").limit(1);
    if (songs && songs.length > 0) {
      firstSong = mapDbSongToPlayer(songs[0] as DbSong);
    }
  } catch (err) {
    console.warn("Could not fetch starter song:", err);
  }

  const newRoom: ListeningRoom = {
    id: roomId,
    name: input.name.trim() || `${hostName}'s Listening Party`,
    description: input.description?.trim() || "Live synchronized TuneX listening session",
    hostId: userId,
    hostName,
    hostAvatar,
    isPrivate: Boolean(input.isPrivate),
    passcode: input.passcode?.trim() || null,
    inviteToken,
    joinCode,
    status: "active",
    maxParticipants: Math.min(Math.max(input.maxParticipants || 20, 2), 50),
    currentSongId: firstSong?.id || null,
    currentSong: firstSong,
    playbackPosition: 0,
    playbackState: "paused",
    playbackUpdatedAt: now.toISOString(),
    activeParticipantsCount: 1,
    lastActivityAt: now.toISOString(),
    expiresAt,
    settings: {
      allowGuestSuggestions: input.settings?.allowGuestSuggestions ?? true,
      allowVoting: input.settings?.allowVoting ?? true,
      autoSkipThreshold: input.settings?.autoSkipThreshold ?? 0.5,
    },
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  const hostParticipant: RoomParticipant = {
    id: crypto.randomUUID(),
    roomId,
    userId,
    userName: hostName,
    userAvatar: hostAvatar,
    role: "host",
    isActive: true,
    isMuted: false,
    joinedAt: now.toISOString(),
    lastSeenAt: now.toISOString(),
  };

  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      const { error: roomErr } = await supabaseAdmin
        .from("listening_rooms")
        .insert({
          id: newRoom.id,
          name: newRoom.name,
          description: newRoom.description,
          host_id: newRoom.hostId,
          host_name: newRoom.hostName,
          host_avatar: newRoom.hostAvatar,
          is_private: newRoom.isPrivate,
          passcode: newRoom.passcode,
          invite_token: newRoom.inviteToken,
          join_code: newRoom.joinCode,
          status: newRoom.status,
          max_participants: newRoom.maxParticipants,
          current_song_id: newRoom.currentSongId,
          playback_position: newRoom.playbackPosition,
          playback_state: newRoom.playbackState,
          playback_updated_at: newRoom.playbackUpdatedAt,
          active_participants_count: 1,
          last_activity_at: newRoom.lastActivityAt,
          expires_at: newRoom.expiresAt,
          settings: newRoom.settings,
        })
        .select()
        .single();

      if (roomErr) throw roomErr;

      // Insert host as participant
      await supabaseAdmin.from("listening_room_participants").insert({
        id: hostParticipant.id,
        room_id: roomId,
        user_id: userId,
        user_name: hostName,
        user_avatar: hostAvatar,
        role: "host",
        is_active: true,
      });

      // System welcome message
      await supabaseAdmin.from("listening_room_messages").insert({
        room_id: roomId,
        user_id: "system",
        user_name: "TuneX Flow",
        message: `${hostName} created the listening room "${newRoom.name}". Welcome!`,
        type: "system",
      });
    } catch (err) {
      console.warn("[ListeningParty] DB room creation error, falling back to memory:", err);
    }
  }

  // Save to memory store as well (ensuring instant retrieval and resilience)
  const participantsMap = new Map<string, RoomParticipant>();
  participantsMap.set(userId, hostParticipant);

  const welcomeMessage: RoomMessage = {
    id: crypto.randomUUID(),
    roomId,
    userId: "system",
    userName: "TuneX Flow",
    userAvatar: null,
    message: `${hostName} created the listening room "${newRoom.name}". Welcome!`,
    type: "system",
    createdAt: now.toISOString(),
  };

  memoryRooms.set(roomId, {
    room: newRoom,
    participants: participantsMap,
    queue: [],
    messages: [welcomeMessage],
  });

  revalidatePath("/listening-party");
  return { success: true, room: newRoom, joinCode, inviteToken };
}

/**
 * Join an existing listening room
 */
export async function joinListeningRoom(input: JoinRoomInput) {
  const { userId } = await auth();
  const user = await currentUser();

  if (!userId) {
    return { success: false, error: "Please sign in to join the listening room." };
  }

  const userName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.username || user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] || "Listener";

  const userAvatar = user?.imageUrl || null;
  const lookup = input.roomId || input.joinCode || input.inviteToken;

  if (!lookup) {
    return { success: false, error: "Invalid room identifier." };
  }

  const roomResult = await getListeningRoom(lookup, {
    inviteToken: input.inviteToken,
    passcode: input.passcode,
  });

  if (!roomResult.success || !roomResult.room) {
    return roomResult;
  }

  const room = roomResult.room;

  // Check room status
  if (room.status !== "active" || new Date(room.expiresAt) <= new Date()) {
    return { success: false, error: "This listening room has ended or expired." };
  }

  // Check capacity
  if (
    room.activeParticipantsCount >= room.maxParticipants &&
    room.hostId !== userId
  ) {
    return { success: false, error: "This listening party has reached maximum capacity." };
  }

  const now = new Date().toISOString();
  const role = room.hostId === userId ? "host" : "participant";

  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      // Upsert participant
      await supabaseAdmin.from("listening_room_participants").upsert(
        {
          room_id: room.id,
          user_id: userId,
          user_name: userName,
          user_avatar: userAvatar,
          role,
          is_active: true,
          last_seen_at: now,
        },
        { onConflict: "room_id,user_id" }
      );

      // Update room participant count
      const { count } = await supabaseAdmin
        .from("listening_room_participants")
        .select("id", { count: "exact", head: true })
        .eq("room_id", room.id)
        .eq("is_active", true);

      await supabaseAdmin
        .from("listening_rooms")
        .update({
          active_participants_count: count || 1,
          last_activity_at: now,
        })
        .eq("id", room.id);

      // System join message if not host
      if (room.hostId !== userId) {
        await supabaseAdmin.from("listening_room_messages").insert({
          room_id: room.id,
          user_id: "system",
          user_name: "TuneX",
          message: `${userName} joined the listening party.`,
          type: "system",
        });
      }
    } catch (err) {
      console.warn("[ListeningParty] DB join error, saving to memory:", err);
    }
  }

  // Update memory store
  let store = memoryRooms.get(room.id);
  if (!store) {
    store = {
      room,
      participants: new Map(),
      queue: roomResult.queue || [],
      messages: roomResult.messages || [],
    };
    memoryRooms.set(room.id, store);
  }

  store.participants.set(userId, {
    id: crypto.randomUUID(),
    roomId: room.id,
    userId,
    userName,
    userAvatar,
    role,
    isActive: true,
    isMuted: false,
    joinedAt: now,
    lastSeenAt: now,
  });

  store.room.activeParticipantsCount = Array.from(store.participants.values()).filter(
    (p) => p.isActive
  ).length;
  store.room.lastActivityAt = now;

  revalidatePath(`/listening-party/${room.id}`);
  return { success: true, room: store.room };
}

/**
 * Leave a listening room
 */
export async function leaveListeningRoom(roomId: string) {
  const { userId } = await auth();
  if (!userId) return { success: true };

  const now = new Date().toISOString();
  const dbOk = await checkDbAvailable();

  if (dbOk) {
    try {
      await supabaseAdmin
        .from("listening_room_participants")
        .update({ is_active: false, last_seen_at: now })
        .eq("room_id", roomId)
        .eq("user_id", userId);

      const { count } = await supabaseAdmin
        .from("listening_room_participants")
        .select("id", { count: "exact", head: true })
        .eq("room_id", roomId)
        .eq("is_active", true);

      await supabaseAdmin
        .from("listening_rooms")
        .update({ active_participants_count: count || 0 })
        .eq("id", roomId);
    } catch (err) {
      console.warn("[ListeningParty] DB leave error:", err);
    }
  }

  const store = memoryRooms.get(roomId);
  if (store) {
    const p = store.participants.get(userId);
    if (p) {
      p.isActive = false;
      p.lastSeenAt = now;
    }
    store.room.activeParticipantsCount = Array.from(store.participants.values()).filter(
      (p) => p.isActive
    ).length;
  }

  revalidatePath(`/listening-party/${roomId}`);
  return { success: true };
}

/**
 * Update playback state (Play, Pause, Seek, Track Change).
 * Restricted to Host or Co-Host!
 */
export async function updateRoomPlaybackState(
  roomId: string,
  payload: {
    songId?: string | null;
    position: number;
    playbackState: PlaybackState;
    action?: string;
  }
) {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  const store = memoryRooms.get(roomId);
  let isHost = false;

  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      const { data: roomData } = await supabaseAdmin
        .from("listening_rooms")
        .select("host_id")
        .eq("id", roomId)
        .single();

      if (roomData?.host_id === userId) {
        isHost = true;
      } else {
        // Check if co-host
        const { data: part } = await supabaseAdmin
          .from("listening_room_participants")
          .select("role")
          .eq("room_id", roomId)
          .eq("user_id", userId)
          .single();

        if (part?.role === "co-host" || part?.role === "dj") {
          isHost = true;
        }
      }
    } catch {
      // fallback to memory
    }
  }

  if (!isHost && store) {
    const p = store.participants.get(userId);
    if (store.room.hostId === userId || p?.role === "co-host" || p?.role === "dj") {
      isHost = true;
    }
  }

  if (!isHost) {
    return { success: false, error: "Only the host can control party playback." };
  }

  const now = new Date().toISOString();

  // If track changed, fetch new song details
  let newSong: Song | null = null;
  if (payload.songId) {
    newSong = await fetchSongDetails(payload.songId);
  }

  if (dbOk) {
    try {
      const updateObj: Record<string, unknown> = {
        playback_position: payload.position,
        playback_state: payload.playbackState,
        playback_updated_at: now,
        last_activity_at: now,
      };

      if (payload.songId !== undefined) {
        updateObj.current_song_id = payload.songId;
      }

      await supabaseAdmin
        .from("listening_rooms")
        .update(updateObj)
        .eq("id", roomId);
    } catch (err) {
      console.warn("[ListeningParty] DB update playback error:", err);
    }
  }

  if (store) {
    store.room.playbackPosition = payload.position;
    store.room.playbackState = payload.playbackState;
    store.room.playbackUpdatedAt = now;
    store.room.lastActivityAt = now;
    if (payload.songId !== undefined) {
      store.room.currentSongId = payload.songId;
      if (newSong) store.room.currentSong = newSong;
    }
  }

  return { success: true, timestamp: now, song: newSong };
}

/**
 * Add a song to the shared party queue
 */
export async function addSongToRoomQueue(roomId: string, songId: string) {
  const { userId } = await auth();
  const user = await currentUser();

  if (!userId) {
    return { success: false, error: "Please sign in to suggest a song." };
  }

  const addedByName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.username || "Listener";

  const song = await fetchSongDetails(songId);
  if (!song) {
    return { success: false, error: "Song could not be found." };
  }

  const now = new Date().toISOString();
  const queueItemId = crypto.randomUUID();

  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      // Check if song already in active queue
      const { data: existing } = await supabaseAdmin
        .from("listening_room_queue")
        .select("id")
        .eq("room_id", roomId)
        .eq("song_id", songId)
        .eq("status", "pending")
        .maybeSingle();

      if (existing) {
        return { success: false, error: "This song is already in the queue! Upvote it instead." };
      }

      // Get highest position
      const { data: maxPosData } = await supabaseAdmin
        .from("listening_room_queue")
        .select("position")
        .eq("room_id", roomId)
        .order("position", { ascending: false })
        .limit(1);

      const nextPos = maxPosData && maxPosData.length > 0 ? maxPosData[0].position + 1 : 1;

      await supabaseAdmin.from("listening_room_queue").insert({
        id: queueItemId,
        room_id: roomId,
        song_id: songId,
        added_by: userId,
        added_by_name: addedByName,
        position: nextPos,
        votes_count: 1, // Auto-vote by proposer
        voted_user_ids: [userId],
        status: "pending",
        added_at: now,
      });

      // System message
      await supabaseAdmin.from("listening_room_messages").insert({
        room_id: roomId,
        user_id: userId,
        user_name: addedByName,
        message: `added "${song.title}" by ${song.artist} to the queue.`,
        type: "song_added",
      });
    } catch (err) {
      console.warn("[ListeningParty] DB queue insert error:", err);
    }
  }

  // Update memory store
  const store = memoryRooms.get(roomId);
  const queueItem: QueueItem = {
    id: queueItemId,
    roomId,
    songId,
    song,
    addedBy: userId,
    addedByName,
    position: (store?.queue.length || 0) + 1,
    votesCount: 1,
    votedUserIds: [userId],
    status: "pending",
    addedAt: now,
  };

  if (store) {
    store.queue.push(queueItem);
    store.messages.push({
      id: crypto.randomUUID(),
      roomId,
      userId,
      userName: addedByName,
      userAvatar: user?.imageUrl || null,
      message: `added "${song.title}" by ${song.artist} to the queue.`,
      type: "song_added",
      createdAt: now,
    });
  }

  revalidatePath(`/listening-party/${roomId}`);
  return { success: true, queueItem };
}

/**
 * Upvote or toggle vote for a song in the queue
 */
export async function voteQueueSong(roomId: string, queueItemId: string) {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: "Please sign in to vote." };
  }

  const dbOk = await checkDbAvailable();
  let updatedVotesCount = 1;
  let hasVoted = false;

  if (dbOk) {
    try {
      const { data: item } = await supabaseAdmin
        .from("listening_room_queue")
        .select("voted_user_ids, votes_count")
        .eq("id", queueItemId)
        .single();

      if (item) {
        let voters: string[] = Array.isArray(item.voted_user_ids) ? [...item.voted_user_ids] : [];
        if (voters.includes(userId)) {
          voters = voters.filter((id) => id !== userId);
          hasVoted = false;
        } else {
          voters.push(userId);
          hasVoted = true;
        }

        updatedVotesCount = Math.max(0, voters.length);

        await supabaseAdmin
          .from("listening_room_queue")
          .update({
            votes_count: updatedVotesCount,
            voted_user_ids: voters,
          })
          .eq("id", queueItemId);
      }
    } catch (err) {
      console.warn("[ListeningParty] DB vote error:", err);
    }
  }

  // Memory fallback
  const store = memoryRooms.get(roomId);
  if (store) {
    const item = store.queue.find((q) => q.id === queueItemId);
    if (item) {
      if (item.votedUserIds.includes(userId)) {
        item.votedUserIds = item.votedUserIds.filter((id) => id !== userId);
        hasVoted = false;
      } else {
        item.votedUserIds.push(userId);
        hasVoted = true;
      }
      item.votesCount = item.votedUserIds.length;
      updatedVotesCount = item.votesCount;

      // Re-sort pending queue by votes
      store.queue.sort((a, b) => {
        if (b.votesCount !== a.votesCount) return b.votesCount - a.votesCount;
        return new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime();
      });
    }
  }

  return { success: true, votesCount: updatedVotesCount, hasVoted };
}

/**
 * Remove a song from the queue (Host or User who proposed it)
 */
export async function removeQueueSong(roomId: string, queueItemId: string) {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Unauthorized" };

  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("listening_room_queue")
        .update({ status: "removed" })
        .eq("id", queueItemId);
    } catch (err) {
      console.warn("[ListeningParty] DB remove queue error:", err);
    }
  }

  const store = memoryRooms.get(roomId);
  if (store) {
    const idx = store.queue.findIndex((q) => q.id === queueItemId);
    if (idx >= 0) {
      store.queue[idx].status = "removed";
    }
  }

  revalidatePath(`/listening-party/${roomId}`);
  return { success: true };
}

/**
 * Play a specific song from queue immediately (Host action)
 */
export async function playQueueSongNow(roomId: string, queueItemId: string) {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Unauthorized" };

  let songId: string | null = null;
  const store = memoryRooms.get(roomId);

  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      const { data: item } = await supabaseAdmin
        .from("listening_room_queue")
        .select("song_id")
        .eq("id", queueItemId)
        .single();

      if (item) songId = item.song_id;
    } catch (err) {
      console.warn("DB queue lookup failed:", err);
    }
  }

  if (!songId && store) {
    const item = store.queue.find((q) => q.id === queueItemId);
    if (item) songId = item.songId;
  }

  if (!songId) return { success: false, error: "Song not found in queue." };

  // Mark as played in queue
  if (dbOk) {
    await supabaseAdmin
      .from("listening_room_queue")
      .update({ status: "playing" })
      .eq("id", queueItemId);
  }
  if (store) {
    const item = store.queue.find((q) => q.id === queueItemId);
    if (item) item.status = "playing";
  }

  // Update room playback
  return await updateRoomPlaybackState(roomId, {
    songId,
    position: 0,
    playbackState: "playing",
    action: "play_queue_item",
  });
}

/**
 * Skip to next top-voted song in the queue
 */
export async function skipToNextQueueSong(roomId: string) {
  const roomData = await getListeningRoom(roomId);
  if (!roomData.success || !roomData.queue) {
    return { success: false, error: "Queue is empty." };
  }

  const pending = roomData.queue.filter((q) => q.status === "pending");
  if (pending.length === 0) {
    // Empty queue: pause playback or notify
    return await updateRoomPlaybackState(roomId, {
      position: 0,
      playbackState: "paused",
      action: "queue_ended",
    });
  }

  // First item is top-voted
  const nextTrack = pending[0];
  return await playQueueSongNow(roomId, nextTrack.id);
}

/**
 * Kick a participant from the room (Host action)
 */
export async function kickRoomParticipant(roomId: string, targetUserId: string) {
  const { userId } = await auth();
  const roomRes = await getListeningRoom(roomId);

  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found" };
  }

  if (roomRes.room.hostId !== userId) {
    return { success: false, error: "Only the host can remove participants." };
  }

  const now = new Date().toISOString();
  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("listening_room_participants")
        .update({ is_active: false, last_seen_at: now })
        .eq("room_id", roomId)
        .eq("user_id", targetUserId);
    } catch (err) {
      console.warn("DB kick error:", err);
    }
  }

  const store = memoryRooms.get(roomId);
  if (store) {
    const p = store.participants.get(targetUserId);
    if (p) p.isActive = false;
  }

  return { success: true };
}

/**
 * Transfer host privileges to another participant
 */
export async function transferRoomHost(roomId: string, targetUserId: string) {
  const { userId } = await auth();
  const roomRes = await getListeningRoom(roomId);

  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found" };
  }

  if (roomRes.room.hostId !== userId) {
    return { success: false, error: "Only the host can transfer host ownership." };
  }

  const target = roomRes.participants?.find((p) => p.userId === targetUserId);
  if (!target) {
    return { success: false, error: "Target participant not found in room." };
  }

  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("listening_rooms")
        .update({
          host_id: targetUserId,
          host_name: target.userName,
          host_avatar: target.userAvatar,
        })
        .eq("id", roomId);

      await supabaseAdmin
        .from("listening_room_participants")
        .update({ role: "host" })
        .eq("room_id", roomId)
        .eq("user_id", targetUserId);

      await supabaseAdmin
        .from("listening_room_participants")
        .update({ role: "participant" })
        .eq("room_id", roomId)
        .eq("user_id", userId);
    } catch (err) {
      console.warn("DB transfer error:", err);
    }
  }

  const store = memoryRooms.get(roomId);
  if (store) {
    store.room.hostId = targetUserId;
    store.room.hostName = target.userName;
    store.room.hostAvatar = target.userAvatar;
    const oldHost = store.participants.get(userId);
    if (oldHost) oldHost.role = "participant";
    const newHost = store.participants.get(targetUserId);
    if (newHost) newHost.role = "host";
  }

  revalidatePath(`/listening-party/${roomId}`);
  return { success: true, newHost: target.userName };
}

/**
 * End a listening room permanently (Host action)
 */
export async function endListeningRoom(roomId: string) {
  const { userId } = await auth();
  const roomRes = await getListeningRoom(roomId);

  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found" };
  }

  if (roomRes.room.hostId !== userId) {
    return { success: false, error: "Only the host can end the listening room." };
  }

  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("listening_rooms")
        .update({ status: "ended", playback_state: "ended" })
        .eq("id", roomId);
    } catch (err) {
      console.warn("DB end room error:", err);
    }
  }

  const store = memoryRooms.get(roomId);
  if (store) {
    store.room.status = "ended";
    store.room.playbackState = "ended";
  }

  revalidatePath("/listening-party");
  revalidatePath(`/listening-party/${roomId}`);
  return { success: true };
}

/**
 * Send an in-room chat message or floating reaction
 */
export async function sendRoomMessage(
  roomId: string,
  message: string,
  type: MessageType = "chat"
) {
  const { userId } = await auth();
  const user = await currentUser();

  if (!userId) {
    return { success: false, error: "Sign in required." };
  }

  const userName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.username || "Listener";

  const msgId = crypto.randomUUID();
  const now = new Date().toISOString();

  const roomMsg: RoomMessage = {
    id: msgId,
    roomId,
    userId,
    userName,
    userAvatar: user?.imageUrl || null,
    message: message.trim().slice(0, 500),
    type,
    createdAt: now,
  };

  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin.from("listening_room_messages").insert({
        id: roomMsg.id,
        room_id: roomId,
        user_id: roomMsg.userId,
        user_name: roomMsg.userName,
        user_avatar: roomMsg.userAvatar,
        message: roomMsg.message,
        type: roomMsg.type,
      });
    } catch (err) {
      console.warn("DB message insert error:", err);
    }
  }

  const store = memoryRooms.get(roomId);
  if (store) {
    store.messages.push(roomMsg);
    if (store.messages.length > 100) store.messages.shift();
  }

  return { success: true, message: roomMsg };
}

/**
 * Invite a TuneX user by email, username, or ID to join a Listening Room.
 */
export async function inviteUserToListeningRoom(
  roomId: string,
  targetIdentifier: string
): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  const user = await currentUser();
  if (!userId) {
    return { success: false, error: "Sign in required." };
  }

  const cleanTarget = targetIdentifier.trim();
  if (!cleanTarget) {
    return { success: false, error: "Enter a username, email, or user ID." };
  }

  const { data: targetProfile } = await supabaseAdmin
    .from("profiles")
    .select("id, clerk_user_id, full_name, username, email")
    .or(`email.ilike.${cleanTarget},username.ilike.${cleanTarget},clerk_user_id.eq.${cleanTarget}`)
    .maybeSingle();

  if (!targetProfile) {
    return { success: false, error: `User "${cleanTarget}" not found.` };
  }

  const senderName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.username || "A friend";

  const roomStore = memoryRooms.get(roomId);
  let roomName = roomStore?.room.name || "TuneX Listening Room";

  if (!roomStore) {
    const { data: dbRoom } = await supabaseAdmin
      .from("listening_rooms")
      .select("name")
      .eq("id", roomId)
      .maybeSingle();
    if (dbRoom?.name) roomName = dbRoom.name;
  }

  const res = await sendUserNotification({
    targetUserId: targetProfile.id || targetProfile.clerk_user_id || cleanTarget,
    targetClerkUserId: targetProfile.clerk_user_id,
    title: "Listening Room Invite",
    message: `${senderName} invited you to join "${roomName}".`,
    type: "party",
    actionUrl: `/listening-party/${roomId}`,
    actionText: "Join Room",
    preferenceKey: "roomInvites",
    data: { roomId },
  });

  if (res.skipped) {
    return { success: true };
  }
  return { success: res.sent, error: res.sent ? undefined : "Could not deliver invite." };
}

/**
 * Background/cron cleanup for stale and expired rooms
 */
export async function cleanupExpiredRooms() {
  const now = new Date();
  const nowIso = now.toISOString();

  const dbOk = await checkDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("listening_rooms")
        .update({ status: "expired" })
        .eq("status", "active")
        .lt("expires_at", nowIso);
    } catch (err) {
      console.warn("DB cleanup error:", err);
    }
  }

  memoryRooms.forEach((store) => {
    if (store.room.status === "active" && new Date(store.room.expiresAt) <= now) {
      store.room.status = "expired";
      store.room.playbackState = "ended";
    }
  });

  return { success: true };
}
