"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";
import { logAdminActivity } from "@/lib/admin-activity";
import {
  ALL_CREDIT_ROLES,
  CORE_CREDIT_ROLES,
  findDuplicateCreditConflicts,
  getCreditRoleMeta,
  normalizeCreditContributorName,
  type CreditRoleCategory,
  type CreditVerificationStatus,
  type SongCreditInput,
  type SongCreditRecord,
} from "@/lib/credits/types";
import {
  artistNameSimilarity,
  compactArtistKey,
  generateArtistSlug,
} from "@/lib/artists/normalization";

export interface AdminArtistDirectoryItem {
  id: string;
  name: string;
  display_name: string | null;
  normalized_name: string;
  slug: string | null;
  photo_url: string | null;
  is_verified: boolean;
  verification_status: string | null;
  aliases: string[];
}

export interface AdminSongCreditRow {
  id: string;
  title: string;
  artist: string;
  artist_id: string | null;
  album: string | null;
  movie_name: string | null;
  genre: string | null;
  language: string | null;
  release_date: string | null;
  cover_url: string | null;
  published: boolean;
  status: string;
  featured_artists: string | null;
  composer: string | null;
  lyricist: string | null;
  created_at: string;
  updated_at: string;
  credits: SongCreditRecord[];
  confirmedCredits: SongCreditRecord[];
  unverifiedCredits: SongCreditRecord[];
  disputedCredits: SongCreditRecord[];
  missingCoreRoles: CreditRoleCategory[];
  missingAllRoles: CreditRoleCategory[];
  totalCredits: number;
  verifiedCount: number;
  unverifiedCount: number;
  disputedCount: number;
  linkedArtistCount: number;
  unlinkedCount: number;
  verificationCoverage: number;
}

export interface AdminSongCreditsMetrics {
  totalSongs: number;
  totalCredits: number;
  verifiedCredits: number;
  unverifiedCredits: number;
  pendingReviewCredits: number;
  disputedCredits: number;
  linkedCredits: number;
  unlinkedCredits: number;
  songsFullyVerified: number;
  songsWithAnyVerified: number;
  songsWithMissingCoreCredits: number;
  songsWithZeroCredits: number;
  roleCounts: Record<CreditRoleCategory, number>;
}

