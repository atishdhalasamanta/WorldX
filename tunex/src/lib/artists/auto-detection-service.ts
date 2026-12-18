import "server-only";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  artistNameSimilarity,
  compactArtistKey,
  normalizeArtistName,
} from "./normalization";
import {
  type ArtistImageIntegrityReport,
  type DetectableFieldName,
  type ImageIssueType,
  DETECTABLE_FIELD_NAMES,
  analyzeArtistImageIntegrity,
  evaluateArtistSocialVerification,
  getMissingArtistFields,
} from "./enrichment-validators";
import {
  type ArtistDetectionOutcome,
  applyDetectionApprovals,
  detectArtistMissingFieldCandidates,
  rejectDetectionResults,
} from "./enrichment";
import {
  type ArtistDetectionSettings,
  getArtistDetectionSettings,
} from "./detection-settings";

function safeRevalidatePath(path: string): void {
  try {
    revalidatePath(path);
  } catch {
    // Outside Next.js request lifecycle (e.g. CLI scripts / tests)
  }
}

export type AutoDetectionFilterKey =
  | "all"
  | "has_missing"
  | "auto_created"
  | "pending_artist"
  | "verified_artist"
  | "unverified_artist"
  | "rejected_artist"
  | "missing_photo_url"
  | "missing_banner_url"
  | "missing_cover_image_url"
  | "missing_bio"
  | "missing_country"
  | "missing_genres"
  | "missing_any_social"
  | "missing_instagram_url"
  | "missing_facebook_url"
  | "missing_twitter_url"
  | "missing_youtube_url"
  | "missing_website_url"
  | "missing_threads_url"
  | "unverified_socials"
  | "duplicate_warnings"
  | "image_issues"
  | "failed_tasks";

export type WorkflowStatusKey =
  | "all"
  | "pending"
  | "detecting"
  | "found"
  | "needs_review"
  | "approved"
  | "rejected"
  | "failed"
  | "complete";

export interface DetectionResultRow {
  id: string;
  job_id: string | null;
  artist_id: string;
  artist_name?: string;
  artist_slug?: string | null;
  artist_photo_url?: string | null;
  field_name: DetectableFieldName;
  status: "pending" | "detecting" | "found" | "needs_review" | "approved" | "rejected" | "failed";
  current_value: string | null;
  detected_value: string | null;
  detected_payload: Record<string, unknown>;
  source: string | null;
  source_url: string | null;
  confidence: number;
  match_reason: string | null;
  error_message: string | null;
  retry_count: number;
  detected_at: string;
  reviewed_at: string | null;
  rejection_reason: string | null;
  applied_at: string | null;
}

export interface JobTelemetryDetails {
  stage?: string;
  last_activity?: string;
  new_discovered?: number;
  existing_matched?: number;
  duplicates_detected?: number;
  recent_events?: Array<{
    at: string;
    artist?: string;
    level: "info" | "success" | "warning" | "error";
    message: string;
  }>;
  errors?: Array<{
    artist_id: string;
    artist_name: string;
    error: string;
    at: string;
  }>;
}

