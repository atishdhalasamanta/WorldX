"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { mapDbSongToPlayer, type DbSong } from "@/lib/player/mapSongToPlayer";
import type { Song } from "@/lib/playerStore";
import type {
  PartyMixRoom,
  PartyMixMember,
  PartyMixQueueItem,
  PartyMixQueueSettings,
  CreatePartyMixRoomInput,
  JoinPartyMixRoomInput,
  PartyMixPlaybackState,
} from "@/types/partymix";
import { revalidatePath } from "next/cache";

// ============================================================================
// In-Memory Hybrid Fallback Store
// ============================================================================
// Ensures immediate zero-downtime operation even if SQL migration hasn't been
// pushed yet to the remote Supabase DB, and integrates seamlessly with Supabase
// tables once active.
interface PartyMixRoomStore {
  room: PartyMixRoom;
  members: Map<string, PartyMixMember>;
  queue: PartyMixQueueItem[];
  votes: Map<string, Set<string>>; // queueId -> Set of userIds
}

declare global {
  var __tuneXPartyMixRooms: Map<string, PartyMixRoomStore> | undefined;
  var __mockUserId: string | undefined;
  var __mockUserName: string | undefined;
  var __mockUserAvatar: string | undefined;
  var __mockCatalogue: Map<string, Song> | undefined;
}

if (!global.__tuneXPartyMixRooms) {
  global.__tuneXPartyMixRooms = new Map<string, PartyMixRoomStore>();
}
const memoryStore = global.__tuneXPartyMixRooms;

// Helper to resolve current authenticated user (supports test harness mock)
async function getAuthUser(): Promise<{
  userId: string | null;
  userName: string;
  userAvatar: string | null;
}> {
  if (global.__mockUserId) {
    return {
      userId: global.__mockUserId,
      userName: global.__mockUserName || "Mock User",
      userAvatar: global.__mockUserAvatar || null,
    };
  }

  try {
    const { userId } = await auth();
    if (!userId) return { userId: null, userName: "Guest", userAvatar: null };

    const user = await currentUser();
    const name =
      user?.firstName && user?.lastName
        ? `${user.firstName} ${user.lastName}`
        : user?.username ||
          user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ||
          "Listener";

    return {
      userId,
      userName: name,
      userAvatar: user?.imageUrl || null,
    };
  } catch {
    return { userId: null, userName: "Guest", userAvatar: null };
  }
}

// Helper to generate unique join code (e.g. PMX-7K9A)
function generateJoinCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `PMX-${suffix}`;
}