export interface SongCreditsQueryParams {
  search?: string;
  statusFilter?:
    | "all"
    | "missing_credits"
    | "unverified"
    | "fully_verified"
    | "disputed"
    | "unlinked_artists"
    | "no_credits";
  missingRoleFilter?: "all" | CreditRoleCategory;
  roleFilter?: "all" | CreditRoleCategory;
  sourceFilter?: string;
  publishedFilter?: "all" | "published" | "unpublished";
  sortBy?:
    | "created_at"
    | "title"
    | "credits_count"
    | "verified_ratio"
    | "missing_count";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface AdminSongCreditsWorkspaceResult {
  success: boolean;
  error?: string;
  songs?: AdminSongCreditRow[];
  totalCount?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
  metrics?: AdminSongCreditsMetrics;
  artists?: AdminArtistDirectoryItem[];
  availableSources?: string[];
}

async function fetchAllActiveArtists(): Promise<AdminArtistDirectoryItem[]> {
  const allRows: AdminArtistDirectoryItem[] = [];
  const batchSize = 1000;

  for (let page = 0; ; page++) {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .select(
        "id, name, display_name, normalized_name, slug, photo_url, is_verified, verification_status, aliases",
      )
      .is("deleted_at", null)
      .order("is_verified", { ascending: false })
      .order("name", { ascending: true })
      .range(page * batchSize, (page + 1) * batchSize - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;

    for (const row of data) {
      allRows.push({
        id: String(row.id),
        name: String(row.name),
        display_name: row.display_name ? String(row.display_name) : null,
        normalized_name:
          normalizeCreditContributorName(
            String(row.normalized_name || row.name),
          ) || String(row.name).toLowerCase(),
        slug: row.slug ? String(row.slug) : null,
        photo_url: row.photo_url ? String(row.photo_url) : null,
        is_verified: Boolean(row.is_verified),
        verification_status: row.verification_status
          ? String(row.verification_status)
          : null,
        aliases: Array.isArray(row.aliases)
          ? row.aliases.map((a) => String(a))
          : [],
      });
    }

    if (data.length < batchSize) break;
  }

  return allRows;
}

async function fetchAllActiveSongs(): Promise<Array<Record<string, unknown>>> {
  const allSongs: Array<Record<string, unknown>> = [];
  const batchSize = 1000;

  for (let page = 0; ; page++) {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select(
        `
        id,
        title,
        artist,
        artist_id,
        album,
        movie_name,
        genre,
        language,
        release_date,
        cover_url,
        image_url,
        thumbnail_url,
        published,
        status,
        featured_artists,
        composer,
        lyricist,
        created_at,
        updated_at,
        movies!left (
          id,
          name,
          poster_url
        )
      `,
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .range(page * batchSize, (page + 1) * batchSize - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;
    allSongs.push(...(data as Array<Record<string, unknown>>));
    if (data.length < batchSize) break;
  }

  return allSongs;
}

async function fetchAllSongCredits(): Promise<SongCreditRecord[]> {
  const allCredits: SongCreditRecord[] = [];
  const batchSize = 1000;

  for (let page = 0; ; page++) {
    const { data, error } = await supabaseAdmin
      .from("song_credits")
      .select(
        `
        id,
        song_id,
        artist_id,
        contributor_name,
        normalized_name,
        role_category,
        official_role,
        source,
        source_url,
        verification_status,
        verified_by,
        verified_at,
        position,
        notes,
        created_at,
        updated_at,
        artists:artist_id (
          id,
          name,
          display_name,
          slug,
          photo_url,
          is_verified,
          verification_status
        )
      `,
      )
      .order("position", { ascending: true })
      .order("created_at", { ascending: true })
      .range(page * batchSize, (page + 1) * batchSize - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;

    for (const row of data) {
      const artistObj = Array.isArray(row.artists) ? row.artists[0] : row.artists;
      allCredits.push({
        id: String(row.id),
        song_id: String(row.song_id),
        artist_id: row.artist_id ? String(row.artist_id) : null,
        contributor_name: String(row.contributor_name),
        normalized_name: String(row.normalized_name),
        role_category: row.role_category as CreditRoleCategory,
        official_role: String(row.official_role),
        source: String(row.source || "manual_admin"),
        source_url: row.source_url ? String(row.source_url) : null,
        verification_status: (row.verification_status ||
          "unverified") as CreditVerificationStatus,
        verified_by: row.verified_by ? String(row.verified_by) : null,
        verified_at: row.verified_at ? String(row.verified_at) : null,
        position: typeof row.position === "number" ? row.position : 0,
        notes: row.notes ? String(row.notes) : null,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
        artist: artistObj
          ? {
              id: String(artistObj.id),
              name: String(artistObj.name),
              display_name: artistObj.display_name
                ? String(artistObj.display_name)
                : null,
              slug: artistObj.slug ? String(artistObj.slug) : null,
              photo_url: artistObj.photo_url
                ? String(artistObj.photo_url)
                : null,
              is_verified: Boolean(artistObj.is_verified),
              verification_status: artistObj.verification_status
                ? String(artistObj.verification_status)
                : null,
            }
          : null,
      });
    }

    if (data.length < batchSize) break;
  }

  return allCredits;
}

function buildSongCreditRow(
  rawSong: Record<string, unknown>,
  songCredits: SongCreditRecord[],
): AdminSongCreditRow {
  const movieObj = rawSong.movies as
    | { id?: string; name?: string; poster_url?: string | null }
    | null
    | undefined;

  const confirmedCredits = songCredits.filter(
    (c) => c.verification_status === "verified",
  );
  const unverifiedCredits = songCredits.filter(
    (c) =>
      c.verification_status === "unverified" ||
      c.verification_status === "pending_review",
  );
  const disputedCredits = songCredits.filter(
    (c) => c.verification_status === "disputed",
  );

  // A role is considered covered by confirmed credits only if a verified credit exists,
  // and recorded if ANY credit exists. We expose missingAllRoles (no credit at all) AND
  // missingCoreRoles (core roles with no confirmed/recorded credit).
  const recordedRoles = new Set(songCredits.map((c) => c.role_category));
  const missingCoreRoles = CORE_CREDIT_ROLES.filter(
    (r) => !recordedRoles.has(r),
  );
  const missingAllRoles = ALL_CREDIT_ROLES.filter((r) => !recordedRoles.has(r));

  const totalCredits = songCredits.length;
  const verifiedCount = confirmedCredits.length;
  const unverifiedCount = unverifiedCredits.length;
  const disputedCount = disputedCredits.length;
  const linkedArtistCount = songCredits.filter((c) =>
    Boolean(c.artist_id),
  ).length;
  const unlinkedCount = totalCredits - linkedArtistCount;
  const verificationCoverage =
    totalCredits > 0 ? Math.round((verifiedCount / totalCredits) * 100) : 0;

  return {
    id: String(rawSong.id),
    title: String(rawSong.title || "Untitled"),
    artist: String(rawSong.artist || ""),
    artist_id: rawSong.artist_id ? String(rawSong.artist_id) : null,
    album: rawSong.album ? String(rawSong.album) : null,
    movie_name: rawSong.movie_name
      ? String(rawSong.movie_name)
      : movieObj?.name || null,
    genre: rawSong.genre ? String(rawSong.genre) : null,
    language: rawSong.language ? String(rawSong.language) : null,
    release_date: rawSong.release_date ? String(rawSong.release_date) : null,
    cover_url:
      (rawSong.cover_url as string | null) ||
      (rawSong.image_url as string | null) ||
      (rawSong.thumbnail_url as string | null) ||
      movieObj?.poster_url ||
      null,
    published: Boolean(rawSong.published),
    status: String(rawSong.status || "active"),
    featured_artists: rawSong.featured_artists
      ? String(rawSong.featured_artists)
      : null,
    composer: rawSong.composer ? String(rawSong.composer) : null,
    lyricist: rawSong.lyricist ? String(rawSong.lyricist) : null,
    created_at: String(rawSong.created_at || ""),
    updated_at: String(rawSong.updated_at || ""),
    credits: songCredits,
    confirmedCredits,
    unverifiedCredits,
    disputedCredits,
    missingCoreRoles,
    missingAllRoles,
    totalCredits,
    verifiedCount,
    unverifiedCount,
    disputedCount,
    linkedArtistCount,
    unlinkedCount,
    verificationCoverage,
  };
}

function findExactArtistInDirectory(
  name: string,
  artists: AdminArtistDirectoryItem[],
): AdminArtistDirectoryItem | null {
  const norm = normalizeCreditContributorName(name);
  if (!norm) return null;
  const compact = compactArtistKey(name);

  for (const artist of artists) {
    if (artist.normalized_name === norm) return artist;
    if (normalizeCreditContributorName(artist.name) === norm) return artist;
    if (
      artist.display_name &&
      normalizeCreditContributorName(artist.display_name) === norm
    ) {
      return artist;
    }
    if (
      artist.aliases.some(
        (al) => normalizeCreditContributorName(al) === norm,
      )
    ) {
      return artist;
    }
  }

  if (compact.length >= 4) {
    for (const artist of artists) {
      if (compactArtistKey(artist.name) === compact) return artist;
    }
  }

  return null;
}

export async function getAdminSongCreditsWorkspace(
  params: SongCreditsQueryParams = {},
): Promise<AdminSongCreditsWorkspaceResult> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthorized: admin access required" };
  }

  try {
    const [rawSongs, allCredits, artists] = await Promise.all([
      fetchAllActiveSongs(),
      fetchAllSongCredits(),
      fetchAllActiveArtists(),
    ]);

    const creditsBySong = new Map<string, SongCreditRecord[]>();
    const sourcesSet = new Set<string>();

    for (const credit of allCredits) {
      if (!creditsBySong.has(credit.song_id)) {
        creditsBySong.set(credit.song_id, []);
      }
      creditsBySong.get(credit.song_id)!.push(credit);
      if (credit.source) sourcesSet.add(credit.source);
    }

    const allRows: AdminSongCreditRow[] = rawSongs.map((raw) =>
      buildSongCreditRow(raw, creditsBySong.get(String(raw.id)) || []),
    );

    // Compute catalog-wide metrics
    const roleCounts: Record<CreditRoleCategory, number> = {
      singer: 0,
      featured_artist: 0,
      composer: 0,
      producer: 0,
      lyricist: 0,
      songwriter: 0,
      arranger: 0,
      remixer: 0,
    };

    let verifiedCredits = 0;
    let unverifiedCredits = 0;
    let pendingReviewCredits = 0;
    let disputedCredits = 0;
    let linkedCredits = 0;
    let unlinkedCredits = 0;

    for (const c of allCredits) {
      if (roleCounts[c.role_category] !== undefined) {
        roleCounts[c.role_category] += 1;
      }
      if (c.verification_status === "verified") verifiedCredits += 1;
      else if (c.verification_status === "pending_review")
        pendingReviewCredits += 1;
      else if (c.verification_status === "disputed") disputedCredits += 1;
      else unverifiedCredits += 1;

      if (c.artist_id) linkedCredits += 1;
      else unlinkedCredits += 1;
    }

    const metrics: AdminSongCreditsMetrics = {
      totalSongs: allRows.length,
      totalCredits: allCredits.length,
      verifiedCredits,
      unverifiedCredits,
      pendingReviewCredits,
      disputedCredits,
      linkedCredits,
      unlinkedCredits,
      songsFullyVerified: allRows.filter(
        (s) => s.totalCredits > 0 && s.verifiedCount === s.totalCredits,
      ).length,
      songsWithAnyVerified: allRows.filter((s) => s.verifiedCount > 0).length,
      songsWithMissingCoreCredits: allRows.filter(
        (s) => s.missingCoreRoles.length > 0,
      ).length,
      songsWithZeroCredits: allRows.filter((s) => s.totalCredits === 0).length,
      roleCounts,
    };

    // Apply search & filters
    const q = (params.search || "").trim().toLowerCase();
    const statusFilter = params.statusFilter || "all";
    const missingRoleFilter = params.missingRoleFilter || "all";
    const roleFilter = params.roleFilter || "all";
    const sourceFilter = params.sourceFilter || "all";
    const publishedFilter = params.publishedFilter || "all";

    let filtered = allRows.filter((song) => {
      if (publishedFilter === "published" && !song.published) return false;
      if (publishedFilter === "unpublished" && song.published) return false;

      if (statusFilter === "missing_credits" && song.missingCoreRoles.length === 0) {
        return false;
      }
      if (
        statusFilter === "unverified" &&
        song.unverifiedCount === 0 &&
        song.totalCredits > 0
      ) {
        return false;
      }
      if (
        statusFilter === "fully_verified" &&
        (song.totalCredits === 0 || song.verifiedCount !== song.totalCredits)
      ) {
        return false;
      }
      if (statusFilter === "disputed" && song.disputedCount === 0) {
        return false;
      }
      if (statusFilter === "unlinked_artists" && song.unlinkedCount === 0) {
        return false;
      }
      if (statusFilter === "no_credits" && song.totalCredits > 0) {
        return false;
      }

      if (
        missingRoleFilter !== "all" &&
        !song.missingAllRoles.includes(missingRoleFilter)
      ) {
        return false;
      }

      if (
        roleFilter !== "all" &&
        !song.credits.some((c) => c.role_category === roleFilter)
      ) {
        return false;
      }

      if (
        sourceFilter !== "all" &&
        !song.credits.some((c) => c.source === sourceFilter)
      ) {
        return false;
      }

      if (q) {
        const matchesSong =
          song.title.toLowerCase().includes(q) ||
          song.artist.toLowerCase().includes(q) ||
          (song.album || "").toLowerCase().includes(q) ||
          (song.movie_name || "").toLowerCase().includes(q) ||
          (song.genre || "").toLowerCase().includes(q);

        const matchesCredits = song.credits.some(
          (c) =>
            c.contributor_name.toLowerCase().includes(q) ||
            c.official_role.toLowerCase().includes(q) ||
            (c.artist?.name || "").toLowerCase().includes(q) ||
            c.source.toLowerCase().includes(q),
        );

        if (!matchesSong && !matchesCredits) return false;
      }

      return true;
    });

    // Apply sorting
    const sortBy = params.sortBy || "created_at";
    const sortOrder = params.sortOrder || "desc";
    const dir = sortOrder === "asc" ? 1 : -1;

    filtered = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "title":
          return a.title.localeCompare(b.title) * dir;
        case "credits_count":
          return (a.totalCredits - b.totalCredits) * dir;
        case "verified_ratio":
          return (a.verificationCoverage - b.verificationCoverage) * dir;
        case "missing_count":
          return (
            (a.missingCoreRoles.length - b.missingCoreRoles.length) * dir ||
            (a.missingAllRoles.length - b.missingAllRoles.length) * dir
          );
        case "created_at":
        default:
          return (
            (new Date(a.created_at).getTime() -
              new Date(b.created_at).getTime()) *
            dir
          );
      }
    });

    // Paginate
    const pageSize = Math.min(100, Math.max(5, params.pageSize || 15));
    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const page = Math.min(totalPages, Math.max(1, params.page || 1));
    const startIdx = (page - 1) * pageSize;
    const paginatedSongs = filtered.slice(startIdx, startIdx + pageSize);

    return {
      success: true,
      songs: paginatedSongs,
      totalCount,
      page,
      pageSize,
      totalPages,
      metrics,
      artists,
      availableSources: Array.from(sourcesSet).sort(),
    };
  } catch (err) {
    console.error("[admin/song-credits] getAdminSongCreditsWorkspace error:", err);
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to load song credits workspace",
    };
  }
}

