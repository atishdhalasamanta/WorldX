"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";
import {
  ALL_CREDIT_ROLES,
  CORE_CREDIT_ROLES,
  findDuplicateCreditConflicts,
  getCreditRoleMeta,
  type CreditRoleCategory,
  type CreditVerificationStatus,
  type SongCreditInput,
} from "@/lib/credits/types";

export interface ContributorCredit {
  id?: string;
  role: string;
  role_category: CreditRoleCategory;
  official_role: string;
  name: string;
  artist_id?: string | null;
  artist_slug?: string | null;
  photo_url?: string | null;
  artist_verified?: boolean;
  source: string;
  source_url?: string | null;
  verification_status: CreditVerificationStatus;
  verified_at?: string | null;
  position: number;
  notes?: string | null;
}

export interface SongCreditsResponse {
  songId: string;
  songTitle: string;
  primaryArtist: string;
  coverUrl?: string;
  album?: string;
  movieName?: string;
  releaseDate?: string;
  credits: ContributorCredit[];
  confirmedCredits: ContributorCredit[];
  unverifiedCredits: ContributorCredit[];
  missingRoles: CreditRoleCategory[];
  missingCoreRoles: CreditRoleCategory[];
}

const ROLE_ORDER: Record<CreditRoleCategory, number> = {
  singer: 0,
  featured_artist: 1,
  composer: 2,
  producer: 3,
  lyricist: 4,
  songwriter: 5,
  arranger: 6,
  remixer: 7,
};

function mapLegacyRoleToCategory(role: string): CreditRoleCategory {
  const lower = (role || "").toLowerCase().trim();
  if (lower === "featured" || lower === "featured_artist" || lower.includes("featured")) {
    return "featured_artist";
  }
  if (lower === "composer" || lower.includes("composer")) return "composer";
  if (lower === "producer" || lower.includes("producer")) return "producer";
  if (lower === "lyricist" || lower.includes("lyric")) return "lyricist";
  if (lower === "songwriter" || lower.includes("songwriter") || lower.includes("writer")) {
    return "songwriter";
  }
  if (lower === "arranger" || lower.includes("arranger")) return "arranger";
  if (lower === "remixer" || lower.includes("remix")) return "remixer";
  return "singer";
}

/**
 * Fetch real song credits and contributors from Supabase.
 * Never guesses or invents contributors.
 */