// Helper to generate high-entropy secure unguessable invite token
function generateInviteToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "") + Math.random().toString(36).substring(2, 10);
  }
  return `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

// Check database table availability
let _dbChecked = false;
let _dbAvailable = false;

async function isDbAvailable(): Promise<boolean> {
  if (_dbChecked) return _dbAvailable;
  try {
    const { error } = await supabaseAdmin
      .from("partymix_rooms")
      .select("id")
      .limit(1);

    _dbAvailable = !error;
    _dbChecked = true;
    return _dbAvailable;
  } catch {
    _dbAvailable = false;
    _dbChecked = true;
    return false;
  }
}

// Fetch real song from Supabase catalogue
export async function fetchSongDetails(songId: string): Promise<Song | null> {
  if (global.__mockCatalogue && global.__mockCatalogue.has(songId)) {
    return global.__mockCatalogue.get(songId)!;
  }
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("id", songId)
      .single();

    if (error || !data) {
      return null;
    }

    return mapDbSongToPlayer(data as DbSong);
  } catch (err) {
    console.error("[PartyMix] Error fetching song details:", err);
    return null;
  }
}

// Deterministic ranking of queue items:
// 1. Currently playing item stays first
// 2. Pending items: highest voteCount DESC, earliest addedAt ASC
export function sortQueueDeterministic(items: PartyMixQueueItem[]): PartyMixQueueItem[] {
  const playing = items.filter((i) => i.status === "playing");
  const pending = items.filter((i) => i.status === "pending");

  pending.sort((a, b) => {
    // Host manual position overrides if specified
    if (a.manualPosition !== null && b.manualPosition !== null) {
      return a.manualPosition - b.manualPosition;
    }
    if (a.manualPosition !== null) return -1;
    if (b.manualPosition !== null) return 1;

    // Highest votes first
    if (b.voteCount !== a.voteCount) {
      return b.voteCount - a.voteCount;
    }
    // Earlier added_at tie-breaker
    return new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime();
  });

  return [...playing, ...pending];
}

// ============================================================================
// Actions
// ============================================================================

/**
 * Get all active PartyMix rooms
 */
export async function getPartyMixRooms() {
  const now = new Date().toISOString();
  const dbOk = await isDbAvailable();

  if (dbOk) {
    try {
      const { data, error } = await supabaseAdmin
        .from("partymix_rooms")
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
        .order("active_members_count", { ascending: false });

      if (!error && data) {
        const rooms: PartyMixRoom[] = data.map((item) => {
          const r = item as Record<string, unknown>;
          return {
            id: r.id as string,
            name: r.name as string,
            description: (r.description as string) || "",
            hostId: r.host_id as string,
            hostName: r.host_name as string,
            hostAvatar: (r.host_avatar as string | null) || null,
            joinCode: r.join_code as string,
            inviteToken: r.invite_token as string,
            status: r.status as PartyMixRoom["status"],
            currentSongId: (r.current_song_id as string | null) || null,
            currentSong: r.current_song ? mapDbSongToPlayer(r.current_song as DbSong) : null,
            playbackState: r.playback_state as PartyMixPlaybackState,
            playbackPosition: Number(r.playback_position || 0),
            playbackUpdatedAt: r.playback_updated_at as string,
            queueSettings: (r.queue_settings as PartyMixQueueSettings) || {
              allowVoting: true,
              allowMembersToAdd: true,
              preventDuplicates: true,
              maxQueuePerUser: 10,
            },
            activeMembersCount: Number(r.active_members_count || 1),
            expiresAt: r.expires_at as string,
            lastActivityAt: r.last_activity_at as string,
            createdAt: r.created_at as string,
            updatedAt: r.updated_at as string,
          };
        });

        return { success: true, rooms };
      }
    } catch (err) {
      console.warn("[PartyMix] Database query failed, falling back to memory:", err);
    }
  }

  // Memory fallback
  const rooms: PartyMixRoom[] = [];
  const nowDate = new Date();

  for (const store of memoryStore.values()) {
    if (store.room.status === "active") {
      if (new Date(store.room.expiresAt) > nowDate) {
        rooms.push(store.room);
      } else {
        store.room.status = "expired";
      }
    }
  }

  rooms.sort((a, b) => b.activeMembersCount - a.activeMembersCount);
  return { success: true, rooms };
}

/**
 * Get a specific PartyMix room by ID, joinCode, or inviteToken
 */
export async function getPartyMixRoom(
  identifier: string,
  options?: { inviteToken?: string; joinCode?: string }
) {
  const { userId } = await getAuthUser();
  const dbOk = await isDbAvailable();
  const now = new Date();

  let room: PartyMixRoom | null = null;
  let members: PartyMixMember[] = [];
  let queue: PartyMixQueueItem[] = [];

  if (dbOk) {
    try {
      let query = supabaseAdmin
        .from("partymix_rooms")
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
        `);

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        identifier
      );

      if (isUuid) {
        query = query.eq("id", identifier);
      } else if (identifier.startsWith("PMX-")) {
        query = query.eq("join_code", identifier.toUpperCase());
      } else {
        query = query.eq("invite_token", identifier);
      }

      const { data, error } = await query.single();
      if (!error && data) {
        const r = data as Record<string, unknown>;
        room = {
          id: r.id as string,
          name: r.name as string,
          description: (r.description as string) || "",
          hostId: r.host_id as string,
          hostName: r.host_name as string,
          hostAvatar: (r.host_avatar as string | null) || null,
          joinCode: r.join_code as string,
          inviteToken: r.invite_token as string,
          status: r.status as PartyMixRoom["status"],
          currentSongId: (r.current_song_id as string | null) || null,
          currentSong: r.current_song ? mapDbSongToPlayer(r.current_song as DbSong) : null,
          playbackState: r.playback_state as PartyMixPlaybackState,
          playbackPosition: Number(r.playback_position || 0),
          playbackUpdatedAt: r.playback_updated_at as string,
          queueSettings: (r.queue_settings as PartyMixQueueSettings) || {
            allowVoting: true,
            allowMembersToAdd: true,
            preventDuplicates: true,
            maxQueuePerUser: 10,
          },
          activeMembersCount: Number(r.active_members_count || 1),
          expiresAt: r.expires_at as string,
          lastActivityAt: r.last_activity_at as string,
          createdAt: r.created_at as string,
          updatedAt: r.updated_at as string,
        };

        // Fetch members
        const { data: memData } = await supabaseAdmin
          .from("partymix_members")
          .select("*")
          .eq("room_id", room.id)
          .eq("is_active", true);

        if (memData) {
          members = memData.map((m) => ({
            id: m.id,
            roomId: m.room_id,
            userId: m.user_id,
            userName: m.user_name,
            userAvatar: m.user_avatar,
            role: m.role,
            isActive: m.is_active,
            joinedAt: m.joined_at,
            lastSeenAt: m.last_seen_at,
          }));
        }

        // Fetch queue items
        const { data: qData } = await supabaseAdmin
          .from("partymix_queue")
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
          .eq("room_id", room.id)
          .in("status", ["pending", "playing"]);

        if (qData) {
          // Fetch votes by current user to mark hasVoted
          let userVotedIds = new Set<string>();
          if (userId) {
            const { data: vData } = await supabaseAdmin
              .from("partymix_votes")
              .select("queue_id")
              .eq("room_id", room.id)
              .eq("user_id", userId);
            if (vData) {
              userVotedIds = new Set(vData.map((v) => v.queue_id));
            }
          }

          queue = qData.map((item) => {
            const q = item as Record<string, unknown>;
            const songObj = q.song
              ? mapDbSongToPlayer(q.song as DbSong)
              : (q.song_data as Song) || {
                  id: q.song_id as string,
                  title: "Unknown Track",
                  artist: "Unknown Artist",
                  image: "/covers/default.png",
                  audio: "",
                };

            return {
              id: q.id as string,
              roomId: q.room_id as string,
              songId: q.song_id as string,
              song: songObj,
              addedBy: q.added_by as string,
              addedByName: q.added_by_name as string,
              addedByAvatar: (q.added_by_avatar as string | null) || null,
              voteCount: Number(q.vote_count || 0),
              votedUserIds: [],
              hasVoted: userVotedIds.has(q.id as string),
              status: q.status as PartyMixQueueItem["status"],
              manualPosition: (q.manual_position as number | null) || null,
              addedAt: q.added_at as string,
              playedAt: (q.played_at as string | null) || null,
            };
          });

          queue = sortQueueDeterministic(queue);
        }
      }
    } catch (err) {
      console.warn("[PartyMix] Database getRoom failed, trying memory fallback:", err);
    }
  }

  // Memory fallback
  if (!room) {
    let store = memoryStore.get(identifier);
    if (!store) {
      for (const s of memoryStore.values()) {
        if (
          s.room.id === identifier ||
          s.room.joinCode.toUpperCase() === identifier.toUpperCase() ||
          s.room.inviteToken === identifier ||
          (options?.inviteToken && s.room.inviteToken === options.inviteToken) ||
          (options?.joinCode && s.room.joinCode.toUpperCase() === options.joinCode.toUpperCase())
        ) {
          store = s;
          break;
        }
      }
    }

    if (store) {
      room = { ...store.room };
      members = Array.from(store.members.values()).filter((m) => m.isActive);

      // Hydrate queue items with vote data and user voted status
      queue = store.queue
        .filter((i) => i.status === "pending" || i.status === "playing")
        .map((item) => {
          const voters = store.votes.get(item.id) || new Set();
          return {
            ...item,
            voteCount: voters.size,
            votedUserIds: Array.from(voters),
            hasVoted: userId ? voters.has(userId) : false,
          };
        });

      queue = sortQueueDeterministic(queue);
    }
  }

  if (!room) {
    return { success: false, error: "PartyMix room not found" };
  }

  // Check expiration
  if (room.status === "active" && new Date(room.expiresAt) <= now) {
    room.status = "expired";
  }

  return {
    success: true,
    room,
    members,
    queue,
  };
}

