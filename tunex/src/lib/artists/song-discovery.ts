import "server-only";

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
import { loadArtistIndexSnapshot, type IndexedArtist } from "./auto-detect";

const NON_ARTIST_GENERIC_LABELS = new Set<string>([
  "traditional",
  "unknown",
  "unknown artist",
  "various",
  "various artists",
  "va",
  "anonymous",
  "anon",
  "public domain",
  "folk",
  "traditional folk",
  "chorus",
  "ensemble",
  "orchestra",
  "studio band",
  "soundtrack",
  "cast",
  "original cast",
  "tbd",
  "n/a",
  "none",
]);

export function isNonArtistContributorLabel(name: string): boolean {
  const norm = normalizeArtistName(name);
  if (!norm || norm.length < 2) return true;
  if (NON_ARTIST_GENERIC_LABELS.has(norm)) return true;
  if (/^\d+$/.test(norm)) return true;
  return false;
}

export interface SongDiscoveryCandidate {
  key: string;
  rawName: string;
  normalizedName: string;
  primaryRole: ArtistRole;
  roles: ArtistRole[];
  classification: "artist_performer" | "featured_vocalist" | "production_credit" | "non_artist_label";
  matchType: "matched_exact" | "matched_alias" | "matched_normalized" | "spelling_variation" | "new_artist";
  matchedArtist: {
    id: string;
    name: string;
    slug: string | null;
  } | null;
  spellingVariations: Array<{
    artistId: string;
    artistName: string;
    slug: string | null;
    similarity: number;
  }>;
  confidence: number;
  evidenceSummary: string;
  songCount: number;
  unlinkedCreditCount: number;
  unlinkedSongLinkCount: number;
  allSongIds: string[];
  sampleSongs: Array<{
    songId: string;
    title: string;
    role: string;
    source: "songs_table" | "song_credits";
  }>;
}

export interface SongDiscoveryReport {
  scannedSongsCount: number;
  scannedCreditsCount: number;
  totalDiscoveredNames: number;
  matchedExistingCount: number;
  unlinkedExistingCount: number;
  newArtistCandidatesCount: number;
  spellingVariationsCount: number;
  skippedGenericCount: number;
  candidates: SongDiscoveryCandidate[];
}

interface SongRowForDiscovery {
  id: string;
  title: string;
  artist: string | null;
  artist_id: string | null;
  featured_artists: string | null;
  composer: string | null;
  lyricist: string | null;
  metadata: Record<string, unknown> | null;
}

interface SongCreditRowForDiscovery {
  id: string;
  song_id: string;
  artist_id: string | null;
  contributor_name: string;
  normalized_name: string;
  role_category: string;
  official_role: string;
  verification_status: string;
}

function mapCreditCategoryToArtistRole(roleCategory: string): ArtistRole {
  const r = roleCategory.toLowerCase();
  if (r === "featured_artist") return "featured";
  if (r === "composer") return "composer";
  if (r === "producer" || r === "arranger" || r === "remixer") return "producer";
  if (r === "lyricist" || r === "songwriter") return "lyricist";
  return "primary";
}

function classifyRoles(rawName: string, roles: ArtistRole[]): SongDiscoveryCandidate["classification"] {
  if (isNonArtistContributorLabel(rawName)) return "non_artist_label";
  if (roles.includes("primary") || roles.includes("collaborator")) return "artist_performer";
  if (roles.includes("featured")) return "featured_vocalist";
  return "production_credit";
}

