import "server-only";

import { after } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  type ArtistRole,
  ROLE_PRIORITY,
  artistNameSimilarity,
  compactArtistKey,
  extractSongArtistCredits,
  generateArtistSlug,
  normalizeArtistName,
} from "./normalization";
import { enrichArtistsSafely } from "./enrichment";

export interface IndexedArtist {
  id: string;
  name: string;
  display_name: string | null;
  normalized_name: string | null;
  slug: string | null;
  aliases: string[] | null;
  external_ids: Record<string, unknown> | null;
}

export interface DuplicateCandidate {
  artist_id: string;
  name: string;
  slug: string | null;
  similarity: number;
  reason: string;
}

export interface DuplicateWarningPayload {
  detected_at: string;
  candidates: DuplicateCandidate[];
}

export interface ArtistIndexSnapshot {
  artists: IndexedArtist[];
  knownNamesSet: Set<string>;
  byNormalized: Map<string, IndexedArtist>;
  byCompact: Map<string, IndexedArtist>;
  byAlias: Map<string, IndexedArtist>;
  byExternalId: Map<string, IndexedArtist>;
}

export interface ResolveSongArtistsOptions {
  songId?: string | null;
  artist?: string | null;
  artist_id?: string | null;
  artist_ids?: string[] | null;
  manual_artists?: string[] | null;
  featured_artists?: string | null;
  composer?: string | null;
  producer?: string | null;
  lyricist?: string | null;
  credits?: Array<{ role?: string; name?: string }> | null;
  external_ids_by_name?: Record<string, Record<string, string>>;
  source?: "song_upload" | "bulk_import" | "movie_song" | "song_edit" | "manual";
  adminId?: string | null;
  enrichInBackground?: boolean;
  indexSnapshot?: ArtistIndexSnapshot;
}

export interface ResolvedArtistLink {
  artist_id: string;
  name: string;
  slug: string | null;
  role: ArtistRole;
  roles: ArtistRole[];
  position: number;
  created_new: boolean;
  match_method: string;
  duplicate_warning?: DuplicateWarningPayload | null;
}

export interface ResolveSongArtistsResult {
  primaryArtistId: string | null;
  primaryArtistName: string | null;
  artistIds: string[];
  links: ResolvedArtistLink[];
  createdArtists: Array<{ id: string; name: string; slug: string | null }>;
  matchedArtists: Array<{ id: string; name: string; method: string }>;
  duplicateWarnings: Array<{ artistId: string; artistName: string; candidates: DuplicateCandidate[] }>;
}

function registerIndexedArtistInSnapshot(
  snapshot: ArtistIndexSnapshot,
  artist: IndexedArtist,
): void {
  const norm = normalizeArtistName(artist.normalized_name || artist.name);
  if (norm) {
    snapshot.knownNamesSet.add(norm);
    if (!snapshot.byNormalized.has(norm)) {
      snapshot.byNormalized.set(norm, artist);
    }
  }
  if (artist.display_name) {
    const dispNorm = normalizeArtistName(artist.display_name);
    if (dispNorm) {
      snapshot.knownNamesSet.add(dispNorm);
      if (!snapshot.byNormalized.has(dispNorm)) {
        snapshot.byNormalized.set(dispNorm, artist);
      }
    }
  }
  const compact = compactArtistKey(artist.name);
  if (compact.length >= 4 && !snapshot.byCompact.has(compact)) {
    snapshot.byCompact.set(compact, artist);
  }
  for (const alias of artist.aliases || []) {
    const alNorm = normalizeArtistName(alias);
    if (alNorm) {
      snapshot.knownNamesSet.add(alNorm);
      if (!snapshot.byAlias.has(alNorm)) {
        snapshot.byAlias.set(alNorm, artist);
      }
    }
  }
  const ext = artist.external_ids || {};
  for (const key of ["musicbrainz_id", "wikidata_id", "spotify_id"] as const) {
    const val = typeof ext[key] === "string" ? ext[key].trim() : "";
    if (val) {
      snapshot.byExternalId.set(`${key}:${val}`, artist);
    }
  }
}

/**
 * Loads an in-memory index of active artists for fast matching,
 * composite-name preservation, and near-duplicate warning detection.
 */