export async function getAdminSongCreditDetail(songId: string): Promise<{
  success: boolean;
  song?: AdminSongCreditRow;
  error?: string;
}> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthorized: admin access required" };
  }
  if (!songId) {
    return { success: false, error: "Song ID is required" };
  }

  try {
    const [songRes, creditsRes] = await Promise.all([
      supabaseAdmin
        .from("songs")
        .select(
          `
          id, title, artist, artist_id, album, movie_name, genre, language,
          release_date, cover_url, image_url, thumbnail_url, published, status,
          featured_artists, composer, lyricist, created_at, updated_at,
          movies!left (id, name, poster_url)
        `,
        )
        .eq("id", songId)
        .is("deleted_at", null)
        .maybeSingle(),
      supabaseAdmin
        .from("song_credits")
        .select(
          `
          id, song_id, artist_id, contributor_name, normalized_name,
          role_category, official_role, source, source_url, verification_status,
          verified_by, verified_at, position, notes, created_at, updated_at,
          artists:artist_id (
            id, name, display_name, slug, photo_url, is_verified, verification_status
          )
        `,
        )
        .eq("song_id", songId)
        .order("position", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

    if (songRes.error || !songRes.data) {
      return {
        success: false,
        error: songRes.error?.message || "Song not found",
      };
    }

    const credits: SongCreditRecord[] = (creditsRes.data || []).map((row) => {
      const artistObj = Array.isArray(row.artists) ? row.artists[0] : row.artists;
      return {
        id: String(row.id),
        song_id: String(row.song_id),
        artist_id: row.artist_id ? String(row.artist_id) : null,
        contributor_name: String(row.contributor_name),
        normalized_name: String(row.normalized_name),
        role_category: row.role_category as CreditRoleCategory,
        official_role: String(row.official_role),
        source: String(row.source || "manual_admin"),
        source_url: row.source_url ? String(row.source_url) : null,
        verification_status: (row.verification_status ||
          "unverified") as CreditVerificationStatus,
        verified_by: row.verified_by ? String(row.verified_by) : null,
        verified_at: row.verified_at ? String(row.verified_at) : null,
        position: typeof row.position === "number" ? row.position : 0,
        notes: row.notes ? String(row.notes) : null,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
        artist: artistObj
          ? {
              id: String(artistObj.id),
              name: String(artistObj.name),
              display_name: artistObj.display_name
                ? String(artistObj.display_name)
                : null,
              slug: artistObj.slug ? String(artistObj.slug) : null,
              photo_url: artistObj.photo_url
                ? String(artistObj.photo_url)
                : null,
              is_verified: Boolean(artistObj.is_verified),
              verification_status: artistObj.verification_status
                ? String(artistObj.verification_status)
                : null,
            }
          : null,
      };
    });

    return {
      success: true,
      song: buildSongCreditRow(
        songRes.data as unknown as Record<string, unknown>,
        credits,
      ),
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to load song credit detail",
    };
  }
}

export async function createOrLinkArtistForCredit(rawName: string): Promise<{
  success: boolean;
  artist?: AdminArtistDirectoryItem;
  createdNew?: boolean;
  matchMethod?: string;
  nearDuplicates?: Array<{ id: string; name: string; similarity: number }>;
  error?: string;
}> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthorized: admin access required" };
  }

  const trimmed = rawName.replace(/\s+/g, " ").trim();
  if (!trimmed) {
    return { success: false, error: "Artist name cannot be empty" };
  }

  try {
    const directory = await fetchAllActiveArtists();
    const exactMatch = findExactArtistInDirectory(trimmed, directory);
    if (exactMatch) {
      return {
        success: true,
        artist: exactMatch,
        createdNew: false,
        matchMethod: "matched_existing",
      };
    }

    const norm = normalizeCreditContributorName(trimmed);
    const nearDuplicates = directory
      .map((a) => ({
        id: a.id,
        name: a.name,
        similarity: artistNameSimilarity(norm, a.normalized_name),
      }))
      .filter((item) => item.similarity >= 0.84)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 3);

    const baseSlug = generateArtistSlug(trimmed);
    const { data: rpcRows, error: rpcErr } = await supabaseAdmin.rpc(
      "resolve_or_create_artist",
      {
        p_display_name: trimmed,
        p_normalized_name: norm,
        p_base_slug: baseSlug,
        p_aliases: [],
        p_external_ids: {},
        p_source: "manual",
        p_duplicate_warning:
          nearDuplicates.length > 0
            ? {
                detected_at: new Date().toISOString(),
                candidates: nearDuplicates.map((d) => ({
                  artist_id: d.id,
                  name: d.name,
                  similarity: Number(d.similarity.toFixed(3)),
                  reason: "Near duplicate detected during credit linking",
                })),
              }
            : null,
      },
    );

    if (rpcErr || !rpcRows || rpcRows.length === 0) {
      return {
        success: false,
        error: rpcErr?.message || "Failed to resolve or create artist",
      };
    }

    const row = rpcRows[0] as {
      artist_id: string;
      artist_name: string;
      artist_slug: string | null;
      created_new: boolean;
      match_method: string;
    };

    const { data: artistRow } = await supabaseAdmin
      .from("artists")
      .select(
        "id, name, display_name, normalized_name, slug, photo_url, is_verified, verification_status, aliases",
      )
      .eq("id", row.artist_id)
      .single();

    if (row.created_new) {
      await logAdminActivity({
        adminId: admin.id,
        action: "artist_created_from_credits",
        description: `Created artist "${row.artist_name}" while linking song credits`,
        metadata: { artist_id: row.artist_id, name: row.artist_name },
      });
    }

    return {
      success: true,
      createdNew: row.created_new,
      matchMethod: row.match_method,
      nearDuplicates,
      artist: {
        id: String(artistRow?.id || row.artist_id),
        name: String(artistRow?.name || row.artist_name),
        display_name: artistRow?.display_name || row.artist_name,
        normalized_name: String(artistRow?.normalized_name || norm),
        slug: artistRow?.slug || row.artist_slug,
        photo_url: artistRow?.photo_url || null,
        is_verified: Boolean(artistRow?.is_verified),
        verification_status: artistRow?.verification_status || "pending",
        aliases: Array.isArray(artistRow?.aliases) ? artistRow.aliases : [],
      },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to link artist",
    };
  }
}