/**
 * Create a new PartyMix room
 */
export async function createPartyMixRoom(input: CreatePartyMixRoomInput) {
  const { userId, userName, userAvatar } = await getAuthUser();
  if (!userId) {
    return { success: false, error: "You must be signed in to create a PartyMix room." };
  }

  if (!input.name || input.name.trim().length === 0) {
    return { success: false, error: "Room name is required." };
  }

  const roomId = crypto.randomUUID();
  const joinCode = generateJoinCode();
  const inviteToken = generateInviteToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString(); // 12 hours expiry

  const queueSettings: PartyMixQueueSettings = {
    allowVoting: input.queueSettings?.allowVoting !== false,
    allowMembersToAdd: input.queueSettings?.allowMembersToAdd !== false,
    preventDuplicates: input.queueSettings?.preventDuplicates !== false,
    maxQueuePerUser: input.queueSettings?.maxQueuePerUser || 10,
  };

  const newRoom: PartyMixRoom = {
    id: roomId,
    name: input.name.trim(),
    description: input.description?.trim() || "",
    hostId: userId,
    hostName: userName,
    hostAvatar: userAvatar,
    joinCode,
    inviteToken,
    status: "active",
    currentSongId: null,
    currentSong: null,
    playbackState: "paused",
    playbackPosition: 0,
    playbackUpdatedAt: now.toISOString(),
    queueSettings,
    activeMembersCount: 1,
    expiresAt,
    lastActivityAt: now.toISOString(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  const hostMember: PartyMixMember = {
    id: crypto.randomUUID(),
    roomId,
    userId,
    userName,
    userAvatar,
    role: "host",
    isActive: true,
    joinedAt: now.toISOString(),
    lastSeenAt: now.toISOString(),
  };

  // Always seed memory store
  const memberMap = new Map<string, PartyMixMember>();
  memberMap.set(userId, hostMember);
  memoryStore.set(roomId, {
    room: newRoom,
    members: memberMap,
    queue: [],
    votes: new Map(),
  });

  // Attempt database persistence if available
  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin.from("partymix_rooms").insert({
        id: roomId,
        name: newRoom.name,
        description: newRoom.description,
        host_id: userId,
        host_name: userName,
        host_avatar: userAvatar,
        join_code: joinCode,
        invite_token: inviteToken,
        status: "active",
        queue_settings: queueSettings,
        active_members_count: 1,
        expires_at: expiresAt,
      });

      await supabaseAdmin.from("partymix_members").insert({
        id: hostMember.id,
        room_id: roomId,
        user_id: userId,
        user_name: userName,
        user_avatar: userAvatar,
        role: "host",
        is_active: true,
      });
    } catch (err) {
      console.warn("[PartyMix] Failed to insert to database, continuing in-memory:", err);
    }
  }

  revalidatePath("/party-mix");
  return { success: true, room: newRoom };
}