export async function loadArtistIndexSnapshot(): Promise<ArtistIndexSnapshot> {
  const snapshot: ArtistIndexSnapshot = {
    artists: [],
    knownNamesSet: new Set<string>(),
    byNormalized: new Map<string, IndexedArtist>(),
    byCompact: new Map<string, IndexedArtist>(),
    byAlias: new Map<string, IndexedArtist>(),
    byExternalId: new Map<string, IndexedArtist>(),
  };

  // Paginate past PostgREST's 1000-row default cap so all active artists are indexed
  const pageSize = 1000;
  for (let page = 0; ; page++) {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .select("id, name, display_name, normalized_name, slug, aliases, external_ids")
      .is("deleted_at", null)
      .order("is_verified", { ascending: false })
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(page * pageSize, (page + 1) * pageSize - 1);

    if (error) {
      console.warn("[auto-detect] Failed to load artist index snapshot:", error.message);
      break;
    }
    if (!data || data.length === 0) break;

    const batch = data as IndexedArtist[];
    snapshot.artists.push(...batch);
    for (const artist of batch) {
      registerIndexedArtistInSnapshot(snapshot, artist);
    }
    if (batch.length < pageSize) break;
  }

  return snapshot;
}

/**
 * Finds near-duplicate existing artists (for admin warning ONLY — never merges).
 */
export function findNearDuplicateCandidates(
  rawName: string,
  snapshot: ArtistIndexSnapshot,
): DuplicateCandidate[] {
  const norm = normalizeArtistName(rawName);
  const compact = compactArtistKey(rawName);
  if (!norm || norm.length < 5) return [];

  const candidates: DuplicateCandidate[] = [];
  const rawTokens = norm.split(" ").filter(Boolean);

  for (const existing of snapshot.artists) {
    const exNorm = normalizeArtistName(existing.normalized_name || existing.name);
    if (!exNorm || exNorm === norm) continue;
    const exCompact = compactArtistKey(exNorm);
    if (compact.length >= 4 && exCompact === compact) continue;

    // Skip obviously different multi-word names where first token differs completely and length differs sharply
    const sim = artistNameSimilarity(norm, exNorm);
    if (sim < 0.84) continue;

    // Guard against false-positive sibling warnings like "Neha Kakkar" vs "Tony Kakkar"
    const exTokens = exNorm.split(" ").filter(Boolean);
    if (rawTokens.length >= 2 && exTokens.length >= 2) {
      const firstSim = artistNameSimilarity(rawTokens[0], exTokens[0]);
      const lastSim = artistNameSimilarity(
        rawTokens[rawTokens.length - 1],
        exTokens[exTokens.length - 1],
      );
      if (firstSim < 0.72 || lastSim < 0.72) {
        continue;
      }
    }

    candidates.push({
      artist_id: existing.id,
      name: existing.name,
      slug: existing.slug,
      similarity: Number(sim.toFixed(3)),
      reason: "Similar spelling detected; kept separate for admin review",
    });
  }

  return candidates.sort((a, b) => b.similarity - a.similarity).slice(0, 5);
}

function scheduleBackgroundEnrichment(
  artistIds: string[],
  source: string,
  adminId?: string | null,
): void {
  if (artistIds.length === 0) return;

  const task = async () => {
    try {
      await enrichArtistsSafely(artistIds, {
        adminId,
        source,
        maxCount: 6,
      });
    } catch (err) {
      console.warn("[auto-detect] Background enrichment error:", err);
    }
  };

  try {
    after(task);
  } catch {
    // Outside Next.js request context (e.g. unit tests / scripts)
    void task();
  }
}

/**
 * Automatically detects, matches, creates (if missing), and links all artists
 * for a song across primary, featured, collaborator, composer, producer, and lyricist roles.
 *
 * Safe for concurrent calls and bulk imports:
 * - Uses Postgres advisory-locked RPC (`resolve_or_create_artist`).
 * - Syncs `song_artists` atomically via `sync_song_artists_atomic`.
 * - Logs all detections/creations/warnings to `artist_detection_logs`.
 * - Never blocks song creation if external enrichment fails or times out.
 */
