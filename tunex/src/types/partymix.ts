import type { Song } from "@/lib/playerStore";

export type PartyMixRoomStatus = "active" | "ended" | "expired";
export type PartyMixRole = "host" | "co-host" | "dj" | "member";
export type PartyMixPlaybackState = "playing" | "paused" | "ended";
export type PartyMixQueueItemStatus = "pending" | "playing" | "played" | "removed";

export interface PartyMixQueueSettings {
  allowVoting: boolean;
  allowMembersToAdd: boolean;
  preventDuplicates: boolean;
  maxQueuePerUser: number;
}

export interface PartyMixMember {
  id: string;
  roomId: string;
  userId: string;
  userName: string;
  userAvatar: string | null;
  role: PartyMixRole;
  isActive: boolean;
  joinedAt: string;
  lastSeenAt: string;
}

export interface PartyMixQueueItem {
  id: string;
  roomId: string;
  songId: string;
  song: Song;
  addedBy: string;
  addedByName: string;
  addedByAvatar: string | null;
  voteCount: number;
  votedUserIds: string[];
  hasVoted?: boolean;
  status: PartyMixQueueItemStatus;
  manualPosition: number | null;
  addedAt: string;
  playedAt?: string | null;
}

export interface PartyMixRoom {
  id: string;
  name: string;
  description: string;
  hostId: string;
  hostName: string;
  hostAvatar: string | null;
  joinCode: string;
  inviteToken: string;
  status: PartyMixRoomStatus;
  currentSongId: string | null;
  currentSong: Song | null;
  playbackState: PartyMixPlaybackState;
  playbackPosition: number;
  playbackUpdatedAt: string;
  queueSettings: PartyMixQueueSettings;
  activeMembersCount: number;
  expiresAt: string;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePartyMixRoomInput {
  name: string;
  description?: string;
  queueSettings?: Partial<PartyMixQueueSettings>;
}

export interface JoinPartyMixRoomInput {
  roomId?: string;
  joinCode?: string;
  inviteToken?: string;
}

export interface PartyMixPlaybackSyncPayload {
  roomId: string;
  songId: string | null;
  song: Song | null;
  position: number;
  playbackState: PartyMixPlaybackState;
  serverTimestamp: number;
  action: "play" | "pause" | "seek" | "skip" | "track_change" | "resync" | "queue_advance";
  initiatedBy: string;
}
