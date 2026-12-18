import "server-only";

import { clerkClient } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveUserIdentity } from "@/lib/server/resolve-user";

export interface SocialUserCard {
  userId: string;
  username: string | null;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  publicProfile: boolean;
  showActivity: boolean;
  showOnlineStatus: boolean;
  isOnline: boolean;
  lastSeen: string | null;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
}

export interface FriendActivityItem {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  isOnline: boolean;
  songId: string;
  songTitle: string;
  songArtist: string;
  songCover: string;
  playedAt: string;
}

interface FollowEdge {
  followerId: string;
  followingId: string;
  createdAt: string;
}

const SOCIAL_GRAPH_KEY = "social_follows_graph_v1";

async function readFollowEdges(): Promise<FollowEdge[]> {
  // Prefer dedicated user_follows table if migration 3208 is applied
  const { data, error } = await supabaseAdmin
    .from("user_follows")
    .select("follower_id, following_id, created_at");

  if (!error && data) {
    return data.map((r) => ({
      followerId: String(r.follower_id),
      followingId: String(r.following_id),
      createdAt: String(r.created_at),
    }));
  }

  // Fallback to app_settings JSON graph so follow/unfollow works immediately in live DB
  const { data: setting } = await supabaseAdmin
    .from("app_settings")
    .select("value")
    .eq("key", SOCIAL_GRAPH_KEY)
    .maybeSingle();

  const edges = (setting?.value as { edges?: FollowEdge[] } | null)?.edges;
  return Array.isArray(edges) ? edges : [];
}