export async function saveAdminSongCredits(input: {
  songId: string;
  credits: Array<SongCreditInput & { allowUnlinked?: boolean }>;
}): Promise<{
  success: boolean;
  song?: AdminSongCreditRow;
  error?: string;
}> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthorized: admin access required" };
  }

  if (!input.songId) {
    return { success: false, error: "Song ID is required" };
  }

  try {
    const directory = await fetchAllActiveArtists();
    const artistById = new Map(directory.map((a) => [a.id, a]));

    const prepared: SongCreditInput[] = [];
    for (let idx = 0; idx < input.credits.length; idx++) {
      const item = input.credits[idx];
      const cleanName = (item.contributor_name || "").replace(/\s+/g, " ").trim();
      if (!cleanName) {
        return { success: false, error: "Contributor name cannot be empty" };
      }

      let resolvedArtistId = item.artist_id ? item.artist_id.trim() : null;
      if (resolvedArtistId && !artistById.has(resolvedArtistId)) {
        resolvedArtistId = null;
      }

      // Auto-link to existing artist wherever possible unless explicitly kept unlinked
      if (!resolvedArtistId && !item.allowUnlinked) {
        const matched = findExactArtistInDirectory(cleanName, directory);
        if (matched) {
          resolvedArtistId = matched.id;
        }
      }

      const officialRole = (
        item.official_role || getCreditRoleMeta(item.role_category).label
      )
        .replace(/\s+/g, " ")
        .trim();

      prepared.push({
        id: item.id || null,
        artist_id: resolvedArtistId,
        contributor_name: cleanName,
        role_category: item.role_category,
        official_role: officialRole,
        source: (item.source || "manual_admin").trim(),
        source_url: item.source_url?.trim() || null,
        verification_status: item.verification_status || "unverified",
        position: typeof item.position === "number" ? item.position : idx,
        notes: item.notes?.trim() || null,
      });
    }

    const conflicts = findDuplicateCreditConflicts(prepared);
    if (conflicts.length > 0) {
      return { success: false, error: conflicts[0] };
    }

    const { error: rpcError } = await supabaseAdmin.rpc(
      "save_song_credits_atomic",
      {
        p_song_id: input.songId,
        p_credits: prepared,
        p_admin_id: admin.id,
      },
    );

    if (rpcError) {
      return { success: false, error: rpcError.message };
    }

    const detail = await getAdminSongCreditDetail(input.songId);

    await logAdminActivity({
      adminId: admin.id,
      action: "song_credits_updated",
      description: `Updated ${prepared.length} credits for song "${detail.song?.title || input.songId}"`,
      metadata: {
        song_id: input.songId,
        credits_count: prepared.length,
        verified_count: prepared.filter((c) => c.verification_status === "verified").length,
      },
    });

    revalidatePath("/admin/song-credits");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/artists");
    revalidatePath("/");

    const linkedSlugs = new Set<string>();
    for (const c of prepared) {
      if (c.artist_id) {
        const a = artistById.get(c.artist_id);
        if (a?.slug) linkedSlugs.add(a.slug);
      }
    }
    for (const slug of linkedSlugs) {
      revalidatePath(`/artists/${slug}`);
    }

    return {
      success: true,
      song: detail.song,
    };
  } catch (err) {
    console.error("[admin/song-credits] saveAdminSongCredits error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save song credits",
    };
  }
}