/**
 * Join a PartyMix room
 */
export async function joinPartyMixRoom(input: JoinPartyMixRoomInput) {
  const { userId, userName, userAvatar } = await getAuthUser();
  if (!userId) {
    return { success: false, error: "Authentication required to join PartyMix rooms." };
  }

  const roomRes = await getPartyMixRoom(
    input.roomId || input.joinCode || input.inviteToken || "",
    {
      joinCode: input.joinCode,
      inviteToken: input.inviteToken,
    }
  );

  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: roomRes.error || "Room not found." };
  }

  const room = roomRes.room;
  if (room.status !== "active") {
    return { success: false, error: `This PartyMix room has ${room.status}.` };
  }

  const role = room.hostId === userId ? "host" : "member";
  const now = new Date().toISOString();

  // Update memory store
  const store = memoryStore.get(room.id);
  if (store) {
    const existing = store.members.get(userId);
    if (existing) {
      existing.isActive = true;
      existing.lastSeenAt = now;
    } else {
      store.members.set(userId, {
        id: crypto.randomUUID(),
        roomId: room.id,
        userId,
        userName,
        userAvatar,
        role,
        isActive: true,
        joinedAt: now,
        lastSeenAt: now,
      });
    }
    store.room.activeMembersCount = Array.from(store.members.values()).filter(
      (m) => m.isActive
    ).length;
    store.room.lastActivityAt = now;
  }

  // Update DB if available
  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin.from("partymix_members").upsert(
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
    } catch (err) {
      console.warn("[PartyMix] joinRoom db upsert failed:", err);
    }
  }

  return { success: true, room };
}

/**
 * Leave a PartyMix room
 */
export async function leavePartyMixRoom(roomId: string) {
  const { userId } = await getAuthUser();
  if (!userId) return { success: false, error: "Not authenticated" };

  const store = memoryStore.get(roomId);
  if (store) {
    const member = store.members.get(userId);
    if (member) {
      member.isActive = false;
      store.room.activeMembersCount = Math.max(
        0,
        Array.from(store.members.values()).filter((m) => m.isActive).length
      );
    }
  }

  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("partymix_members")
        .update({ is_active: false })
        .eq("room_id", roomId)
        .eq("user_id", userId);
    } catch (err) {
      console.warn("[PartyMix] leaveRoom db update failed:", err);
    }
  }

  return { success: true };
}