export async function analyzeSongsAndCreditsDiscovery(options: {
  similarityThreshold?: number;
} = {}): Promise<SongDiscoveryReport> {
  const simThreshold = options.similarityThreshold ?? 0.84;

  const [snapshot, songsRes, creditsRes, songArtistsRes] = await Promise.all([
    loadArtistIndexSnapshot(),
    supabaseAdmin
      .from("songs")
      .select("id, title, artist, artist_id, featured_artists, composer, lyricist, metadata")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(2000),
    supabaseAdmin
      .from("song_credits")
      .select("id, song_id, artist_id, contributor_name, normalized_name, role_category, official_role, verification_status")
      .limit(5000),
    supabaseAdmin
      .from("song_artists")
      .select("song_id, artist_id")
      .limit(10000),
  ]);

  if (songsRes.error) throw songsRes.error;
  if (creditsRes.error) throw creditsRes.error;
  if (songArtistsRes.error) throw songArtistsRes.error;

  const songs = (songsRes.data || []) as SongRowForDiscovery[];
  const credits = (creditsRes.data || []) as SongCreditRowForDiscovery[];
  const songArtistsSet = new Set<string>(
    (songArtistsRes.data || []).map((sa) => `${sa.song_id}::${sa.artist_id}`),
  );
  const songTitleMap = new Map<string, string>(songs.map((s) => [s.id, s.title]));

  interface Accumulator {
    rawName: string;
    normalizedName: string;
    compactKey: string;
    roles: Set<ArtistRole>;
    songIds: Set<string>;
    unlinkedCreditIds: Set<string>;
    unlinkedSongIds: Set<string>;
    verifiedCreditCount: number;
    sampleSongs: Array<{ songId: string; title: string; role: string; source: "songs_table" | "song_credits" }>;
  }

  const byKey = new Map<string, Accumulator>();

  const addObservation = (
    rawName: string,
    role: ArtistRole,
    songId: string,
    source: "songs_table" | "song_credits",
    opts: { creditId?: string; isUnlinkedCredit?: boolean; isVerifiedCredit?: boolean } = {},
  ) => {
    const cleaned = rawName.replace(/\s+/g, " ").trim();
    const norm = normalizeArtistName(cleaned);
    if (!norm) return;
    const compact = compactArtistKey(cleaned);
    const key = compact.length >= 4 ? compact : norm;

    let acc = byKey.get(key);
    if (!acc) {
      acc = {
        rawName: cleaned,
        normalizedName: norm,
        compactKey: compact,
        roles: new Set<ArtistRole>(),
        songIds: new Set<string>(),
        unlinkedCreditIds: new Set<string>(),
        unlinkedSongIds: new Set<string>(),
        verifiedCreditCount: 0,
        sampleSongs: [],
      };
      byKey.set(key, acc);
    }
    acc.roles.add(role);
    acc.songIds.add(songId);
    if (opts.isUnlinkedCredit && opts.creditId) {
      acc.unlinkedCreditIds.add(opts.creditId);
    }
    if (opts.isVerifiedCredit) {
      acc.verifiedCreditCount += 1;
    }
    if (
      acc.sampleSongs.length < 5 &&
      !acc.sampleSongs.some((s) => s.songId === songId && s.role === role)
    ) {
      acc.sampleSongs.push({
        songId,
        title: songTitleMap.get(songId) || "Unknown Track",
        role,
        source,
      });
    }
  };

  for (const song of songs) {
    const producer =
      song.metadata && typeof song.metadata.producer === "string"
        ? song.metadata.producer
        : null;
    const extracted = extractSongArtistCredits(
      {
        artist: song.artist,
        featured_artists: song.featured_artists,
        composer: song.composer,
        producer,
        lyricist: song.lyricist,
      },
      snapshot.knownNamesSet,
    );
    for (const item of extracted) {
      for (const r of item.roles) {
        addObservation(item.rawName, r, song.id, "songs_table");
      }
    }
  }

  for (const cr of credits) {
    const role = mapCreditCategoryToArtistRole(cr.role_category);
    addObservation(cr.contributor_name, role, cr.song_id, "song_credits", {
      creditId: cr.id,
      isUnlinkedCredit: !cr.artist_id,
      isVerifiedCredit: cr.verification_status === "verified",
    });
  }

  const candidates: SongDiscoveryCandidate[] = [];
  let matchedExistingCount = 0;
  let unlinkedExistingCount = 0;
  let newArtistCandidatesCount = 0;
  let spellingVariationsCount = 0;
  let skippedGenericCount = 0;

  for (const [key, acc] of byKey.entries()) {
    const roles = Array.from(acc.roles).sort((a, b) => ROLE_PRIORITY[a] - ROLE_PRIORITY[b]);
    const primaryRole = roles[0] || "primary";
    const classification = classifyRoles(acc.rawName, roles);

    let matchedArtist: IndexedArtist | undefined;
    let matchType: SongDiscoveryCandidate["matchType"] = "new_artist";

    if (snapshot.byNormalized.has(acc.normalizedName)) {
      matchedArtist = snapshot.byNormalized.get(acc.normalizedName);
      matchType = "matched_exact";
    } else if (snapshot.byAlias.has(acc.normalizedName)) {
      matchedArtist = snapshot.byAlias.get(acc.normalizedName);
      matchType = "matched_alias";
    } else if (acc.compactKey.length >= 4 && snapshot.byCompact.has(acc.compactKey)) {
      matchedArtist = snapshot.byCompact.get(acc.compactKey);
      matchType = "matched_normalized";
    }

    // Spelling variations check if not exact-matched
    const spellingVariations: SongDiscoveryCandidate["spellingVariations"] = [];
    if (!matchedArtist && classification !== "non_artist_label") {
      for (const existing of snapshot.artists) {
        const exNorm = normalizeArtistName(existing.normalized_name || existing.name);
        if (!exNorm || exNorm === acc.normalizedName) continue;
        const sim = artistNameSimilarity(acc.normalizedName, exNorm);
        if (sim >= simThreshold) {
          spellingVariations.push({
            artistId: existing.id,
            artistName: existing.name,
            slug: existing.slug,
            similarity: Number(sim.toFixed(3)),
          });
        }
      }
      spellingVariations.sort((a, b) => b.similarity - a.similarity);
      if (spellingVariations.length > 0) {
        matchType = "spelling_variation";
      }
    }

    // Check unlinked song_artists links for matched existing artist
    let unlinkedSongLinkCount = 0;
    if (matchedArtist) {
      for (const songId of acc.songIds) {
        if (!songArtistsSet.has(`${songId}::${matchedArtist.id}`)) {
          unlinkedSongLinkCount += 1;
        }
      }
    } else {
      unlinkedSongLinkCount = acc.songIds.size;
    }

    // Evidence-based confidence score
    let confidence = 0.55;
    if (matchedArtist) {
      confidence = matchType === "matched_exact" ? 0.99 : matchType === "matched_alias" ? 0.96 : 0.93;
    } else if (classification === "non_artist_label") {
      confidence = 0.15;
    } else {
      const songBoost = Math.min(0.2, acc.songIds.size * 0.05);
      const roleBoost =
        classification === "artist_performer" ? 0.2 : classification === "featured_vocalist" ? 0.16 : 0.08;
      const verifiedBoost = acc.verifiedCreditCount > 0 ? 0.08 : 0;
      const spellingPenalty = spellingVariations.length > 0 ? -0.15 : 0;
      confidence = Math.max(0.3, Math.min(0.95, 0.52 + songBoost + roleBoost + verifiedBoost + spellingPenalty));
    }

    const evidenceParts: string[] = [];
    evidenceParts.push(`${acc.songIds.size} song(s)`);
    evidenceParts.push(`roles: ${roles.join(", ")}`);
    if (acc.verifiedCreditCount > 0) evidenceParts.push(`${acc.verifiedCreditCount} verified credit(s)`);
    if (acc.unlinkedCreditIds.size > 0) evidenceParts.push(`${acc.unlinkedCreditIds.size} unlinked credit(s)`);
    if (spellingVariations.length > 0) {
      evidenceParts.push(
        `near match: ${spellingVariations[0].artistName} (${Math.round(spellingVariations[0].similarity * 100)}%)`,
      );
    }

    if (classification === "non_artist_label") {
      skippedGenericCount += 1;
    } else if (matchedArtist) {
      matchedExistingCount += 1;
      if (acc.unlinkedCreditIds.size > 0 || unlinkedSongLinkCount > 0) {
        unlinkedExistingCount += 1;
      }
    } else if (spellingVariations.length > 0) {
      spellingVariationsCount += 1;
    } else {
      newArtistCandidatesCount += 1;
    }

    candidates.push({
      key,
      rawName: acc.rawName,
      normalizedName: acc.normalizedName,
      primaryRole,
      roles,
      classification,
      matchType,
      matchedArtist: matchedArtist
        ? { id: matchedArtist.id, name: matchedArtist.name, slug: matchedArtist.slug }
        : null,
      spellingVariations: spellingVariations.slice(0, 3),
      confidence: Number(confidence.toFixed(3)),
      evidenceSummary: evidenceParts.join(" • "),
      songCount: acc.songIds.size,
      unlinkedCreditCount: acc.unlinkedCreditIds.size,
      unlinkedSongLinkCount,
      allSongIds: Array.from(acc.songIds),
      sampleSongs: acc.sampleSongs,
    });
  }

  // Sort: new/unlinked/spelling variations first, then by songCount desc
  candidates.sort((a, b) => {
    const priority = (c: SongDiscoveryCandidate) => {
      if (c.matchType === "spelling_variation") return 0;
      if (c.matchType === "new_artist" && c.classification !== "non_artist_label") return 1;
      if (c.unlinkedCreditCount > 0 || c.unlinkedSongLinkCount > 0) return 2;
      if (c.classification === "non_artist_label") return 4;
      return 3;
    };
    const pa = priority(a);
    const pb = priority(b);
    if (pa !== pb) return pa - pb;
    return b.songCount - a.songCount;
  });

  return {
    scannedSongsCount: songs.length,
    scannedCreditsCount: credits.length,
    totalDiscoveredNames: candidates.length,
    matchedExistingCount,
    unlinkedExistingCount,
    newArtistCandidatesCount,
    spellingVariationsCount,
    skippedGenericCount,
    candidates,
  };
}