export async function resolveAndLinkSongArtists(
  options: ResolveSongArtistsOptions,
): Promise<ResolveSongArtistsResult> {
  const source = options.source || "song_upload";
  const snapshot = options.indexSnapshot ?? (await loadArtistIndexSnapshot());

  const mergedByArtistId = new Map<
    string,
    {
      artist_id: string;
      name: string;
      slug: string | null;
      roles: ArtistRole[];
      role: ArtistRole;
      created_new: boolean;
      match_method: string;
      duplicate_warning?: DuplicateWarningPayload | null;
    }
  >();

  const createdArtists: Array<{ id: string; name: string; slug: string | null }> = [];
  const matchedArtists: Array<{ id: string; name: string; method: string }> = [];
  const duplicateWarnings: Array<{
    artistId: string;
    artistName: string;
    candidates: DuplicateCandidate[];
  }> = [];
  const logEntries: Array<Record<string, unknown>> = [];

  const mergeArtistRole = (
    artistId: string,
    name: string,
    slug: string | null,
    role: ArtistRole,
    createdNew: boolean,
    matchMethod: string,
    duplicateWarning?: DuplicateWarningPayload | null,
  ) => {
    const existing = mergedByArtistId.get(artistId);
    if (existing) {
      if (!existing.roles.includes(role)) {
        existing.roles.push(role);
        existing.roles.sort((a, b) => ROLE_PRIORITY[a] - ROLE_PRIORITY[b]);
        existing.role = existing.roles[0];
      }
      return;
    }
    mergedByArtistId.set(artistId, {
      artist_id: artistId,
      name,
      slug,
      roles: [role],
      role,
      created_new: createdNew,
      match_method: matchMethod,
      duplicate_warning: duplicateWarning ?? null,
    });
  };

  // 1. Resolve explicitly supplied artist IDs first (e.g. from MultiArtistSelector)
  const explicitIds = Array.from(
    new Set([
      ...(options.artist_id ? [options.artist_id.trim()] : []),
      ...(Array.isArray(options.artist_ids)
        ? options.artist_ids.map((id) => id?.trim()).filter((id): id is string => Boolean(id))
        : []),
    ]),
  );

  const explicitIdSet = new Set(explicitIds);
  const explicitNormalizedNames = new Set<string>();

  if (explicitIds.length > 0) {
    const byId = new Map(snapshot.artists.map((a) => [a.id, a]));
    const missingFromSnapshot = explicitIds.filter((id) => !byId.has(id));
    if (missingFromSnapshot.length > 0) {
      const { data: fetched } = await supabaseAdmin
        .from("artists")
        .select("id, name, display_name, normalized_name, slug, aliases, external_ids")
        .in("id", missingFromSnapshot);
      for (const row of (fetched || []) as IndexedArtist[]) {
        byId.set(row.id, row);
        snapshot.artists.push(row);
        registerIndexedArtistInSnapshot(snapshot, row);
      }
    }

    explicitIds.forEach((id, idx) => {
      const found = byId.get(id);
      if (found) {
        const role: ArtistRole = idx === 0 ? "primary" : "collaborator";
        mergeArtistRole(found.id, found.name, found.slug, role, false, "matched_exact");
        matchedArtists.push({ id: found.id, name: found.name, method: "matched_id" });
        explicitNormalizedNames.add(normalizeArtistName(found.name));
        const compact = compactArtistKey(found.name);
        if (compact.length >= 4) explicitNormalizedNames.add(compact);
        for (const al of found.aliases || []) {
          explicitNormalizedNames.add(normalizeArtistName(al));
        }
      }
    });
  }

  // 2. Extract all artist credits from text / credit fields
  const extracted = extractSongArtistCredits(
    {
      artist: options.artist,
      featured_artists: options.featured_artists,
      composer: options.composer,
      producer: options.producer,
      lyricist: options.lyricist,
      manual_artists: options.manual_artists,
      credits: options.credits,
    },
    snapshot.knownNamesSet,
  );

  // 3. Resolve or create each extracted artist safely
  for (const credit of extracted) {
    // If already explicitly matched by ID, check if this extraction adds an additional role (e.g. composer/featured)
    const compact = credit.compactKey;
    const matchedFromSnapshot =
      snapshot.byNormalized.get(credit.normalizedName) ||
      snapshot.byAlias.get(credit.normalizedName) ||
      (compact.length >= 4 ? snapshot.byCompact.get(compact) : undefined);

    if (matchedFromSnapshot && explicitIdSet.has(matchedFromSnapshot.id)) {
      for (const r of credit.roles) {
        mergeArtistRole(
          matchedFromSnapshot.id,
          matchedFromSnapshot.name,
          matchedFromSnapshot.slug,
          r,
          false,
          "matched_exact",
        );
      }
      continue;
    }

    const externalIdsForName =
      options.external_ids_by_name?.[credit.rawName] ||
      options.external_ids_by_name?.[credit.normalizedName] ||
      {};

    // Check external IDs directly in snapshot first (fast path)
    let resolvedViaCache: IndexedArtist | undefined;
    let fastMethod = "matched_exact";
    for (const key of ["musicbrainz_id", "wikidata_id", "spotify_id"] as const) {
      const val = externalIdsForName[key];
      if (val) {
        const hit = snapshot.byExternalId.get(`${key}:${val}`);
        if (hit) {
          resolvedViaCache = hit;
          fastMethod = "matched_external_id";
          break;
        }
      }
    }

    if (!resolvedViaCache) {
      if (snapshot.byNormalized.has(credit.normalizedName)) {
        resolvedViaCache = snapshot.byNormalized.get(credit.normalizedName);
        fastMethod = "matched_exact";
      } else if (snapshot.byAlias.has(credit.normalizedName)) {
        resolvedViaCache = snapshot.byAlias.get(credit.normalizedName);
        fastMethod = "matched_alias";
      } else if (compact.length >= 4 && snapshot.byCompact.has(compact)) {
        resolvedViaCache = snapshot.byCompact.get(compact);
        fastMethod = "matched_normalized";
      }
    }

    if (resolvedViaCache) {
      for (const r of credit.roles) {
        mergeArtistRole(
          resolvedViaCache.id,
          resolvedViaCache.name,
          resolvedViaCache.slug,
          r,
          false,
          fastMethod,
        );
      }
      matchedArtists.push({
        id: resolvedViaCache.id,
        name: resolvedViaCache.name,
        method: fastMethod,
      });
      logEntries.push({
        song_id: options.songId || null,
        artist_id: resolvedViaCache.id,
        raw_name: credit.rawName,
        normalized_name: credit.normalizedName,
        role: credit.role,
        action: fastMethod,
        source,
        details: { matched_artist_name: resolvedViaCache.name, roles: credit.roles },
        created_by: options.adminId || null,
      });
      continue;
    }

    // Not in snapshot: check for near-duplicate candidates (warning only, never auto-merge)
    const nearDupes = findNearDuplicateCandidates(credit.rawName, snapshot);
    const duplicateWarningPayload: DuplicateWarningPayload | null =
      nearDupes.length > 0
        ? {
            detected_at: new Date().toISOString(),
            candidates: nearDupes,
          }
        : null;

    // Atomic concurrency-safe Postgres RPC
    const baseSlug = generateArtistSlug(credit.rawName);
    const { data: rpcRows, error: rpcError } = await supabaseAdmin.rpc(
      "resolve_or_create_artist",
      {
        p_display_name: credit.rawName,
        p_normalized_name: credit.normalizedName,
        p_base_slug: baseSlug,
        p_aliases: [],
        p_external_ids: externalIdsForName,
        p_source: source,
        p_duplicate_warning: duplicateWarningPayload,
      },
    );

    if (rpcError || !rpcRows || rpcRows.length === 0) {
      console.error("[auto-detect] resolve_or_create_artist failed:", rpcError);
      logEntries.push({
        song_id: options.songId || null,
        artist_id: null,
        raw_name: credit.rawName,
        normalized_name: credit.normalizedName,
        role: credit.role,
        action: "error",
        source,
        details: { error: rpcError?.message || "Unknown RPC failure" },
        created_by: options.adminId || null,
      });
      continue;
    }

    const row = rpcRows[0] as {
      artist_id: string;
      artist_name: string;
      artist_slug: string | null;
      created_new: boolean;
      match_method: string;
    };

    const indexed: IndexedArtist = {
      id: row.artist_id,
      name: row.artist_name,
      display_name: row.artist_name,
      normalized_name: credit.normalizedName,
      slug: row.artist_slug,
      aliases: [],
      external_ids: externalIdsForName,
    };
    snapshot.artists.push(indexed);
    registerIndexedArtistInSnapshot(snapshot, indexed);

    for (const r of credit.roles) {
      mergeArtistRole(
        row.artist_id,
        row.artist_name,
        row.artist_slug,
        r,
        row.created_new,
        row.match_method,
        row.created_new ? duplicateWarningPayload : null,
      );
    }

    if (row.created_new) {
      createdArtists.push({
        id: row.artist_id,
        name: row.artist_name,
        slug: row.artist_slug,
      });
      if (duplicateWarningPayload) {
        duplicateWarnings.push({
          artistId: row.artist_id,
          artistName: row.artist_name,
          candidates: nearDupes,
        });
        logEntries.push({
          song_id: options.songId || null,
          artist_id: row.artist_id,
          raw_name: credit.rawName,
          normalized_name: credit.normalizedName,
          role: credit.role,
          action: "duplicate_warning",
          source,
          details: { candidates: nearDupes },
          created_by: options.adminId || null,
        });
      }
      logEntries.push({
        song_id: options.songId || null,
        artist_id: row.artist_id,
        raw_name: credit.rawName,
        normalized_name: credit.normalizedName,
        role: credit.role,
        action: "created_pending",
        source,
        details: { slug: row.artist_slug, roles: credit.roles },
        created_by: options.adminId || null,
      });
    } else {
      matchedArtists.push({
        id: row.artist_id,
        name: row.artist_name,
        method: row.match_method,
      });
      logEntries.push({
        song_id: options.songId || null,
        artist_id: row.artist_id,
        raw_name: credit.rawName,
        normalized_name: credit.normalizedName,
        role: credit.role,
        action:
          row.match_method === "matched_alias" ||
          row.match_method === "matched_external_id" ||
          row.match_method === "matched_normalized"
            ? row.match_method
            : "matched_exact",
        source,
        details: { matched_artist_name: row.artist_name, roles: credit.roles },
        created_by: options.adminId || null,
      });
    }
  }

  // Sort merged links deterministically: primary first, then collaborator, featured, composer, producer, lyricist
  const sortedLinks: ResolvedArtistLink[] = Array.from(mergedByArtistId.values())
    .sort((a, b) => ROLE_PRIORITY[a.role] - ROLE_PRIORITY[b.role])
    .map((item, position) => ({
      ...item,
      position,
    }));

  // 4. Persist song_artists atomically if songId is provided
  if (options.songId && sortedLinks.length > 0) {
    const rpcPayload = sortedLinks.map((link) => ({
      artist_id: link.artist_id,
      position: link.position,
      role: link.role,
      roles: link.roles,
    }));

    const { error: syncError } = await supabaseAdmin.rpc("sync_song_artists_atomic", {
      p_song_id: options.songId,
      p_links: rpcPayload,
    });

    if (syncError) {
      console.error("[auto-detect] sync_song_artists_atomic failed:", syncError);
      // Fallback to idempotent upsert so song linking still succeeds
      const { error: upsertErr } = await supabaseAdmin
        .from("song_artists")
        .upsert(
          sortedLinks.map((l) => ({
            song_id: options.songId!,
            artist_id: l.artist_id,
            position: l.position,
            role: l.role,
            roles: l.roles,
          })),
          { onConflict: "song_id,artist_id" },
        );
      if (upsertErr) {
        console.error("[auto-detect] fallback upsert song_artists failed:", upsertErr);
      }
    }
  }

  // 5. Persist audit logs (non-blocking if log insert errors)
  if (logEntries.length > 0) {
    const { error: logErr } = await supabaseAdmin
      .from("artist_detection_logs")
      .insert(logEntries);
    if (logErr) {
      console.warn("[auto-detect] Failed to insert detection logs:", logErr.message);
    }
  }

  // 6. Trigger non-blocking enrichment for newly created artists
  if (options.enrichInBackground !== false && createdArtists.length > 0) {
    scheduleBackgroundEnrichment(
      createdArtists.map((a) => a.id),
      source,
      options.adminId,
    );
  }

  const primary = sortedLinks.find((l) => l.role === "primary") || sortedLinks[0] || null;

  return {
    primaryArtistId: primary?.artist_id ?? null,
    primaryArtistName: primary?.name ?? null,
    artistIds: sortedLinks.map((l) => l.artist_id),
    links: sortedLinks,
    createdArtists,
    matchedArtists,
    duplicateWarnings,
  };
}