export interface DetectionJobRow {
  id: string;
  status:
    | "pending"
    | "detecting"
    | "paused"
    | "completed"
    | "completed_with_errors"
    | "failed"
    | "cancelled";
  trigger_type: string;
  target_filter: string;
  total_artists: number;
  scanned_artists: number;
  processed_artists: number;
  found_count: number;
  needs_review_count: number;
  failed_count: number;
  skipped_count: number;
  artist_ids: string[];
  last_processed_index: number;
  lock_key?: string | null;
  error_message: string | null;
  error_details?: JobTelemetryDetails | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AutoDetectionArtistRow {
  id: string;
  name: string;
  display_name: string | null;
  normalized_name: string | null;
  slug: string | null;
  photo_url: string | null;
  banner_url: string | null;
  cover_image_url: string | null;
  bio: string | null;
  country: string | null;
  genres: string[];
  aliases: string[];
  external_ids: Record<string, unknown>;
  instagram_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  youtube_url: string | null;
  threads_url: string | null;
  website_url: string | null;
  verification_status: "unverified" | "pending" | "verified" | "rejected";
  is_verified: boolean;
  auto_created: boolean;
  auto_detected_source: string | null;
  enrichment_status: string;
  last_enriched_at: string | null;
  last_checked_at: string | null;
  confidence_score: number | null;
  review_notes: string | null;
  rejection_reason: string | null;
  duplicate_warning: {
    detected_at: string;
    candidates: Array<{
      artist_id: string;
      name: string;
      slug: string | null;
      similarity: number;
      reason: string;
    }>;
  } | null;
  songs_count: number;
  missing_fields: DetectableFieldName[];
  workflow_status:
    | "pending"
    | "detecting"
    | "found"
    | "needs_review"
    | "approved"
    | "rejected"
    | "failed"
    | "complete";
  staged_results: DetectionResultRow[];
  has_any_socials: boolean;
  has_unverified_socials: boolean;
  verified_social_platforms: string[];
  unverified_social_platforms: string[];
  image_integrity_issues: ImageIssueType[];
  image_integrity_details: string[];
  created_at: string;
  updated_at: string;
}

export interface DuplicateArtistSnapshot {
  id: string;
  name: string;
  display_name: string | null;
  slug: string | null;
  photo_url: string | null;
  banner_url: string | null;
  cover_image_url: string | null;
  bio: string | null;
  country: string | null;
  genres: string[];
  aliases: string[];
  instagram_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  youtube_url: string | null;
  threads_url: string | null;
  website_url: string | null;
  verification_status: string;
  is_verified: boolean;
  songs_count: number;
  created_at: string;
}

export interface DuplicatePairSummary {
  pairKey: string;
  matchKind: "exact_normalized" | "compact_key" | "near_spelling" | "stored_warning";
  similarity: number;
  reason: string;
  primary: DuplicateArtistSnapshot;
  duplicate: DuplicateArtistSnapshot;
}

export interface ArtistDetectionLogRow {
  id: string;
  song_id: string | null;
  artist_id: string | null;
  raw_name: string;
  normalized_name: string;
  role: string;
  action: string;
  source: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AutoDetectionMetrics {
  totalArtists: number;
  detectedArtistsCount: number;
  artistsWithMissingFieldsCount: number;
  completeArtistsCount: number;
  autoCreatedCount: number;
  pendingReviewCount: number;
  verifiedArtistsCount: number;
  unverifiedArtistsCount: number;
  rejectedArtistsCount: number;
  missingByField: Record<DetectableFieldName, number>;
  missingSocialLinksCount: number;
  unverifiedSocialLinksCount: number;
  duplicateWarningsCount: number;
  duplicatePairsCount: number;
  imageIntegrityIssuesCount: number;
  imageIntegritySummary: {
    missingPhoto: number;
    missingBanner: number;
    missingCover: number;
    invalidUrl: number;
    selfReusedAsset: number;
    crossArtistDuplicate: number;
  };
  resultsByStatus: {
    pending: number;
    detecting: number;
    found: number;
    needs_review: number;
    approved: number;
    rejected: number;
    failed: number;
  };
}

export interface ArtistAutoDetectionOverview {
  metrics: AutoDetectionMetrics;
  artists: AutoDetectionArtistRow[];
  results: DetectionResultRow[];
  duplicatePairs: DuplicatePairSummary[];
  imageIntegrityReports: ArtistImageIntegrityReport[];
  jobs: DetectionJobRow[];
  activeJob: DetectionJobRow | null;
  logs: ArtistDetectionLogRow[];
  settings: ArtistDetectionSettings;
}

const STALE_JOB_MINUTES = 10;

type ArtistMissingFieldCheckInput = Parameters<typeof getMissingArtistFields>[0];

async function fetchAllPaginated<T>(
  table: string,
  selectCols: string,
  configure?: (
    query: ReturnType<ReturnType<typeof supabaseAdmin.from>["select"]>,
  ) => ReturnType<ReturnType<typeof supabaseAdmin.from>["select"]>,
): Promise<T[]> {
  const allRows: T[] = [];
  const pageSize = 1000;
  for (let page = 0; ; page++) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = supabaseAdmin
      .from(table)
      .select(selectCols)
      .range(page * pageSize, (page + 1) * pageSize - 1);
    if (configure) q = configure(q);
    const { data, error } = await q;
    if (error) throw error;
    if (!data || data.length === 0) break;
    allRows.push(...(data as T[]));
    if (data.length < pageSize) break;
  }
  return allRows;
}

export async function expireStaleDetectionJobs(): Promise<void> {
  const cutoff = new Date(Date.now() - STALE_JOB_MINUTES * 60_000).toISOString();
  await supabaseAdmin
    .from("artist_detection_jobs")
    .update({
      status: "failed",
      lock_key: null,
      error_message:
        "Job stalled or timed out; click Resume/Retry to continue from checkpoint.",
      updated_at: new Date().toISOString(),
    })
    .in("status", ["pending", "detecting"])
    .lt("updated_at", cutoff);
}

function toDuplicateSnapshot(
  raw: Record<string, unknown>,
  songsCount: number,
): DuplicateArtistSnapshot {
  return {
    id: String(raw.id),
    name: String(raw.name || "Unknown"),
    display_name: (raw.display_name as string | null) ?? null,
    slug: (raw.slug as string | null) ?? null,
    photo_url: (raw.photo_url as string | null) ?? null,
    banner_url: (raw.banner_url as string | null) ?? null,
    cover_image_url: (raw.cover_image_url as string | null) ?? null,
    bio: (raw.bio as string | null) ?? null,
    country: (raw.country as string | null) ?? null,
    genres: Array.isArray(raw.genres) ? (raw.genres as string[]) : [],
    aliases: Array.isArray(raw.aliases) ? (raw.aliases as string[]) : [],
    instagram_url: (raw.instagram_url as string | null) ?? null,
    facebook_url: (raw.facebook_url as string | null) ?? null,
    twitter_url: (raw.twitter_url as string | null) ?? null,
    youtube_url: (raw.youtube_url as string | null) ?? null,
    threads_url: (raw.threads_url as string | null) ?? null,
    website_url: (raw.website_url as string | null) ?? null,
    verification_status: String(raw.verification_status || "unverified"),
    is_verified: Boolean(raw.is_verified),
    songs_count: songsCount,
    created_at: String(raw.created_at || new Date().toISOString()),
  };
}

function buildDuplicatePairs(
  dedupedArtists: Record<string, unknown>[],
  songCountByArtist: Map<string, number>,
  similarityThreshold: number,
): DuplicatePairSummary[] {
  const pairsMap = new Map<string, DuplicatePairSummary>();
  const artistById = new Map<string, Record<string, unknown>>(
    dedupedArtists.map((a) => [String(a.id), a]),
  );

  const registerPair = (
    aRaw: Record<string, unknown>,
    bRaw: Record<string, unknown>,
    matchKind: DuplicatePairSummary["matchKind"],
    similarity: number,
    reason: string,
  ) => {
    const idA = String(aRaw.id);
    const idB = String(bRaw.id);
    if (!idA || !idB || idA === idB) return;

    const sortedKey = idA < idB ? `${idA}::${idB}` : `${idB}::${idA}`;
    if (pairsMap.has(sortedKey)) return;

    const songsA = songCountByArtist.get(idA) || 0;
    const songsB = songCountByArtist.get(idB) || 0;
    // Choose primary deterministically: verified first, then more songs, then earlier created_at
    const score = (raw: Record<string, unknown>, songs: number) =>
      (raw.is_verified ? 100000 : 0) +
      songs * 100 +
      (raw.auto_created ? 0 : 10);
    const aFirst =
      score(aRaw, songsA) !== score(bRaw, songsB)
        ? score(aRaw, songsA) > score(bRaw, songsB)
        : String(aRaw.created_at || "") <= String(bRaw.created_at || "");

    const primaryRaw = aFirst ? aRaw : bRaw;
    const dupRaw = aFirst ? bRaw : aRaw;
    const primarySongs = aFirst ? songsA : songsB;
    const dupSongs = aFirst ? songsB : songsA;

    pairsMap.set(sortedKey, {
      pairKey: sortedKey,
      matchKind,
      similarity: Number(similarity.toFixed(3)),
      reason,
      primary: toDuplicateSnapshot(primaryRaw, primarySongs),
      duplicate: toDuplicateSnapshot(dupRaw, dupSongs),
    });
  };

  // 1. Exact normalized_name & compact key collisions
  const byNorm = new Map<string, Record<string, unknown>[]>();
  const byCompact = new Map<string, Record<string, unknown>[]>();
  const indexed: Array<{
    raw: Record<string, unknown>;
    norm: string;
    compact: string;
    tokens: string[];
  }> = [];

  for (const raw of dedupedArtists) {
    const norm = normalizeArtistName(String(raw.normalized_name || raw.name || ""));
    const compact = compactArtistKey(String(raw.name || ""));
    if (!norm) continue;

    const normList = byNorm.get(norm) || [];
    normList.push(raw);
    byNorm.set(norm, normList);

    if (compact.length >= 4) {
      const compList = byCompact.get(compact) || [];
      compList.push(raw);
      byCompact.set(compact, compList);
    }

    indexed.push({
      raw,
      norm,
      compact,
      tokens: norm.split(" ").filter(Boolean),
    });
  }

  for (const group of byNorm.values()) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        registerPair(
          group[i],
          group[j],
          "exact_normalized",
          1,
          "Identical normalized name (case/diacritic insensitive)",
        );
      }
    }
  }

  for (const group of byCompact.values()) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        registerPair(
          group[i],
          group[j],
          "compact_key",
          0.97,
          "Identical punctuation-stripped name (e.g. initials or spacing)",
        );
      }
    }
  }

  // 2. Stored duplicate_warning entries
  for (const raw of dedupedArtists) {
    const dw = raw.duplicate_warning as AutoDetectionArtistRow["duplicate_warning"];
    if (dw?.candidates?.length) {
      for (const c of dw.candidates) {
        const other = artistById.get(c.artist_id);
        if (other) {
          registerPair(
            raw,
            other,
            "stored_warning",
            c.similarity ?? 0.9,
            c.reason || "Flagged during auto-detection",
          );
        }
      }
    }
  }

  // 3. Fast prefix/length-bucketed fuzzy near-spelling detection
  const effectiveThreshold = Math.max(0.75, Math.min(0.98, similarityThreshold));
  const byFirstChar = new Map<string, typeof indexed>();
  for (const item of indexed) {
    if (item.norm.length < 5) continue;
    const ch = item.norm[0];
    const bucket = byFirstChar.get(ch) || [];
    bucket.push(item);
    byFirstChar.set(ch, bucket);
  }

  for (const bucket of byFirstChar.values()) {
    for (let i = 0; i < bucket.length; i++) {
      const a = bucket[i];
      for (let j = i + 1; j < bucket.length; j++) {
        const b = bucket[j];
        if (a.norm === b.norm || (a.compact.length >= 4 && a.compact === b.compact)) continue;
        if (Math.abs(a.norm.length - b.norm.length) > 3) continue;

        const sim = artistNameSimilarity(a.norm, b.norm);
        if (sim < effectiveThreshold) continue;

        // Guard against siblings sharing a last name (e.g. Neha Kakkar vs Tony Kakkar)
        if (a.tokens.length >= 2 && b.tokens.length >= 2) {
          const firstSim = artistNameSimilarity(a.tokens[0], b.tokens[0]);
          const lastSim = artistNameSimilarity(
            a.tokens[a.tokens.length - 1],
            b.tokens[b.tokens.length - 1],
          );
          if (firstSim < 0.72 || lastSim < 0.72) continue;
        }

        registerPair(
          a.raw,
          b.raw,
          "near_spelling",
          sim,
          `Similar spelling (${Math.round(sim * 100)}% match) — verify before merging`,
        );
      }
    }
  }

  return Array.from(pairsMap.values()).sort((a, b) => b.similarity - a.similarity);
}