/**
 * Add a song to the PartyMix collaborative queue
 */
export async function addSongToPartyMixQueue(roomId: string, songId: string) {
  const { userId, userName, userAvatar } = await getAuthUser();
  if (!userId) {
    return { success: false, error: "You must be signed in to add songs to PartyMix." };
  }

  const roomRes = await getPartyMixRoom(roomId);
  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found or no longer active." };
  }

  const room = roomRes.room;
  if (room.status !== "active") {
    return { success: false, error: `Room has ${room.status}.` };
  }

  // Check member permissions
  const isHost = room.hostId === userId;
  if (!isHost && !room.queueSettings.allowMembersToAdd) {
    return { success: false, error: "The host has disabled song additions for members." };
  }

  // 1. Prevent duplicate queue entries:
  // Check currently playing track
  if (room.queueSettings.preventDuplicates) {
    if (room.currentSongId === songId) {
      return {
        success: false,
        error: "This track is already playing in PartyMix!",
      };
    }

    // Check pending upcoming queue
    const isAlreadyQueued = roomRes.queue?.some(
      (item) => item.songId === songId && (item.status === "pending" || item.status === "playing")
    );
    if (isAlreadyQueued) {
      return {
        success: false,
        error: "This track is already in the upcoming queue!",
      };
    }
  }

  // 2. User quota check
  if (!isHost) {
    const userPendingCount =
      roomRes.queue?.filter((i) => i.addedBy === userId && i.status === "pending").length || 0;
    if (userPendingCount >= room.queueSettings.maxQueuePerUser) {
      return {
        success: false,
        error: `Queue limit reached. You can only have ${room.queueSettings.maxQueuePerUser} pending songs in queue.`,
      };
    }
  }

  // Fetch genuine song metadata from database catalogue
  const song = await fetchSongDetails(songId);
  if (!song) {
    return { success: false, error: "Track not found in TuneX catalogue or unavailable." };
  }

  const queueItemId = crypto.randomUUID();
  const now = new Date().toISOString();

  // By default, the requester automatically casts the 1st vote for their track
  const newQueueItem: PartyMixQueueItem = {
    id: queueItemId,
    roomId,
    songId,
    song,
    addedBy: userId,
    addedByName: userName,
    addedByAvatar: userAvatar,
    voteCount: 1,
    votedUserIds: [userId],
    hasVoted: true,
    status: "pending",
    manualPosition: null,
    addedAt: now,
  };

  // If there is currently NO song playing, host's first song can directly become now-playing
  const shouldAutoPlay = !room.currentSongId && isHost;
  if (shouldAutoPlay) {
    newQueueItem.status = "playing";
  }

  // Update memory store
  const store = memoryStore.get(roomId);
  if (store) {
    if (shouldAutoPlay) {
      store.room.currentSongId = songId;
      store.room.currentSong = song;
      store.room.playbackState = "playing";
      store.room.playbackPosition = 0;
      store.room.playbackUpdatedAt = now;
    }
    store.queue.push(newQueueItem);
    const voteSet = new Set<string>();
    voteSet.add(userId);
    store.votes.set(queueItemId, voteSet);
    store.room.lastActivityAt = now;
  }

  // Update DB if available
  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      if (shouldAutoPlay) {
        await supabaseAdmin
          .from("partymix_rooms")
          .update({
            current_song_id: songId,
            playback_state: "playing",
            playback_position: 0,
            playback_updated_at: now,
            last_activity_at: now,
          })
          .eq("id", roomId);
      }

      await supabaseAdmin.from("partymix_queue").insert({
        id: queueItemId,
        room_id: roomId,
        song_id: songId,
        song_data: song,
        added_by: userId,
        added_by_name: userName,
        added_by_avatar: userAvatar,
        vote_count: 1,
        status: shouldAutoPlay ? "playing" : "pending",
        added_at: now,
      });

      await supabaseAdmin.from("partymix_votes").insert({
        room_id: roomId,
        queue_id: queueItemId,
        user_id: userId,
      });
    } catch (err) {
      console.warn("[PartyMix] addSong db insert failed:", err);
    }
  }

  revalidatePath(`/party-mix/${roomId}`);
  return {
    success: true,
    queueItem: newQueueItem,
    autoPlayed: shouldAutoPlay,
  };
}