export type BulkCreditOperation =
  | {
      mode: "add_credit";
      songIds: string[];
      credit: {
        artist_id?: string | null;
        contributor_name: string;
        role_category: CreditRoleCategory;
        official_role: string;
        source: string;
        source_url?: string | null;
        verification_status: CreditVerificationStatus;
        notes?: string | null;
        allowUnlinked?: boolean;
      };
    }
  | {
      mode: "verify_and_attribute";
      songIds: string[];
      targetRoleCategory: "all" | CreditRoleCategory;
      verification_status: CreditVerificationStatus;
      source?: string;
      source_url?: string | null;
      overwriteSource: boolean;
    }
  | {
      mode: "reassign_role";
      songIds: string[];
      matchArtistId?: string | null;
      matchContributorName?: string | null;
      fromRoleCategory: "all" | CreditRoleCategory;
      toRoleCategory: CreditRoleCategory;
      toOfficialRole: string;
      verification_status?: CreditVerificationStatus;
      source?: string;
    }
  | {
      mode: "remove_credits";
      songIds: string[];
      matchArtistId?: string | null;
      matchContributorName?: string | null;
      roleCategory: "all" | CreditRoleCategory;
    };

export async function bulkEditSongCredits(
  operation: BulkCreditOperation,
): Promise<{
  success: boolean;
  processedSongs: number;
  updatedSongs: number;
  creditsAffected: number;
  skippedDuplicates: number;
  errors: string[];
  error?: string;
}> {
  const admin = await getServerAdmin();
  if (!admin) {
    return {
      success: false,
      processedSongs: 0,
      updatedSongs: 0,
      creditsAffected: 0,
      skippedDuplicates: 0,
      errors: ["Unauthorized: admin access required"],
      error: "Unauthorized: admin access required",
    };
  }

  const uniqueSongIds = Array.from(
    new Set(operation.songIds.map((id) => id.trim()).filter(Boolean)),
  );
  if (uniqueSongIds.length === 0) {
    return {
      success: false,
      processedSongs: 0,
      updatedSongs: 0,
      creditsAffected: 0,
      skippedDuplicates: 0,
      errors: ["No songs selected"],
      error: "No songs selected",
    };
  }

  try {
    const directory = await fetchAllActiveArtists();
    const artistById = new Map(directory.map((a) => [a.id, a]));

    const { data: existingRows, error: fetchErr } = await supabaseAdmin
      .from("song_credits")
      .select("*")
      .in("song_id", uniqueSongIds)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true });

    if (fetchErr) throw fetchErr;

    const bySong = new Map<string, Array<Record<string, unknown>>>();
    for (const row of existingRows || []) {
      const sid = String(row.song_id);
      if (!bySong.has(sid)) bySong.set(sid, []);
      bySong.get(sid)!.push(row as Record<string, unknown>);
    }

    let updatedSongs = 0;
    let creditsAffected = 0;
    let skippedDuplicates = 0;
    const errors: string[] = [];

    for (const songId of uniqueSongIds) {
      const current = (bySong.get(songId) || []).map(
        (r): SongCreditInput => ({
          id: String(r.id),
          artist_id: r.artist_id ? String(r.artist_id) : null,
          contributor_name: String(r.contributor_name),
          role_category: r.role_category as CreditRoleCategory,
          official_role: String(r.official_role),
          source: String(r.source || "manual_admin"),
          source_url: r.source_url ? String(r.source_url) : null,
          verification_status: (r.verification_status ||
            "unverified") as CreditVerificationStatus,
          position: typeof r.position === "number" ? r.position : 0,
          notes: r.notes ? String(r.notes) : null,
        }),
      );

      let next = [...current];
      let songChanged = false;

      if (operation.mode === "add_credit") {
        const cleanName = operation.credit.contributor_name
          .replace(/\s+/g, " ")
          .trim();
        if (!cleanName) {
          return {
            success: false,
            processedSongs: 0,
            updatedSongs: 0,
            creditsAffected: 0,
            skippedDuplicates: 0,
            errors: ["Contributor name is required"],
            error: "Contributor name is required",
          };
        }

        let artistId = operation.credit.artist_id?.trim() || null;
        if (artistId && !artistById.has(artistId)) artistId = null;
        if (!artistId && !operation.credit.allowUnlinked) {
          const matched = findExactArtistInDirectory(cleanName, directory);
          if (matched) artistId = matched.id;
        }

        const norm = normalizeCreditContributorName(cleanName);
        const alreadyExists = next.some(
          (c) =>
            c.role_category === operation.credit.role_category &&
            ((artistId && c.artist_id === artistId) ||
              normalizeCreditContributorName(c.contributor_name) === norm),
        );

        if (alreadyExists) {
          skippedDuplicates += 1;
          continue;
        }

        next.push({
          id: null,
          artist_id: artistId,
          contributor_name: cleanName,
          role_category: operation.credit.role_category,
          official_role: (
            operation.credit.official_role ||
            getCreditRoleMeta(operation.credit.role_category).label
          ).trim(),
          source: operation.credit.source || "manual_admin",
          source_url: operation.credit.source_url?.trim() || null,
          verification_status: operation.credit.verification_status,
          position: next.length,
          notes: operation.credit.notes?.trim() || null,
        });
        songChanged = true;
        creditsAffected += 1;
      } else if (operation.mode === "verify_and_attribute") {
        next = next.map((c) => {
          if (
            operation.targetRoleCategory !== "all" &&
            c.role_category !== operation.targetRoleCategory
          ) {
            return c;
          }
          songChanged = true;
          creditsAffected += 1;
          return {
            ...c,
            verification_status: operation.verification_status,
            source:
              operation.overwriteSource && operation.source
                ? operation.source
                : c.source,
            source_url:
              operation.overwriteSource && operation.source_url !== undefined
                ? operation.source_url || null
                : c.source_url,
          };
        });
      } else if (operation.mode === "reassign_role") {
        const matchNorm = operation.matchContributorName
          ? normalizeCreditContributorName(operation.matchContributorName)
          : null;

        const updated: SongCreditInput[] = [];
        for (const c of next) {
          const matchesRole =
            operation.fromRoleCategory === "all" ||
            c.role_category === operation.fromRoleCategory;
          const matchesArtist = operation.matchArtistId
            ? c.artist_id === operation.matchArtistId
            : matchNorm
              ? normalizeCreditContributorName(c.contributor_name) === matchNorm
              : true;

          if (!matchesRole || !matchesArtist) {
            updated.push(c);
            continue;
          }

          const normName = normalizeCreditContributorName(c.contributor_name);
          const conflictInTarget = next.some(
            (other) =>
              other !== c &&
              other.role_category === operation.toRoleCategory &&
              ((c.artist_id && other.artist_id === c.artist_id) ||
                normalizeCreditContributorName(other.contributor_name) ===
                  normName),
          );

          if (conflictInTarget) {
            skippedDuplicates += 1;
            updated.push(c);
            continue;
          }

          songChanged = true;
          creditsAffected += 1;
          updated.push({
            ...c,
            role_category: operation.toRoleCategory,
            official_role:
              operation.toOfficialRole.trim() ||
              getCreditRoleMeta(operation.toRoleCategory).label,
            verification_status:
              operation.verification_status ?? c.verification_status,
            source: operation.source || c.source,
          });
        }
        next = updated;
      } else if (operation.mode === "remove_credits") {
        const matchNorm = operation.matchContributorName
          ? normalizeCreditContributorName(operation.matchContributorName)
          : null;

        const kept = next.filter((c) => {
          const matchesRole =
            operation.roleCategory === "all" ||
            c.role_category === operation.roleCategory;
          const matchesArtist = operation.matchArtistId
            ? c.artist_id === operation.matchArtistId
            : matchNorm
              ? normalizeCreditContributorName(c.contributor_name) === matchNorm
              : true;

          if (matchesRole && matchesArtist) {
            songChanged = true;
            creditsAffected += 1;
            return false;
          }
          return true;
        });
        next = kept.map((c, idx) => ({ ...c, position: idx }));
      }

      if (!songChanged) continue;

      const conflicts = findDuplicateCreditConflicts(next);
      if (conflicts.length > 0) {
        errors.push(`Song ${songId}: ${conflicts[0]}`);
        continue;
      }

      const { error: rpcErr } = await supabaseAdmin.rpc(
        "save_song_credits_atomic",
        {
          p_song_id: songId,
          p_credits: next,
          p_admin_id: admin.id,
        },
      );

      if (rpcErr) {
        errors.push(`Song ${songId}: ${rpcErr.message}`);
      } else {
        updatedSongs += 1;
      }
    }

    await logAdminActivity({
      adminId: admin.id,
      action: `song_credits_bulk_${operation.mode}`,
      description: `Bulk credit edit (${operation.mode}) across ${uniqueSongIds.length} songs (${updatedSongs} updated, ${creditsAffected} credits affected)`,
      metadata: {
        mode: operation.mode,
        song_count: uniqueSongIds.length,
        updated_songs: updatedSongs,
        credits_affected: creditsAffected,
        skipped_duplicates: skippedDuplicates,
      },
    });

    revalidatePath("/admin/song-credits");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/artists");
    revalidatePath("/");

    return {
      success: errors.length === 0 || updatedSongs > 0,
      processedSongs: uniqueSongIds.length,
      updatedSongs,
      creditsAffected,
      skippedDuplicates,
      errors,
      error: errors.length > 0 && updatedSongs === 0 ? errors[0] : undefined,
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Bulk credit edit failed";
    return {
      success: false,
      processedSongs: uniqueSongIds.length,
      updatedSongs: 0,
      creditsAffected: 0,
      skippedDuplicates: 0,
      errors: [msg],
      error: msg,
    };
  }
}