export async function getAutoDetectionOverviewData(): Promise<ArtistAutoDetectionOverview> {
  await expireStaleDetectionJobs();

  const [allArtistRows, songArtistsRows, allResultRows, jobsRes, logsRes, settings] =
    await Promise.all([
      fetchAllPaginated<Record<string, unknown>>(
        "artists",
        "id, name, display_name, normalized_name, slug, photo_url, banner_url, cover_image_url, bio, country, genres, aliases, external_ids, instagram_url, facebook_url, twitter_url, youtube_url, threads_url, website_url, metadata, verification_status, is_verified, auto_created, auto_detected_source, enrichment_status, last_enriched_at, review_notes, rejection_reason, duplicate_warning, created_at, updated_at",
        (q) =>
          q
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
            .order("id", { ascending: true }),
      ),
      fetchAllPaginated<{ artist_id: string | null }>(
        "song_artists",
        "artist_id",
        (q) => q.order("song_id", { ascending: true }).order("artist_id", { ascending: true }),
      ),
      fetchAllPaginated<DetectionResultRow>(
        "artist_detection_results",
        "id, job_id, artist_id, field_name, status, current_value, detected_value, detected_payload, source, source_url, confidence, match_reason, error_message, retry_count, detected_at, reviewed_at, rejection_reason, applied_at",
        (q) => q.order("detected_at", { ascending: false }).order("id", { ascending: true }),
      ),
      supabaseAdmin
        .from("artist_detection_jobs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30),
      supabaseAdmin
        .from("artist_detection_logs")
        .select(
          "id, song_id, artist_id, raw_name, normalized_name, role, action, source, details, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(150),
      getArtistDetectionSettings(),
    ]);

  if (jobsRes.error) throw jobsRes.error;
  if (logsRes.error) throw logsRes.error;

  const uniqueArtistMap = new Map<string, Record<string, unknown>>();
  for (const row of allArtistRows) {
    const id = String(row.id || "");
    if (id && !uniqueArtistMap.has(id)) {
      uniqueArtistMap.set(id, row);
    }
  }
  const dedupedArtists = Array.from(uniqueArtistMap.values());

  const songCountByArtist = new Map<string, number>();
  for (const row of songArtistsRows) {
    if (row.artist_id) {
      songCountByArtist.set(row.artist_id, (songCountByArtist.get(row.artist_id) || 0) + 1);
    }
  }

  // Image Integrity Audit across all active artists
  const imageAudit = analyzeArtistImageIntegrity(
    dedupedArtists.map((a) => ({
      id: String(a.id),
      name: String(a.name || "Unknown"),
      slug: (a.slug as string | null) ?? null,
      photo_url: (a.photo_url as string | null) ?? null,
      banner_url: (a.banner_url as string | null) ?? null,
      cover_image_url: (a.cover_image_url as string | null) ?? null,
    })),
  );
  const imageReportByArtist = new Map<string, ArtistImageIntegrityReport>(
    imageAudit.reports.map((r) => [r.artist_id, r]),
  );

  // Duplicate Pairs Audit (exact + compact + stored warnings + near-spelling)
  const duplicatePairs = buildDuplicatePairs(
    dedupedArtists,
    songCountByArtist,
    settings.duplicateSimilarityThreshold,
  );
  const duplicateWarningByArtist = new Map<
    string,
    NonNullable<AutoDetectionArtistRow["duplicate_warning"]>
  >();
  for (const pair of duplicatePairs) {
    for (const [self, other] of [
      [pair.primary, pair.duplicate],
      [pair.duplicate, pair.primary],
    ] as const) {
      const current = duplicateWarningByArtist.get(self.id) || {
        detected_at: new Date().toISOString(),
        candidates: [],
      };
      if (!current.candidates.some((c) => c.artist_id === other.id)) {
        current.candidates.push({
          artist_id: other.id,
          name: other.name,
          slug: other.slug,
          similarity: pair.similarity,
          reason: pair.reason,
        });
      }
      duplicateWarningByArtist.set(self.id, current);
    }
  }

  const resultsByArtist = new Map<string, DetectionResultRow[]>();
  const artistMetaLookup = new Map<
    string,
    { name: string; slug: string | null; photo_url: string | null }
  >();
  for (const raw of dedupedArtists) {
    artistMetaLookup.set(String(raw.id), {
      name: String(raw.name || "Unknown"),
      slug: (raw.slug as string | null) ?? null,
      photo_url: (raw.photo_url as string | null) ?? null,
    });
  }

  const resultsByStatus = {
    pending: 0,
    detecting: 0,
    found: 0,
    needs_review: 0,
    approved: 0,
    rejected: 0,
    failed: 0,
  };

  const enrichedResults: DetectionResultRow[] = allResultRows.map((r) => {
    if (r.status in resultsByStatus) {
      resultsByStatus[r.status as keyof typeof resultsByStatus] += 1;
    }
    const meta = artistMetaLookup.get(r.artist_id);
    const enriched: DetectionResultRow = {
      ...r,
      confidence: Number(r.confidence ?? 0),
      artist_name: meta?.name || "Unknown",
      artist_slug: meta?.slug ?? null,
      artist_photo_url: meta?.photo_url ?? null,
    };
    const list = resultsByArtist.get(r.artist_id) || [];
    list.push(enriched);
    resultsByArtist.set(r.artist_id, list);
    return enriched;
  });

  const jobs = (jobsRes.data || []) as DetectionJobRow[];
  const activeJob =
    jobs.find((j) => j.status === "pending" || j.status === "detecting") || null;
  const activeArtistSet = new Set<string>(
    activeJob ? activeJob.artist_ids.slice(activeJob.last_processed_index) : [],
  );

  const missingByField: Record<DetectableFieldName, number> = {
    photo_url: 0,
    banner_url: 0,
    cover_image_url: 0,
    bio: 0,
    country: 0,
    genres: 0,
    instagram_url: 0,
    facebook_url: 0,
    twitter_url: 0,
    youtube_url: 0,
    website_url: 0,
    threads_url: 0,
  };

  const metrics: AutoDetectionMetrics = {
    totalArtists: 0,
    detectedArtistsCount: 0,
    artistsWithMissingFieldsCount: 0,
    completeArtistsCount: 0,
    autoCreatedCount: 0,
    pendingReviewCount: 0,
    verifiedArtistsCount: 0,
    unverifiedArtistsCount: 0,
    rejectedArtistsCount: 0,
    missingByField,
    missingSocialLinksCount: 0,
    unverifiedSocialLinksCount: 0,
    duplicateWarningsCount: 0,
    duplicatePairsCount: duplicatePairs.length,
    imageIntegrityIssuesCount: imageAudit.summary.artistsWithIssues,
    imageIntegritySummary: {
      missingPhoto: imageAudit.summary.missingPhoto,
      missingBanner: imageAudit.summary.missingBanner,
      missingCover: imageAudit.summary.missingCover,
      invalidUrl: imageAudit.summary.invalidUrl,
      selfReusedAsset: imageAudit.summary.selfReusedAsset,
      crossArtistDuplicate: imageAudit.summary.crossArtistDuplicate,
    },
    resultsByStatus,
  };

  const SOCIAL_FIELDS: DetectableFieldName[] = [
    "instagram_url",
    "facebook_url",
    "twitter_url",
    "youtube_url",
    "website_url",
    "threads_url",
  ];

  const rows: AutoDetectionArtistRow[] = dedupedArtists.map((raw) => {
    const a = raw as Record<string, unknown> & {
      id: string;
      name: string;
      photo_url: string | null;
      banner_url: string | null;
      cover_image_url: string | null;
      bio: string | null;
      country: string | null;
      genres: string[] | null;
      aliases: string[] | null;
      external_ids: Record<string, unknown> | null;
      instagram_url: string | null;
      facebook_url: string | null;
      twitter_url: string | null;
      youtube_url: string | null;
      threads_url: string | null;
      website_url: string | null;
      metadata: Record<string, unknown> | null;
      verification_status: "unverified" | "pending" | "verified" | "rejected";
      is_verified: boolean;
      auto_created: boolean | null;
      enrichment_status: string | null;
      last_enriched_at: string | null;
      duplicate_warning: AutoDetectionArtistRow["duplicate_warning"];
    };

    const missingFields = getMissingArtistFields(a);
    for (const f of missingFields) {
      missingByField[f] += 1;
    }

    const effectiveDuplicateWarning =
      duplicateWarningByArtist.get(a.id) || a.duplicate_warning || null;

    const socialEval = evaluateArtistSocialVerification(a);
    const staged = resultsByArtist.get(a.id) || [];
    const imgReport = imageReportByArtist.get(a.id);

    let workflowStatus: AutoDetectionArtistRow["workflow_status"] = "pending";
    if (activeArtistSet.has(a.id)) {
      workflowStatus = "detecting";
    } else if (staged.some((r) => r.status === "failed")) {
      workflowStatus = "failed";
    } else if (staged.some((r) => r.status === "needs_review")) {
      workflowStatus = "needs_review";
    } else if (staged.some((r) => r.status === "found")) {
      workflowStatus = "found";
    } else if (missingFields.length === 0) {
      workflowStatus = staged.some((r) => r.status === "approved") ? "approved" : "complete";
    } else if (staged.some((r) => r.status === "approved")) {
      workflowStatus = "approved";
    } else if (staged.some((r) => r.status === "rejected")) {
      workflowStatus = "rejected";
    } else {
      workflowStatus = "pending";
    }

    const confidenceCandidates = staged
      .filter((r) => r.confidence > 0)
      .map((r) => r.confidence);
    const confidenceScore =
      confidenceCandidates.length > 0
        ? Number(
            (
              confidenceCandidates.reduce((sum, val) => sum + val, 0) /
              confidenceCandidates.length
            ).toFixed(3),
          )
        : a.is_verified || a.verification_status === "verified"
          ? 1
          : null;

    const latestDetectedAt = staged[0]?.detected_at || null;
    const lastCheckedAt = a.last_enriched_at || latestDetectedAt || null;

    metrics.totalArtists += 1;
    if (a.auto_created || staged.length > 0) metrics.detectedArtistsCount += 1;
    if (missingFields.length > 0) metrics.artistsWithMissingFieldsCount += 1;
    else metrics.completeArtistsCount += 1;
    if (a.auto_created) metrics.autoCreatedCount += 1;
    if (
      a.verification_status === "pending" ||
      staged.some((r) => r.status === "found" || r.status === "needs_review")
    ) {
      metrics.pendingReviewCount += 1;
    }
    if (a.verification_status === "verified" || a.is_verified) {
      metrics.verifiedArtistsCount += 1;
    } else if (a.verification_status === "rejected") {
      metrics.rejectedArtistsCount += 1;
    } else {
      metrics.unverifiedArtistsCount += 1;
    }
    if (SOCIAL_FIELDS.some((sf) => missingFields.includes(sf))) {
      metrics.missingSocialLinksCount += 1;
    }
    if (socialEval.hasUnverifiedSocials) metrics.unverifiedSocialLinksCount += 1;
    if (effectiveDuplicateWarning) metrics.duplicateWarningsCount += 1;

    return {
      ...a,
      genres: Array.isArray(a.genres) ? a.genres : [],
      aliases: Array.isArray(a.aliases) ? a.aliases : [],
      external_ids:
        a.external_ids && typeof a.external_ids === "object" ? a.external_ids : {},
      auto_created: Boolean(a.auto_created),
      enrichment_status: a.enrichment_status || "not_started",
      last_checked_at: lastCheckedAt,
      confidence_score: confidenceScore,
      duplicate_warning: effectiveDuplicateWarning,
      songs_count: songCountByArtist.get(a.id) || 0,
      missing_fields: missingFields,
      workflow_status: workflowStatus,
      staged_results: staged,
      has_any_socials: socialEval.hasAnySocialUrl,
      has_unverified_socials: socialEval.hasUnverifiedSocials,
      verified_social_platforms: socialEval.verifiedPlatforms,
      unverified_social_platforms: socialEval.unverifiedPlatforms,
      image_integrity_issues: imgReport?.issues || [],
      image_integrity_details: imgReport?.details || [],
    } as unknown as AutoDetectionArtistRow;
  });

  return {
    metrics,
    artists: rows,
    results: enrichedResults,
    duplicatePairs,
    imageIntegrityReports: imageAudit.reports,
    jobs,
    activeJob,
    logs: (logsRes.data || []) as ArtistDetectionLogRow[],
    settings,
  };
}

export async function createDetectionJob(options: {
  mode: "all_missing" | "full_scan" | "missing_field" | "selected" | "retry_failed";
  missingField?: DetectableFieldName;
  artistIds?: string[];
  adminId?: string | null;
}): Promise<{
  success: boolean;
  job?: DetectionJobRow;
  conflict?: boolean;
  activeJob?: DetectionJobRow;
  error?: string;
}> {
  await expireStaleDetectionJobs();

  const { data: existingActive } = await supabaseAdmin
    .from("artist_detection_jobs")
    .select("*")
    .in("status", ["pending", "detecting"])
    .eq("lock_key", "global_artist_detection")
    .maybeSingle();

  if (existingActive) {
    return {
      success: false,
      conflict: true,
      activeJob: existingActive as DetectionJobRow,
      error: "A detection job is already running. Pause, cancel, or let it finish first.",
    };
  }

  const allArtists = await fetchAllPaginated<Record<string, unknown>>(
    "artists",
    "id, name, photo_url, banner_url, cover_image_url, bio, country, genres, instagram_url, facebook_url, twitter_url, youtube_url, website_url, threads_url",
    (q) =>
      q
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .order("id", { ascending: true }),
  );

  let targetIds: string[] = [];

  if (options.mode === "selected" && options.artistIds?.length) {
    const requested = new Set(options.artistIds);
    targetIds = allArtists
      .filter((a) => requested.has(String(a.id)))
      .map((a) => String(a.id));
  } else if (options.mode === "retry_failed") {
    const { data: failedRows } = await supabaseAdmin
      .from("artist_detection_results")
      .select("artist_id")
      .eq("status", "failed");
    const failedArtistSet = new Set((failedRows || []).map((r) => r.artist_id));
    targetIds = allArtists
      .filter((a) => failedArtistSet.has(String(a.id)))
      .map((a) => String(a.id));
  } else if (options.mode === "full_scan") {
    targetIds = allArtists.map((a) => String(a.id));
  } else if (options.mode === "missing_field" && options.missingField) {
    const field = options.missingField;
    targetIds = allArtists
      .filter((a) =>
        getMissingArtistFields(a as ArtistMissingFieldCheckInput).includes(field),
      )
      .map((a) => String(a.id));
  } else {
    targetIds = allArtists
      .filter((a) => getMissingArtistFields(a as ArtistMissingFieldCheckInput).length > 0)
      .map((a) => String(a.id));
  }

  targetIds = Array.from(new Set(targetIds));

  if (targetIds.length === 0) {
    return {
      success: false,
      error:
        options.mode === "retry_failed"
          ? "No failed detection records found to retry."
          : "All matching artists already have complete information across all 12 fields.",
    };
  }

  const targetFilter =
    options.mode === "missing_field" && options.missingField
      ? `missing:${options.missingField}`
      : options.mode;

  const triggerType =
    options.mode === "retry_failed"
      ? "retry_failed"
      : options.mode === "full_scan"
        ? "full_scan"
        : options.mode === "all_missing"
          ? "missing_data_scan"
          : targetIds.length === 1
            ? "single_artist"
            : "manual";

  const now = new Date().toISOString();
  const initialDetails: JobTelemetryDetails = {
    stage: "queued",
    last_activity: now,
    new_discovered: 0,
    existing_matched: 0,
    duplicates_detected: 0,
    recent_events: [
      {
        at: now,
        level: "info",
        message: `Queued ${targetIds.length} artist(s) for ${targetFilter} scan`,
      },
    ],
    errors: [],
  };

  const { data: job, error: insertErr } = await supabaseAdmin
    .from("artist_detection_jobs")
    .insert({
      status: "pending",
      trigger_type: triggerType,
      target_filter: targetFilter,
      total_artists: targetIds.length,
      scanned_artists: 0,
      processed_artists: 0,
      found_count: 0,
      needs_review_count: 0,
      failed_count: 0,
      skipped_count: 0,
      artist_ids: targetIds,
      last_processed_index: 0,
      lock_key: "global_artist_detection",
      error_details: initialDetails,
      created_by: options.adminId || null,
      created_at: now,
      updated_at: now,
    })
    .select("*")
    .single();

  if (insertErr) {
    if (insertErr.code === "23505") {
      const { data: active } = await supabaseAdmin
        .from("artist_detection_jobs")
        .select("*")
        .in("status", ["pending", "detecting"])
        .eq("lock_key", "global_artist_detection")
        .maybeSingle();
      return {
        success: false,
        conflict: true,
        activeJob: (active as DetectionJobRow) || undefined,
        error: "Another detection job was just started concurrently.",
      };
    }
    return {
      success: false,
      error: `Failed to create detection job: ${insertErr.message}`,
    };
  }

  await supabaseAdmin.from("artist_detection_logs").insert({
    raw_name: `Batch Scan (${targetFilter})`,
    normalized_name: targetFilter,
    role: "primary",
    action: "detection_started",
    source: `job:${job.id}`,
    details: {
      job_id: job.id,
      total_artists: targetIds.length,
      mode: options.mode,
    },
    created_by: options.adminId || null,
  });

  return { success: true, job: job as DetectionJobRow };
}

export async function processDetectionJobBatch(
  jobId: string,
  options: { batchSize?: number; adminId?: string | null } = {},
): Promise<{
  success: boolean;
  job?: DetectionJobRow;
  done: boolean;
  batchOutcomes?: ArtistDetectionOutcome[];
  error?: string;
}> {
  const settings = await getArtistDetectionSettings();
  const batchSize = Math.max(
    1,
    Math.min(options.batchSize ?? settings.batchSize ?? 4, 8),
  );

  const { data: jobRow, error: jobFetchErr } = await supabaseAdmin
    .from("artist_detection_jobs")
    .select("*")
    .eq("id", jobId)
    .maybeSingle();

  if (jobFetchErr || !jobRow) {
    return {
      success: false,
      done: true,
      error: jobFetchErr?.message || "Detection job not found",
    };
  }

  const job = jobRow as DetectionJobRow;
  if (
    job.status === "completed" ||
    job.status === "completed_with_errors" ||
    job.status === "cancelled" ||
    job.status === "paused"
  ) {
    return { success: true, job, done: true, batchOutcomes: [] };
  }

  if (job.status === "failed") {
    return {
      success: false,
      job,
      done: true,
      error:
        job.error_message ||
        "Job is in failed state; click Resume/Retry to restart it.",
    };
  }

  const now = new Date().toISOString();
  if (job.status === "pending") {
    const { error: startErr } = await supabaseAdmin
      .from("artist_detection_jobs")
      .update({
        status: "detecting",
        started_at: job.started_at || now,
        updated_at: now,
      })
      .eq("id", job.id)
      .eq("status", "pending");
    if (startErr) {
      return {
        success: false,
        done: false,
        error: `Failed to start job: ${startErr.message}`,
      };
    }
  }

  const startIndex = Math.max(0, job.last_processed_index);
  const sliceIds = job.artist_ids.slice(startIndex, startIndex + batchSize);
  const targetFields: DetectableFieldName[] | undefined =
    job.target_filter.startsWith("missing:")
      ? [job.target_filter.replace("missing:", "") as DetectableFieldName]
      : undefined;

  let batchFound = 0;
  let batchNeedsReview = 0;
  let batchFailed = 0;
  let batchSkipped = 0;
  let batchMatched = 0;
  const batchOutcomes: ArtistDetectionOutcome[] = [];
  const prevDetails: JobTelemetryDetails =
    job.error_details && typeof job.error_details === "object"
      ? job.error_details
      : {};
  const recentEvents = [...(prevDetails.recent_events || [])];
  const recordedErrors = [...(prevDetails.errors || [])];

  try {
    for (const artistId of sliceIds) {
      // Check if admin paused/cancelled the job mid-batch before processing next artist
      const { data: latestStatus } = await supabaseAdmin
        .from("artist_detection_jobs")
        .select("status")
        .eq("id", job.id)
        .maybeSingle();
      if (
        latestStatus &&
        (latestStatus.status === "paused" || latestStatus.status === "cancelled")
      ) {
        const { data: currentJob } = await supabaseAdmin
          .from("artist_detection_jobs")
          .select("*")
          .eq("id", job.id)
          .single();
        return {
          success: true,
          job: (currentJob as DetectionJobRow) || job,
          done: true,
          batchOutcomes,
        };
      }

      const outcome = await detectArtistMissingFieldCandidates(artistId, {
        jobId: job.id,
        targetFields,
        adminId: options.adminId || null,
        settings,
      });
      batchOutcomes.push(outcome);

      const eventAt = new Date().toISOString();
      if (outcome.status === "failed") {
        batchFailed += 1;
        recentEvents.unshift({
          at: eventAt,
          artist: outcome.artistName,
          level: "error",
          message: outcome.error || "External source lookup failed",
        });
        recordedErrors.unshift({
          artist_id: outcome.artistId,
          artist_name: outcome.artistName,
          error: outcome.error || "External source lookup failed",
          at: eventAt,
        });
      } else if (outcome.status === "skipped_complete") {
        batchSkipped += 1;
        batchMatched += 1;
        // Touch last_enriched_at on full_scan so Last Checked stays accurate
        await supabaseAdmin
          .from("artists")
          .update({ last_enriched_at: eventAt })
          .eq("id", artistId);
        recentEvents.unshift({
          at: eventAt,
          artist: outcome.artistName,
          level: "info",
          message: "Complete profile verified (12/12 fields present)",
        });
      } else if (outcome.status === "no_new_data") {
        batchSkipped += 1;
        batchMatched += 1;
        recentEvents.unshift({
          at: eventAt,
          artist: outcome.artistName,
          level: "info",
          message: "Checked external sources; no new verified fields available",
        });
      } else {
        batchMatched += 1;
        const foundHere = outcome.candidates.filter((c) => c.status === "found").length;
        const reviewHere = outcome.candidates.filter(
          (c) => c.status === "needs_review",
        ).length;
        batchFound += foundHere;
        batchNeedsReview += reviewHere;

        // Safe optional auto-apply ONLY if automaticEnrichment is ON, manualApprovalRequired is OFF, and confidence >= threshold
        if (
          settings.automaticEnrichment &&
          !settings.manualApprovalRequired &&
          foundHere > 0
        ) {
          const { data: stagedRows } = await supabaseAdmin
            .from("artist_detection_results")
            .select("id, confidence, status")
            .eq("artist_id", artistId)
            .eq("status", "found")
            .gte("confidence", settings.confidenceThreshold);
          const autoApplyIds = (stagedRows || []).map((r) => r.id);
          if (autoApplyIds.length > 0) {
            await applyDetectionApprovals(autoApplyIds, options.adminId || null);
          }
        }

        recentEvents.unshift({
          at: eventAt,
          artist: outcome.artistName,
          level: foundHere > 0 ? "success" : "warning",
          message: `Staged ${outcome.candidates.length} field(s): ${outcome.candidates.map((c) => c.field_name).join(", ")}`,
        });
      }
    }

    const nextIndex = startIndex + sliceIds.length;
    const isFinished = nextIndex >= job.artist_ids.length;
    const totalFailed = job.failed_count + batchFailed;
    const finalStatus: DetectionJobRow["status"] = isFinished
      ? totalFailed > 0
        ? "completed_with_errors"
        : "completed"
      : "detecting";

    const updateTime = new Date().toISOString();
    const nextDetails: JobTelemetryDetails = {
      stage: isFinished ? "completed" : "enriching_artists",
      last_activity: updateTime,
      new_discovered: (prevDetails.new_discovered || 0) + batchFound + batchNeedsReview,
      existing_matched: (prevDetails.existing_matched || 0) + batchMatched,
      duplicates_detected: prevDetails.duplicates_detected || 0,
      recent_events: recentEvents.slice(0, 40),
      errors: recordedErrors.slice(0, 30),
    };

    const { data: updatedJob, error: updateErr } = await supabaseAdmin
      .from("artist_detection_jobs")
      .update({
        status: finalStatus,
        scanned_artists: nextIndex,
        processed_artists: nextIndex,
        last_processed_index: nextIndex,
        found_count: job.found_count + batchFound,
        needs_review_count: job.needs_review_count + batchNeedsReview,
        failed_count: totalFailed,
        skipped_count: job.skipped_count + batchSkipped,
        lock_key: isFinished ? null : job.lock_key,
        error_details: nextDetails,
        completed_at: isFinished ? updateTime : null,
        updated_at: updateTime,
      })
      .eq("id", job.id)
      .in("status", ["pending", "detecting"])
      .select("*")
      .maybeSingle();

    if (updateErr) {
      await supabaseAdmin
        .from("artist_detection_jobs")
        .update({
          status: "failed",
          lock_key: null,
          error_message: `Database progress update failed: ${updateErr.message}`,
          updated_at: new Date().toISOString(),
        })
        .eq("id", job.id);
      return {
        success: false,
        done: true,
        error: `Database update failed: ${updateErr.message}`,
      };
    }

    // If updatedJob is null, job was paused/cancelled concurrently
    if (!updatedJob) {
      const { data: fresh } = await supabaseAdmin
        .from("artist_detection_jobs")
        .select("*")
        .eq("id", job.id)
        .maybeSingle();
      return {
        success: true,
        job: (fresh as DetectionJobRow) || job,
        done: true,
        batchOutcomes,
      };
    }

    if (isFinished) {
      safeRevalidatePath("/admin/artists/auto-detection");
      safeRevalidatePath("/admin/artists");
    }

    return {
      success: true,
      job: updatedJob as DetectionJobRow,
      done: isFinished,
      batchOutcomes,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Batch processing failed";
    await supabaseAdmin
      .from("artist_detection_jobs")
      .update({
        status: "failed",
        lock_key: null,
        error_message: errMsg,
        updated_at: new Date().toISOString(),
      })
      .eq("id", job.id);

    return {
      success: false,
      done: true,
      error: errMsg,
    };
  }
}

export async function pauseOrCancelDetectionJob(
  jobId: string,
  targetStatus: "paused" | "cancelled",
  adminId?: string | null,
): Promise<{ success: boolean; job?: DetectionJobRow; error?: string }> {
  const { data: existing } = await supabaseAdmin
    .from("artist_detection_jobs")
    .select("*")
    .eq("id", jobId)
    .in("status", ["pending", "detecting", "paused"])
    .maybeSingle();

  if (!existing) {
    return { success: false, error: "Active job not found" };
  }

  const now = new Date().toISOString();
  const prevDetails =
    existing.error_details && typeof existing.error_details === "object"
      ? (existing.error_details as JobTelemetryDetails)
      : {};

  const nextDetails: JobTelemetryDetails = {
    ...prevDetails,
    stage: targetStatus,
    last_activity: now,
    recent_events: [
      {
        at: now,
        level: "warning" as const,
        message:
          targetStatus === "paused"
            ? `Job paused at ${existing.last_processed_index}/${existing.total_artists} artists`
            : `Job cancelled at ${existing.last_processed_index}/${existing.total_artists} artists`,
      },
      ...(prevDetails.recent_events || []),
    ].slice(0, 40),
  };

  const { data, error } = await supabaseAdmin
    .from("artist_detection_jobs")
    .update({
      status: targetStatus,
      lock_key: null,
      error_message:
        targetStatus === "paused"
          ? "Paused by admin (resumable from checkpoint)"
          : "Cancelled by admin",
      error_details: nextDetails,
      updated_at: now,
    })
    .eq("id", jobId)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return { success: false, error: error?.message || "Failed to update job" };
  }

  await supabaseAdmin.from("artist_detection_logs").insert({
    raw_name: `Job ${jobId.slice(0, 8)}`,
    normalized_name: targetStatus,
    role: "primary",
    action: "job_paused",
    source: `job:${jobId}`,
    details: { target_status: targetStatus, last_processed_index: existing.last_processed_index },
    created_by: adminId || null,
  });

  return { success: true, job: data as DetectionJobRow };
}

export async function resumeOrRetryDetectionJob(
  jobId: string,
  adminId?: string | null,
): Promise<{ success: boolean; job?: DetectionJobRow; error?: string }> {
  await expireStaleDetectionJobs();

  const { data: jobRow, error } = await supabaseAdmin
    .from("artist_detection_jobs")
    .select("*")
    .eq("id", jobId)
    .maybeSingle();

  if (error || !jobRow) {
    return { success: false, error: error?.message || "Job not found" };
  }

  const job = jobRow as DetectionJobRow;

  const { data: activeOther } = await supabaseAdmin
    .from("artist_detection_jobs")
    .select("id")
    .in("status", ["pending", "detecting"])
    .eq("lock_key", "global_artist_detection")
    .neq("id", jobId)
    .maybeSingle();

  if (activeOther) {
    return { success: false, error: "Another detection job is currently running." };
  }

  // Case 1: Paused, failed, or cancelled mid-way -> resume from last_processed_index!
  if (
    (job.status === "paused" || job.status === "failed" || job.status === "cancelled") &&
    job.last_processed_index < job.total_artists
  ) {
    const now = new Date().toISOString();
    const prevDetails =
      job.error_details && typeof job.error_details === "object"
        ? (job.error_details as JobTelemetryDetails)
        : {};
    const nextDetails: JobTelemetryDetails = {
      ...prevDetails,
      stage: "resuming",
      last_activity: now,
      recent_events: [
        {
          at: now,
          level: "info" as const,
          message: `Resumed job from artist #${job.last_processed_index + 1}`,
        },
        ...(prevDetails.recent_events || []),
      ].slice(0, 40),
    };

    const { data: resumed, error: resumeErr } = await supabaseAdmin
      .from("artist_detection_jobs")
      .update({
        status: "pending",
        lock_key: "global_artist_detection",
        error_message: null,
        error_details: nextDetails,
        updated_at: now,
      })
      .eq("id", job.id)
      .select("*")
      .single();

    if (resumeErr || !resumed) {
      return { success: false, error: resumeErr?.message || "Failed to resume job" };
    }

    await supabaseAdmin.from("artist_detection_logs").insert({
      raw_name: `Job ${job.id.slice(0, 8)}`,
      normalized_name: "resumed",
      role: "primary",
      action: "job_resumed",
      source: `job:${job.id}`,
      details: { last_processed_index: job.last_processed_index },
      created_by: adminId || null,
    });

    return { success: true, job: resumed as DetectionJobRow };
  }

  // Case 2: Completed with errors or finished -> create retry job for failed artists
  const { data: failedResults } = await supabaseAdmin
    .from("artist_detection_results")
    .select("artist_id")
    .eq("status", "failed");

  const failedArtistIds = Array.from(
    new Set(
      (failedResults || [])
        .map((r) => r.artist_id)
        .filter((id) => job.artist_ids.length === 0 || job.artist_ids.includes(id)),
    ),
  );

  if (failedArtistIds.length === 0) {
    return { success: false, error: "No failed records remain for this job." };
  }

  return createDetectionJob({
    mode: "selected",
    artistIds: failedArtistIds,
    adminId,
  });
}

export async function reviewDetectionResultsWorkflow(input: {
  action: "approve" | "reject" | "approve_artist_all";
  resultIds?: string[];
  artistId?: string;
  reason?: string;
  adminId: string | null;
}) {
  let targetIds = input.resultIds || [];

  if (input.action === "approve_artist_all" && input.artistId) {
    const { data: artistRows } = await supabaseAdmin
      .from("artist_detection_results")
      .select("id")
      .eq("artist_id", input.artistId)
      .in("status", ["found", "needs_review", "pending"]);
    targetIds = (artistRows || []).map((r) => r.id);
  }

  if (input.action === "reject") {
    const res = await rejectDetectionResults(targetIds, input.adminId, input.reason);
    safeRevalidatePath("/admin/artists/auto-detection");
    safeRevalidatePath("/admin/artists");
    return { success: true, ...res };
  }

  const res = await applyDetectionApprovals(targetIds, input.adminId);
  safeRevalidatePath("/admin/artists/auto-detection");
  safeRevalidatePath("/admin/artists");
  safeRevalidatePath("/");
  return {
    success: res.errors.length === 0 || res.approvedAppliedCount > 0,
    ...res,
  };
}

export async function mergeArtistsWorkflow(input: {
  primaryId: string;
  duplicateId: string;
  mergedFields?: Record<string, unknown>;
  adminId: string | null;
}): Promise<{
  success: boolean;
  summary?: {
    movedSongArtists: number;
    mergedSongArtists: number;
    movedSongCredits: number;
    movedSongs: number;
    movedAlbums: number;
    movedFollows: number;
  };
  error?: string;
}> {
  if (!input.primaryId || !input.duplicateId) {
    return { success: false, error: "Both primary and duplicate artist IDs are required." };
  }
  if (input.primaryId === input.duplicateId) {
    return { success: false, error: "Cannot merge an artist record into itself." };
  }

  const fields = input.mergedFields || {};

  // Try atomic Postgres RPC first
  const { data: rpcData, error: rpcErr } = await supabaseAdmin.rpc(
    "merge_artists_atomic",
    {
      p_primary_id: input.primaryId,
      p_duplicate_id: input.duplicateId,
      p_merged_fields: fields,
      p_admin_id: input.adminId,
    },
  );

  if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0) {
    const row = rpcData[0] as Record<string, number>;
    safeRevalidatePath("/admin/artists/auto-detection");
    safeRevalidatePath("/admin/artists");
    safeRevalidatePath("/artists");
    return {
      success: true,
      summary: {
        movedSongArtists: Number(row.moved_song_artists || 0),
        mergedSongArtists: Number(row.merged_song_artists || 0),
        movedSongCredits: Number(row.moved_song_credits || 0),
        movedSongs: Number(row.moved_songs || 0),
        movedAlbums: Number(row.moved_albums || 0),
        movedFollows: Number(row.moved_follows || 0),
      },
    };
  }

  // Fallback safe merge if RPC hasn't been deployed yet
  const [{ data: primary }, { data: duplicate }] = await Promise.all([
    supabaseAdmin
      .from("artists")
      .select("*")
      .eq("id", input.primaryId)
      .is("deleted_at", null)
      .maybeSingle(),
    supabaseAdmin
      .from("artists")
      .select("*")
      .eq("id", input.duplicateId)
      .is("deleted_at", null)
      .maybeSingle(),
  ]);

  if (!primary || !duplicate) {
    return { success: false, error: "One or both artists were not found or already merged." };
  }

  const now = new Date().toISOString();

  // 1. Transfer song_artists safely
  const { data: dupLinks } = await supabaseAdmin
    .from("song_artists")
    .select("*")
    .eq("artist_id", input.duplicateId);
  const { data: primLinks } = await supabaseAdmin
    .from("song_artists")
    .select("*")
    .eq("artist_id", input.primaryId);

  const primBySong = new Map((primLinks || []).map((l) => [l.song_id, l]));
  let movedSongArtists = 0;
  let mergedSongArtists = 0;

  for (const dl of dupLinks || []) {
    const pl = primBySong.get(dl.song_id);
    if (pl) {
      const combinedRoles = Array.from(
        new Set([
          ...(Array.isArray(pl.roles) ? pl.roles : [pl.role]),
          ...(Array.isArray(dl.roles) ? dl.roles : [dl.role]),
        ]),
      ).filter(Boolean);
      await supabaseAdmin
        .from("song_artists")
        .update({ roles: combinedRoles })
        .eq("song_id", dl.song_id)
        .eq("artist_id", input.primaryId);
      await supabaseAdmin
        .from("song_artists")
        .delete()
        .eq("song_id", dl.song_id)
        .eq("artist_id", input.duplicateId);
      mergedSongArtists += 1;
    } else {
      await supabaseAdmin
        .from("song_artists")
        .update({ artist_id: input.primaryId })
        .eq("song_id", dl.song_id)
        .eq("artist_id", input.duplicateId);
      movedSongArtists += 1;
    }
  }

  // 2. Transfer songs, song_credits, albums, follows
  const [songsUpd, creditsUpd, albumsUpd] = await Promise.all([
    supabaseAdmin
      .from("songs")
      .update({ artist_id: input.primaryId, updated_at: now })
      .eq("artist_id", input.duplicateId)
      .select("id"),
    supabaseAdmin
      .from("song_credits")
      .update({ artist_id: input.primaryId, updated_at: now })
      .eq("artist_id", input.duplicateId)
      .select("id"),
    supabaseAdmin
      .from("albums")
      .update({ artist_id: input.primaryId, updated_at: now })
      .eq("artist_id", input.duplicateId)
      .select("id"),
  ]);

  // Follows
  const [{ data: primFollows }, { data: dupFollows }] = await Promise.all([
    supabaseAdmin
      .from("artist_follows")
      .select("user_id")
      .eq("artist_id", input.primaryId),
    supabaseAdmin
      .from("artist_follows")
      .select("id, user_id")
      .eq("artist_id", input.duplicateId),
  ]);
  const primFollowerUsers = new Set((primFollows || []).map((f) => f.user_id));
  let movedFollows = 0;
  for (const df of dupFollows || []) {
    if (primFollowerUsers.has(df.user_id)) {
      await supabaseAdmin.from("artist_follows").delete().eq("id", df.id);
    } else {
      await supabaseAdmin
        .from("artist_follows")
        .update({ artist_id: input.primaryId })
        .eq("id", df.id);
      movedFollows += 1;
    }
  }

  // Re-point detection logs, audit logs, and clean conflicting results
  await Promise.all([
    supabaseAdmin
      .from("artist_detection_logs")
      .update({ artist_id: input.primaryId })
      .eq("artist_id", input.duplicateId),
    supabaseAdmin
      .from("artist_enrichment_audit_log")
      .update({ artist_id: input.primaryId })
      .eq("artist_id", input.duplicateId),
    supabaseAdmin
      .from("artist_detection_results")
      .delete()
      .eq("artist_id", input.duplicateId),
  ]);

  // Merge primary artist fields + aliases
  const primNorm = normalizeArtistName(primary.name);
  const mergedAliases = Array.from(
    new Set([
      ...(Array.isArray(primary.aliases) ? primary.aliases : []),
      ...(Array.isArray(duplicate.aliases) ? duplicate.aliases : []),
      duplicate.name,
    ]),
  ).filter((val) => val && normalizeArtistName(val) !== primNorm);

  const mergedExternalIds = {
    ...(duplicate.external_ids && typeof duplicate.external_ids === "object"
      ? duplicate.external_ids
      : {}),
    ...(primary.external_ids && typeof primary.external_ids === "object"
      ? primary.external_ids
      : {}),
  };

  const pick = (key: string): string | null => {
    const custom = typeof fields[key] === "string" ? (fields[key] as string).trim() : "";
    if (custom) return custom;
    const pVal = typeof primary[key] === "string" ? (primary[key] as string).trim() : "";
    if (pVal) return pVal;
    const dVal = typeof duplicate[key] === "string" ? (duplicate[key] as string).trim() : "";
    return dVal || null;
  };

  const { error: primErr } = await supabaseAdmin
    .from("artists")
    .update({
      display_name: pick("display_name"),
      bio: pick("bio"),
      country: pick("country"),
      genres:
        Array.isArray(fields.genres) && fields.genres.length > 0
          ? fields.genres
          : Array.isArray(primary.genres) && primary.genres.length > 0
            ? primary.genres
            : duplicate.genres || [],
      photo_url: pick("photo_url"),
      banner_url: pick("banner_url"),
      cover_image_url: pick("cover_image_url"),
      instagram_url: pick("instagram_url"),
      facebook_url: pick("facebook_url"),
      twitter_url: pick("twitter_url"),
      youtube_url: pick("youtube_url"),
      threads_url: pick("threads_url"),
      website_url: pick("website_url"),
      aliases: mergedAliases,
      external_ids: mergedExternalIds,
      duplicate_warning: null,
      updated_at: now,
    })
    .eq("id", input.primaryId);

  if (primErr) {
    return { success: false, error: `Failed updating primary artist: ${primErr.message}` };
  }

  const { error: dupErr } = await supabaseAdmin
    .from("artists")
    .update({
      deleted_at: now,
      is_active: false,
      published: false,
      duplicate_warning: null,
      review_notes: `${primary.review_notes || ""} [Merged into ${input.primaryId} at ${now}]`.trim(),
      updated_at: now,
    })
    .eq("id", input.duplicateId);

  if (dupErr) {
    return { success: false, error: `Failed archiving duplicate artist: ${dupErr.message}` };
  }

  await supabaseAdmin.from("artist_detection_logs").insert({
    artist_id: input.primaryId,
    raw_name: primary.name,
    normalized_name: primary.normalized_name || normalizeArtistName(primary.name),
    role: "primary",
    action: "merged",
    source: "admin_merge",
    details: {
      merged_duplicate_id: input.duplicateId,
      merged_duplicate_name: duplicate.name,
      moved_song_artists: movedSongArtists,
      merged_song_artists: mergedSongArtists,
      moved_song_credits: creditsUpd.data?.length || 0,
      moved_songs: songsUpd.data?.length || 0,
      moved_albums: albumsUpd.data?.length || 0,
      moved_follows: movedFollows,
    },
    created_by: input.adminId,
  });

  safeRevalidatePath("/admin/artists/auto-detection");
  safeRevalidatePath("/admin/artists");
  safeRevalidatePath("/artists");

  return {
    success: true,
    summary: {
      movedSongArtists,
      mergedSongArtists,
      movedSongCredits: creditsUpd.data?.length || 0,
      movedSongs: songsUpd.data?.length || 0,
      movedAlbums: albumsUpd.data?.length || 0,
      movedFollows,
    },
  };
}

export async function getArtistFullDetailWorkflow(artistId: string) {
  const [artistRes, songArtistsRes, creditsRes, resultsRes, logsRes, auditRes] =
    await Promise.all([
      supabaseAdmin
        .from("artists")
        .select("*")
        .eq("id", artistId)
        .is("deleted_at", null)
        .maybeSingle(),
      supabaseAdmin
        .from("song_artists")
        .select("song_id, role, roles, position, songs(id, title, artist, album, release_date, published, image_url)")
        .eq("artist_id", artistId),
      supabaseAdmin
        .from("song_credits")
        .select("id, song_id, contributor_name, role_category, official_role, source, verification_status, songs(title)")
        .eq("artist_id", artistId),
      supabaseAdmin
        .from("artist_detection_results")
        .select("*")
        .eq("artist_id", artistId)
        .order("detected_at", { ascending: false }),
      supabaseAdmin
        .from("artist_detection_logs")
        .select("*")
        .eq("artist_id", artistId)
        .order("created_at", { ascending: false })
        .limit(80),
      supabaseAdmin
        .from("artist_enrichment_audit_log")
        .select("*")
        .eq("artist_id", artistId)
        .order("checked_at", { ascending: false })
        .limit(80),
    ]);

  if (artistRes.error || !artistRes.data) {
    return { success: false, error: artistRes.error?.message || "Artist not found" };
  }

  return {
    success: true,
    detail: {
      artist: artistRes.data,
      songLinks: songArtistsRes.data || [],
      credits: creditsRes.data || [],
      detectionResults: resultsRes.data || [],
      detectionLogs: logsRes.data || [],
      enrichmentAuditLogs: auditRes.data || [],
    },
  };
}

export { DETECTABLE_FIELD_NAMES };