export async function linkOrCreateDiscoveredArtists(input: {
  candidateKeys: string[];
  includeProductionCredits?: boolean;
  adminId: string | null;
}): Promise<{
  createdCount: number;
  linkedCreditsCount: number;
  linkedSongArtistsCount: number;
  skippedCount: number;
  errors: string[];
}> {
  const report = await analyzeSongsAndCreditsDiscovery();
  const keySet = new Set(input.candidateKeys);
  const selected = report.candidates.filter((c) => keySet.has(c.key));

  let createdCount = 0;
  let linkedCreditsCount = 0;
  let linkedSongArtistsCount = 0;
  let skippedCount = 0;
  const errors: string[] = [];

  for (const cand of selected) {
    if (cand.classification === "non_artist_label") {
      skippedCount += 1;
      continue;
    }
    if (
      cand.classification === "production_credit" &&
      !cand.matchedArtist &&
      !input.includeProductionCredits
    ) {
      skippedCount += 1;
      continue;
    }

    try {
      let targetArtistId = cand.matchedArtist?.id || null;

      if (!targetArtistId) {
        const duplicateWarning =
          cand.spellingVariations.length > 0
            ? {
                detected_at: new Date().toISOString(),
                candidates: cand.spellingVariations.map((sv) => ({
                  artist_id: sv.artistId,
                  name: sv.artistName,
                  slug: sv.slug,
                  similarity: sv.similarity,
                  reason: "Spelling variation discovered from song credits",
                })),
              }
            : null;

        const { data: rpcRows, error: rpcErr } = await supabaseAdmin.rpc(
          "resolve_or_create_artist",
          {
            p_display_name: cand.rawName,
            p_normalized_name: cand.normalizedName,
            p_base_slug: generateArtistSlug(cand.rawName),
            p_aliases: [],
            p_external_ids: {},
            p_source: "song_credits_discovery",
            p_duplicate_warning: duplicateWarning,
          },
        );

        if (rpcErr || !rpcRows || rpcRows.length === 0) {
          errors.push(`${cand.rawName}: ${rpcErr?.message || "RPC failed"}`);
          continue;
        }
        targetArtistId = rpcRows[0].artist_id as string;
        if (rpcRows[0].created_new) {
          createdCount += 1;
        }
      }

      // Link unlinked song_credits rows matching normalized_name
      const { data: updatedCredits, error: creditErr } = await supabaseAdmin
        .from("song_credits")
        .update({
          artist_id: targetArtistId,
          updated_at: new Date().toISOString(),
        })
        .eq("normalized_name", cand.normalizedName)
        .is("artist_id", null)
        .select("id");

      if (!creditErr && updatedCredits) {
        linkedCreditsCount += updatedCredits.length;
      }

      // Link missing song_artists rows safely across all observed songs (idempotent upsert)
      const songRows = cand.allSongIds.map((songId) => ({
        song_id: songId,
        artist_id: targetArtistId!,
        position: 99,
        role: cand.primaryRole,
        roles: cand.roles,
      }));
      if (songRows.length > 0) {
        const { error: saErr } = await supabaseAdmin
          .from("song_artists")
          .upsert(songRows, { onConflict: "song_id,artist_id", ignoreDuplicates: true });
        if (!saErr) {
          linkedSongArtistsCount += songRows.length;
        }
      }

      await supabaseAdmin.from("artist_detection_logs").insert({
        artist_id: targetArtistId,
        raw_name: cand.rawName,
        normalized_name: cand.normalizedName,
        role: cand.primaryRole,
        action: "song_discovered",
        source: "song_credits_discovery",
        details: {
          roles: cand.roles,
          confidence: cand.confidence,
          song_count: cand.songCount,
          match_type: cand.matchType,
        },
        created_by: input.adminId,
      });
    } catch (err) {
      errors.push(`${cand.rawName}: ${err instanceof Error ? err.message : "Failed"}`);
    }
  }

  return {
    createdCount,
    linkedCreditsCount,
    linkedSongArtistsCount,
    skippedCount,
    errors,
  };
}