export async function getSongCredits(songId: string): Promise<SongCreditsResponse | null> {
  if (!songId) return null;

  try {
    const { data: song, error } = await supabaseAdmin
      .from("songs")
      .select(
        "id, title, artist, artist_id, featured_artists, composer, lyricist, album, movie_name, release_date, cover_url, image_url, language, genre",
      )
      .eq("id", songId)
      .maybeSingle();

    if (error || !song) {
      console.warn("[getSongCredits] Could not find song:", songId, error?.message);
      return null;
    }

    const { data: rows, error: creditsError } = await supabaseAdmin
      .from("song_credits")
      .select(
        `
        id,
        song_id,
        artist_id,
        contributor_name,
        role_category,
        official_role,
        source,
        source_url,
        verification_status,
        verified_at,
        position,
        notes,
        artists:artist_id (
          id,
          name,
          slug,
          photo_url,
          is_verified
        )
      `,
      )
      .eq("song_id", songId)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true });

    let credits: ContributorCredit[] = [];

    if (!creditsError && rows && rows.length > 0) {
      credits = rows
        .map((row) => {
          const artistObj = Array.isArray(row.artists) ? row.artists[0] : row.artists;
          const roleCategory = row.role_category as CreditRoleCategory;
          const officialRole = row.official_role || getCreditRoleMeta(roleCategory).label;
          return {
            id: String(row.id),
            role: officialRole,
            role_category: roleCategory,
            official_role: officialRole,
            name: row.contributor_name,
            artist_id: row.artist_id || null,
            artist_slug: artistObj?.slug || null,
            photo_url: artistObj?.photo_url || null,
            artist_verified: Boolean(artistObj?.is_verified),
            source: row.source || "manual_admin",
            source_url: row.source_url || null,
            verification_status: (row.verification_status || "unverified") as CreditVerificationStatus,
            verified_at: row.verified_at || null,
            position: typeof row.position === "number" ? row.position : 0,
            notes: row.notes || null,
          } satisfies ContributorCredit;
        })
        .sort((a, b) => {
          const roleDiff = (ROLE_ORDER[a.role_category] ?? 99) - (ROLE_ORDER[b.role_category] ?? 99);
          return roleDiff !== 0 ? roleDiff : a.position - b.position;
        });
    } else {
      // Fallback strictly to existing recorded song_artists / songs columns if song_credits has no rows for this track yet
      const { data: saRows } = await supabaseAdmin
        .from("song_artists")
        .select(
          `
          artist_id,
          position,
          role,
          artists:artist_id (
            id,
            name,
            slug,
            photo_url,
            is_verified
          )
        `,
        )
        .eq("song_id", songId)
        .order("position", { ascending: true });

      if (saRows && saRows.length > 0) {
        const mappedCredits: ContributorCredit[] = [];
        for (let idx = 0; idx < saRows.length; idx++) {
          const sa = saRows[idx];
          const artistObj = Array.isArray(sa.artists) ? sa.artists[0] : sa.artists;
          if (!artistObj?.name) continue;
          const roleCategory = mapLegacyRoleToCategory(sa.role);
          const officialRole = getCreditRoleMeta(roleCategory).label;
          mappedCredits.push({
            role: officialRole,
            role_category: roleCategory,
            official_role: officialRole,
            name: String(artistObj.name),
            artist_id: sa.artist_id ? String(sa.artist_id) : null,
            artist_slug: artistObj.slug ? String(artistObj.slug) : null,
            photo_url: artistObj.photo_url ? String(artistObj.photo_url) : null,
            artist_verified: Boolean(artistObj.is_verified),
            source: "legacy_song_artists",
            source_url: null,
            verification_status: "unverified",
            verified_at: null,
            position: typeof sa.position === "number" ? sa.position : idx,
            notes: "Recorded in song_artists; pending verification",
          });
        }
        credits = mappedCredits;
      }
    }

    const confirmedCredits = credits.filter((c) => c.verification_status === "verified");
    const unverifiedCredits = credits.filter((c) => c.verification_status !== "verified");

    const presentRoles = new Set(credits.map((c) => c.role_category));
    const missingRoles = ALL_CREDIT_ROLES.filter((r) => !presentRoles.has(r));
    const missingCoreRoles = CORE_CREDIT_ROLES.filter((r) => !presentRoles.has(r));

    return {
      songId: String(song.id),
      songTitle: String(song.title),
      primaryArtist: String(song.artist || ""),
      coverUrl: song.cover_url || song.image_url || undefined,
      album: song.album || undefined,
      movieName: song.movie_name || undefined,
      releaseDate: song.release_date || undefined,
      credits,
      confirmedCredits,
      unverifiedCredits,
      missingRoles,
      missingCoreRoles,
    };
  } catch (err) {
    console.error("[getSongCredits] Error:", err);
    return null;
  }
}

/**
 * Admin-authenticated helper to save credits atomically for a song.
 */
export async function saveSongCredits(
  songId: string,
  credits: Array<Partial<ContributorCredit>>,
): Promise<{ success: boolean; error?: string }> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthorized: admin access required" };
  }
  if (!songId) {
    return { success: false, error: "Song ID required" };
  }

  try {
    const normalizedInputs: SongCreditInput[] = credits
      .filter((c) => Boolean(c.name && c.name.trim()))
      .map((c, idx) => {
        const roleCategory = c.role_category || mapLegacyRoleToCategory(c.role || "singer");
        const officialRole = (c.official_role || c.role || getCreditRoleMeta(roleCategory).label).trim();
        return {
          id: c.id || null,
          artist_id: c.artist_id || null,
          contributor_name: c.name!.trim(),
          role_category: roleCategory,
          official_role: officialRole,
          source: (c.source || "manual_admin").trim(),
          source_url: c.source_url || null,
          verification_status: (c.verification_status || "unverified") as CreditVerificationStatus,
          position: typeof c.position === "number" ? c.position : idx,
          notes: c.notes || null,
        };
      });

    const conflicts = findDuplicateCreditConflicts(normalizedInputs);
    if (conflicts.length > 0) {
      return { success: false, error: conflicts[0] };
    }

    const { error: rpcError } = await supabaseAdmin.rpc("save_song_credits_atomic", {
      p_song_id: songId,
      p_credits: normalizedInputs,
      p_admin_id: admin.id,
    });

    if (rpcError) {
      return { success: false, error: rpcError.message };
    }

    revalidatePath("/admin/song-credits");
    revalidatePath("/admin/songs");
    revalidatePath("/");

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to save credits";
    return { success: false, error: msg };
  }
}