/**
 * Fair Voting: Toggle vote on a queued track (one vote per member)
 */
export async function togglePartyMixVote(roomId: string, queueId: string) {
  const { userId } = await getAuthUser();
  if (!userId) {
    return { success: false, error: "You must be signed in to vote on tracks." };
  }

  const roomRes = await getPartyMixRoom(roomId);
  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found." };
  }

  if (!roomRes.room.queueSettings.allowVoting) {
    return { success: false, error: "Voting is currently disabled in this room." };
  }

  // Find target item
  const targetItem = roomRes.queue?.find((i) => i.id === queueId);
  if (!targetItem) {
    return { success: false, error: "Track not found in upcoming queue." };
  }

  // Protect currently playing track from voting / reordering
  if (targetItem.status === "playing") {
    return { success: false, error: "Cannot vote on the currently playing track." };
  }

  let hasVoted = false;
  let newVoteCount = targetItem.voteCount;

  // Concurrency-safe memory store toggle
  const store = memoryStore.get(roomId);
  if (store) {
    let voterSet = store.votes.get(queueId);
    if (!voterSet) {
      voterSet = new Set<string>();
      store.votes.set(queueId, voterSet);
    }

    if (voterSet.has(userId)) {
      voterSet.delete(userId);
      hasVoted = false;
    } else {
      voterSet.add(userId);
      hasVoted = true;
    }

    newVoteCount = voterSet.size;

    const queueItem = store.queue.find((q) => q.id === queueId);
    if (queueItem) {
      queueItem.voteCount = newVoteCount;
    }
    store.room.lastActivityAt = new Date().toISOString();
  }

  // Concurrency-safe DB toggle via RPC if available
  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      const { data: rpcRes, error: rpcErr } = await supabaseAdmin.rpc("toggle_partymix_vote", {
        p_room_id: roomId,
        p_queue_id: queueId,
        p_user_id: userId,
      });

      if (!rpcErr && rpcRes && rpcRes.length > 0) {
        hasVoted = Boolean(rpcRes[0].voted);
        newVoteCount = Number(rpcRes[0].new_vote_count);
      }
    } catch (err) {
      console.warn("[PartyMix] toggle_partymix_vote rpc failed:", err);
    }
  }

  return {
    success: true,
    hasVoted,
    newVoteCount,
    queueId,
  };
}

/**
 * Remove a song from the queue
 * - Host can remove any pending track
 * - Members can remove only their own submitted tracks
 * - Cannot remove currently playing track (must use skip)
 */
export async function removePartyMixQueueItem(roomId: string, queueId: string) {
  const { userId } = await getAuthUser();
  if (!userId) return { success: false, error: "Authentication required." };

  const roomRes = await getPartyMixRoom(roomId);
  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found." };
  }

  const isHost = roomRes.room.hostId === userId;
  const targetItem = roomRes.queue?.find((i) => i.id === queueId);
  if (!targetItem) {
    return { success: false, error: "Track not found in queue." };
  }

  if (targetItem.status === "playing") {
    return { success: false, error: "Cannot remove currently playing track. Use Skip instead." };
  }

  if (!isHost && targetItem.addedBy !== userId) {
    return { success: false, error: "You can only remove tracks that you added." };
  }

  const store = memoryStore.get(roomId);
  if (store) {
    store.queue = store.queue.filter((i) => i.id !== queueId);
    store.votes.delete(queueId);
    store.room.lastActivityAt = new Date().toISOString();
  }

  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin.from("partymix_queue").delete().eq("id", queueId);
    } catch (err) {
      console.warn("[PartyMix] removeQueueItem db error:", err);
    }
  }

  return { success: true, removedId: queueId };
}

/**
 * Host only: Reorder queue item to a custom position
 */