async function writeFallbackEdges(edges: FollowEdge[]): Promise<void> {
  await supabaseAdmin
    .from("app_settings")
    .upsert(
      {
        key: SOCIAL_GRAPH_KEY,
        category: "social",
        description: "Social follow graph store",
        is_public: false,
        value: { edges },
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
}

export async function toggleUserFollow(
  followerId: string,
  targetUserId: string
): Promise<{ following: boolean; followersCount: number }> {
  if (!followerId || !targetUserId || followerId === targetUserId) {
    throw new Error("Invalid follow target");
  }

  // Try dedicated table first
  const { data: existingRow, error: checkErr } = await supabaseAdmin
    .from("user_follows")
    .select("id")
    .eq("follower_id", followerId)
    .eq("following_id", targetUserId)
    .maybeSingle();

  if (!checkErr) {
    let following = false;
    if (existingRow) {
      await supabaseAdmin.from("user_follows").delete().eq("id", existingRow.id);
      following = false;
    } else {
      await supabaseAdmin
        .from("user_follows")
        .insert({ follower_id: followerId, following_id: targetUserId });
      following = true;
      await sendFollowerNotification(followerId, targetUserId);
    }
    const { count } = await supabaseAdmin
      .from("user_follows")
      .select("id", { count: "exact", head: true })
      .eq("following_id", targetUserId);
    return { following, followersCount: count || 0 };
  }

  // Fallback graph
  const edges = await readFollowEdges();
  const idx = edges.findIndex(
    (e) => e.followerId === followerId && e.followingId === targetUserId
  );
  let following = false;
  if (idx >= 0) {
    edges.splice(idx, 1);
    following = false;
  } else {
    edges.push({
      followerId,
      followingId: targetUserId,
      createdAt: new Date().toISOString(),
    });
    following = true;
    await sendFollowerNotification(followerId, targetUserId);
  }
  await writeFallbackEdges(edges);
  const followersCount = edges.filter((e) => e.followingId === targetUserId).length;
  return { following, followersCount };
}

async function sendFollowerNotification(followerId: string, targetUserId: string) {
  try {
    const { data: followerProfile } = await supabaseAdmin
      .from("profiles")
      .select("full_name, username")
      .eq("clerk_user_id", followerId)
      .maybeSingle();

    const name = followerProfile?.full_name || followerProfile?.username || "A listener";
    await supabaseAdmin.from("notifications").insert({
      user_id: targetUserId,
      title: "New Follower",
      message: `${name} started following your music profile.`,
      type: "follow",
      action_url: `/u/${followerId}`,
      action_text: "View Profile",
      is_read: false,
    });
  } catch {
    // non-fatal
  }
}

export async function getSocialDirectory(viewerUserId?: string | null): Promise<{
  users: SocialUserCard[];
  friendsActivity: FriendActivityItem[];
}> {
  const [{ data: profiles }, { data: presenceRows }, edges] = await Promise.all([
    supabaseAdmin
      .from("profiles")
      .select("id, clerk_user_id, full_name, username, avatar_url, image_url, is_online, last_seen")
      .not("clerk_user_id", "is", null)
      .limit(100),
    supabaseAdmin
      .from("user_presence")
      .select("user_id, is_online, last_seen")
      .limit(100),
    readFollowEdges(),
  ]);

  const presenceMap = new Map<string, { isOnline: boolean; lastSeen: string | null }>();
  for (const p of presenceRows || []) {
    presenceMap.set(String(p.user_id), {
      isOnline: Boolean(p.is_online),
      lastSeen: p.last_seen ? String(p.last_seen) : null,
    });
  }

  // Load Clerk publicMetadata for privacy flags & bio
  const clerkMetaMap = new Map<
    string,
    { publicProfile: boolean; showActivity: boolean; showOnlineStatus: boolean; bio: string }
  >();
  try {
    const client = await clerkClient();
    const list = await client.users.getUserList({ limit: 100 });
    for (const u of list.data) {
      const pub = (u.publicMetadata || {}) as Record<string, unknown>;
      clerkMetaMap.set(u.id, {
        publicProfile: pub.publicProfile !== false,
        showActivity: pub.showActivity !== false,
        showOnlineStatus: pub.showOnlineStatus !== false,
        bio: typeof pub.bio === "string" ? pub.bio : "",
      });
    }
  } catch {
    // fallback defaults
  }

  const users: SocialUserCard[] = (profiles || [])
    .filter((p) => Boolean(p.clerk_user_id))
    .map((p) => {
      const uid = String(p.clerk_user_id);
      const meta = clerkMetaMap.get(uid) || {
        publicProfile: true,
        showActivity: true,
        showOnlineStatus: true,
        bio: "",
      };
      const pres = presenceMap.get(uid);
      const isOnline = meta.showOnlineStatus
        ? Boolean(pres?.isOnline || p.is_online)
        : false;

      return {
        userId: uid,
        username: (p.username as string) || null,
        displayName: (p.full_name as string) || (p.username as string) || "TuneX Listener",
        avatarUrl: (p.avatar_url as string) || (p.image_url as string) || null,
        bio: meta.publicProfile || uid === viewerUserId ? meta.bio : "",
        publicProfile: meta.publicProfile,
        showActivity: meta.showActivity,
        showOnlineStatus: meta.showOnlineStatus,
        isOnline,
        lastSeen: meta.showOnlineStatus ? pres?.lastSeen || (p.last_seen as string) || null : null,
        followersCount: edges.filter((e) => e.followingId === uid).length,
        followingCount: edges.filter((e) => e.followerId === uid).length,
        isFollowing: Boolean(
          viewerUserId && edges.some((e) => e.followerId === viewerUserId && e.followingId === uid)
        ),
      };
    });

  // Friends' listening activity (users the viewer follows, or public profiles with activity enabled)
  const visibleActivityUsers = users.filter(
    (u) =>
      u.showActivity &&
      (u.userId === viewerUserId ||
        u.isFollowing ||
        u.publicProfile)
  );

  const friendsActivity: FriendActivityItem[] = [];
  for (const u of visibleActivityUsers.slice(0, 15)) {
    const { uuidIds, textIds } = await resolveUserIdentity(u.userId);
    const ids = Array.from(new Set([...uuidIds, ...textIds]));
    if (ids.length === 0) continue;

    const { data: recent } = await supabaseAdmin
      .from("recently_played")
      .select("song_id, played_at, songs(id, title, artist, cover_url)")
      .in("user_id", ids)
      .order("played_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const s = recent?.songs as unknown as { id?: string; title?: string; artist?: string; cover_url?: string } | null;
    if (s?.id && s?.title) {
      friendsActivity.push({
        userId: u.userId,
        displayName: u.displayName,
        avatarUrl: u.avatarUrl,
        isOnline: u.isOnline,
        songId: String(s.id),
        songTitle: s.title,
        songArtist: s.artist || "TuneX Artist",
        songCover: s.cover_url || "/covers/default.png",
        playedAt: String(recent?.played_at || new Date().toISOString()),
      });
    }
  }

  friendsActivity.sort(
    (a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime()
  );

  return { users, friendsActivity };
}

export async function getPublicUserProfile(
  targetIdOrUsername: string,
  viewerUserId?: string | null
) {
  const { users } = await getSocialDirectory(viewerUserId);
  const target = users.find(
    (u) =>
      u.userId === targetIdOrUsername ||
      (u.username && u.username.toLowerCase() === targetIdOrUsername.toLowerCase())
  );
  if (!target) return null;

  const isSelf = viewerUserId === target.userId;
  if (!target.publicProfile && !isSelf) {
    return {
      user: {
        ...target,
        bio: "",
      },
      isPrivate: true,
      publicPlaylists: [],
      recentTracks: [],
    };
  }

  const { uuidIds, textIds } = await resolveUserIdentity(target.userId);
  const allIds = Array.from(new Set([target.userId, ...uuidIds, ...textIds]));

  const { data: playlists } = await supabaseAdmin
    .from("playlists")
    .select("id, title, description, cover_url, slug, visibility, created_at")
    .in("user_id", allIds)
    .eq("visibility", "public")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(12);

  let recentTracks: Array<{
    id: string;
    title: string;
    artist: string;
    cover_url: string;
    played_at: string;
  }> = [];

  if (target.showActivity || isSelf) {
    const { data: recent } = await supabaseAdmin
      .from("recently_played")
      .select("played_at, songs(id, title, artist, cover_url)")
      .in("user_id", allIds)
      .order("played_at", { ascending: false })
      .limit(8);

    recentTracks = (recent || [])
      .map((r) => {
        const s = r.songs as unknown as { id?: string; title?: string; artist?: string; cover_url?: string } | null;
        if (!s?.id || !s?.title) return null;
        return {
          id: String(s.id),
          title: s.title,
          artist: s.artist || "TuneX Artist",
          cover_url: s.cover_url || "/covers/default.png",
          played_at: String(r.played_at),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }

  return {
    user: target,
    isPrivate: false,
    publicPlaylists: playlists || [],
    recentTracks,
  };
}
