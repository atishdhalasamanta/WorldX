import type { Song } from "@/lib/playerStore";

export type RoomStatus = "active" | "ended" | "expired";
export type PlaybackState = "playing" | "paused" | "buffering" | "ended";
export type ParticipantRole = "host" | "co-host" | "dj" | "participant" | "listener";
export type MessageType = "chat" | "system" | "song_added" | "reaction";

export interface RoomSettings {
  allowGuestSuggestions: boolean;
  allowVoting: boolean;
  autoSkipThreshold: number; // e.g. 0.5 = 50% downvote or host skip
}

export interface ListeningRoom {
  id: string;
  name: string;
  description: string;
  hostId: string;
  hostName: string;
  hostAvatar?: string | null;
  isPrivate: boolean;
  passcode?: string | null;
  inviteToken: string;
  joinCode: string;
  status: RoomStatus;
  maxParticipants: number;
  currentSongId: string | null;
  currentSong?: Song | null;
  playbackPosition: number; // in seconds
  playbackState: PlaybackState;
  playbackUpdatedAt: string; // ISO string used to compute drift
  activeParticipantsCount: number;
  lastActivityAt: string;
  expiresAt: string;
  settings: RoomSettings;
  createdAt: string;
  updatedAt: string;
}

export interface RoomParticipant {
  id: string;
  roomId: string;
  userId: string;
  userName: string;
  userAvatar?: string | null;
  role: ParticipantRole;
  isActive: boolean;
  isMuted: boolean;
  joinedAt: string;
  lastSeenAt: string;
}

export interface QueueItem {
  id: string;
  roomId: string;
  songId: string;
  song: Song;
  addedBy: string;
  addedByName: string;
  position: number;
  votesCount: number;
  votedUserIds: string[];
  status: "pending" | "playing" | "played" | "removed";
  addedAt: string;
}

export interface RoomMessage {
  id: string;
  roomId: string;
  userId: string;
  userName: string;
  userAvatar?: string | null;
  message: string;
  type: MessageType;
  createdAt: string;
}

export interface PlaybackSyncPayload {
  roomId: string;
  songId: string | null;
  song?: Song | null;
  position: number;
  playbackState: "playing" | "paused";
  serverTimestamp: number;
  action: "play" | "pause" | "seek" | "next" | "prev" | "track_change" | "resync" | "play_queue_item" | string;
  initiatedBy: string;
}

export interface CreateRoomInput {
  name: string;
  description?: string;
  isPrivate?: boolean;
  passcode?: string;
  maxParticipants?: number;
  settings?: Partial<RoomSettings>;
}

export interface JoinRoomInput {
  roomId?: string;
  joinCode?: string;
  inviteToken?: string;
  passcode?: string;
}