export async function reorderPartyMixQueue(
  roomId: string,
  queueId: string,
  direction: "up" | "down"
) {
  const { userId } = await getAuthUser();
  if (!userId) return { success: false, error: "Authentication required." };

  const roomRes = await getPartyMixRoom(roomId);
  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found." };
  }

  if (roomRes.room.hostId !== userId) {
    return { success: false, error: "Only the host can manually reorder queue tracks." };
  }

  const pending = (roomRes.queue || []).filter((i) => i.status === "pending");
  const idx = pending.findIndex((i) => i.id === queueId);
  if (idx === -1) return { success: false, error: "Queue track not found." };

  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= pending.length) {
    return { success: true }; // Already at edge
  }

  // Swap positions in memory
  const store = memoryStore.get(roomId);
  if (store) {
    const itemA = pending[idx];
    const itemB = pending[targetIdx];

    // Swap their manualPosition or set deterministic ordering
    itemA.manualPosition = targetIdx;
    itemB.manualPosition = idx;

    store.room.lastActivityAt = new Date().toISOString();
  }

  return { success: true };
}

/**
 * Host only: Skip currently playing track and advance to top-voted pending song
 */
export async function hostSkipPartyMixTrack(roomId: string) {
  const { userId } = await getAuthUser();
  if (!userId) return { success: false, error: "Authentication required." };

  const roomRes = await getPartyMixRoom(roomId);
  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found." };
  }

  if (roomRes.room.hostId !== userId) {
    return { success: false, error: "Only the host can skip PartyMix tracks." };
  }

  const now = new Date().toISOString();
  const queue = roomRes.queue || [];
  const currentlyPlaying = queue.find((i) => i.status === "playing");
  const pending = queue.filter((i) => i.status === "pending");

  // Mark current as played
  if (currentlyPlaying) {
    currentlyPlaying.status = "played";
    currentlyPlaying.playedAt = now;
  }

  let nextSong: Song | null = null;
  let nextSongId: string | null = null;

  if (pending.length > 0) {
    const nextItem = pending[0];
    nextItem.status = "playing";
    nextSong = nextItem.song;
    nextSongId = nextItem.songId;
  }

  // Update memory store
  const store = memoryStore.get(roomId);
  if (store) {
    store.room.currentSongId = nextSongId;
    store.room.currentSong = nextSong;
    store.room.playbackPosition = 0;
    store.room.playbackState = nextSong ? "playing" : "paused";
    store.room.playbackUpdatedAt = now;
    store.room.lastActivityAt = now;

    if (currentlyPlaying) {
      const q = store.queue.find((i) => i.id === currentlyPlaying.id);
      if (q) {
        q.status = "played";
        q.playedAt = now;
      }
    }

    if (nextSongId) {
      const q = store.queue.find((i) => i.songId === nextSongId && i.status === "pending");
      if (q) q.status = "playing";
    }
  }

  // Update DB if available
  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("partymix_rooms")
        .update({
          current_song_id: nextSongId,
          playback_position: 0,
          playback_state: nextSong ? "playing" : "paused",
          playback_updated_at: now,
          last_activity_at: now,
        })
        .eq("id", roomId);

      if (currentlyPlaying) {
        await supabaseAdmin
          .from("partymix_queue")
          .update({ status: "played", played_at: now })
          .eq("id", currentlyPlaying.id);
      }

      if (nextSongId) {
        const nextItem = pending[0];
        await supabaseAdmin
          .from("partymix_queue")
          .update({ status: "playing" })
          .eq("id", nextItem.id);
      }
    } catch (err) {
      console.warn("[PartyMix] hostSkipTrack db update failed:", err);
    }
  }

  revalidatePath(`/party-mix/${roomId}`);
  return {
    success: true,
    nextSong,
  };
}

/**
 * Host only: Update authoritative room playback state
 */
export async function updatePartyMixPlaybackState(
  roomId: string,
  payload: {
    songId: string | null;
    position: number;
    playbackState: PartyMixPlaybackState;
    action?: string;
  }
) {
  const { userId } = await getAuthUser();
  if (!userId) return { success: false, error: "Authentication required." };

  const store = memoryStore.get(roomId);
  if (store) {
    if (store.room.hostId !== userId) {
      return { success: false, error: "Only the host can control authoritative playback." };
    }

    const now = new Date().toISOString();
    store.room.playbackPosition = payload.position;
    store.room.playbackState = payload.playbackState;
    store.room.playbackUpdatedAt = now;
    store.room.lastActivityAt = now;

    if (payload.songId && payload.songId !== store.room.currentSongId) {
      store.room.currentSongId = payload.songId;
      fetchSongDetails(payload.songId).then((song) => {
        if (song) store.room.currentSong = song;
      });
    }
  }

  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("partymix_rooms")
        .update({
          playback_position: payload.position,
          playback_state: payload.playbackState,
          playback_updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString(),
        })
        .eq("id", roomId);
    } catch (err) {
      console.warn("[PartyMix] updatePlaybackState db error:", err);
    }
  }

  return { success: true };
}

