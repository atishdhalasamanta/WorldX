import { supabaseAdmin } from "@/lib/supabase/admin";

export interface ResolvedUserIdentity {
  /**
   * IDs safe for text columns (likes, artist_follows, playlists, user_presence).
   * May include Clerk ID ('user_...') and/or Supabase profile UUID.
   */
  textIds: string[];
  /**
   * IDs safe for UUID columns (history, favorites, recently_played).
   * Contains ONLY valid RFC 4122 UUID strings.
   */
  uuidIds: string[];
  /**
   * Single primary UUID if available, or null.
   */
  primaryUuid: string | null;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function resolveUserIdentity(userId: string | null | undefined): Promise<ResolvedUserIdentity> {
  if (!userId || typeof userId !== "string") {
    return { textIds: [], uuidIds: [], primaryUuid: null };
  }

  const cleanUserId = userId.trim();
  const isUuid = UUID_REGEX.test(cleanUserId);
  const textIds = new Set<string>([cleanUserId]);
  const uuidIds = new Set<string>();

  if (isUuid) {
    uuidIds.add(cleanUserId);
    try {
      const { data } = await supabaseAdmin
        .from("profiles")
        .select("clerk_user_id")
        .eq("id", cleanUserId)
        .maybeSingle();
      if (data?.clerk_user_id) {
        textIds.add(data.clerk_user_id);
      }
    } catch {
      // Non-fatal fallback
    }
  } else {
    try {
      const { data } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("clerk_user_id", cleanUserId)
        .maybeSingle();
      if (data?.id && UUID_REGEX.test(data.id)) {
        uuidIds.add(data.id);
        textIds.add(data.id);
      }
    } catch {
      // Non-fatal fallback
    }
  }

  const uuidList = Array.from(uuidIds);
  return {
    textIds: Array.from(textIds),
    uuidIds: uuidList,
    primaryUuid: uuidList[0] || null,
  };
}