/**
 * Host only: Close/End the PartyMix room
 */
export async function closePartyMixRoom(roomId: string) {
  const { userId } = await getAuthUser();
  if (!userId) return { success: false, error: "Authentication required." };

  const roomRes = await getPartyMixRoom(roomId);
  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found." };
  }

  if (roomRes.room.hostId !== userId) {
    return { success: false, error: "Only the room host can close this room." };
  }

  const store = memoryStore.get(roomId);
  if (store) {
    store.room.status = "ended";
    store.room.playbackState = "ended";
    store.room.lastActivityAt = new Date().toISOString();
  }

  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("partymix_rooms")
        .update({ status: "ended", playback_state: "ended" })
        .eq("id", roomId);
    } catch (err) {
      console.warn("[PartyMix] closeRoom db update failed:", err);
    }
  }

  revalidatePath("/party-mix");
  return { success: true };
}

/**
 * Host only: Rotate invite token and join code to revoke old invitations
 */
export async function rotatePartyMixInvite(roomId: string) {
  const { userId } = await getAuthUser();
  if (!userId) return { success: false, error: "Authentication required." };

  const roomRes = await getPartyMixRoom(roomId);
  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found." };
  }

  if (roomRes.room.hostId !== userId) {
    return { success: false, error: "Only the host can rotate invitations." };
  }

  const newJoinCode = generateJoinCode();
  const newInviteToken = generateInviteToken();

  const store = memoryStore.get(roomId);
  if (store) {
    store.room.joinCode = newJoinCode;
    store.room.inviteToken = newInviteToken;
    store.room.lastActivityAt = new Date().toISOString();
  }

  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("partymix_rooms")
        .update({
          join_code: newJoinCode,
          invite_token: newInviteToken,
        })
        .eq("id", roomId);
    } catch (err) {
      console.warn("[PartyMix] rotateInvite db update failed:", err);
    }
  }

  return {
    success: true,
    newJoinCode,
    newInviteToken,
  };
}

/**
 * Host only: Update queue settings
 */
export async function updatePartyMixSettings(
  roomId: string,
  settings: Partial<PartyMixQueueSettings>
) {
  const { userId } = await getAuthUser();
  if (!userId) return { success: false, error: "Authentication required." };

  const roomRes = await getPartyMixRoom(roomId);
  if (!roomRes.success || !roomRes.room) {
    return { success: false, error: "Room not found." };
  }

  if (roomRes.room.hostId !== userId) {
    return { success: false, error: "Only the host can update room settings." };
  }

  const updatedSettings: PartyMixQueueSettings = {
    ...roomRes.room.queueSettings,
    ...settings,
  };

  const store = memoryStore.get(roomId);
  if (store) {
    store.room.queueSettings = updatedSettings;
    store.room.lastActivityAt = new Date().toISOString();
  }

  const dbOk = await isDbAvailable();
  if (dbOk) {
    try {
      await supabaseAdmin
        .from("partymix_rooms")
        .update({ queue_settings: updatedSettings })
        .eq("id", roomId);
    } catch (err) {
      console.warn("[PartyMix] updateSettings db update failed:", err);
    }
  }

  return { success: true, settings: updatedSettings };
}

/**
 * Search real TuneX catalogue for tracks to add to PartyMix
 */
export async function searchPartyMixCatalogue(query: string) {
  if (!query || query.trim().length === 0) {
    // Return top 20 popular tracks
    try {
      const { data, error } = await supabaseAdmin
        .from("songs")
        .select("*")
        .order("play_count", { ascending: false })
        .limit(20);

      if (!error && data) {
        return (data as DbSong[]).map(mapDbSongToPlayer);
      }
    } catch (err) {
      console.warn("[PartyMix] searchCatalogue popular query failed:", err);
    }
    return [];
  }

  const q = query.trim();
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .or(`title.ilike.%${q}%,artist.ilike.%${q}%,album.ilike.%${q}%`)
      .limit(25);

    if (!error && data) {
      return (data as DbSong[]).map(mapDbSongToPlayer);
    }
  } catch (err) {
    console.error("[PartyMix] searchCatalogue error:", err);
  }

  return [];
}
