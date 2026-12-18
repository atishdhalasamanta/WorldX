import "./load-env";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  getCanonicalImageAssetKey,
  hasSameUnderlyingImageAsset,
  isFieldValueMissing,
  isValidImageCandidateUrl,
} from "../src/lib/artists/enrichment-validators";
import {
  type ImageSlot,
  dHashHammingDistance,
  fetchAndProbeImage,
  fetchCloudinaryDHash,
  isBlockedImageSourceUrl,
} from "../src/lib/artists/image-audit";
import {
  type ArtistForImageDiscovery,
  type GlobalImageUniquenessIndex,
  discoverAndUploadMissingImagesForArtist,
} from "../src/lib/artists/image-discovery";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

interface FullArtistRow extends ArtistForImageDiscovery {
  is_active: boolean;
  photo_public_id: string | null;
  banner_public_id: string | null;
  cover_image_public_id: string | null;
}

interface BaselineArtistAudit {
  id: string;
  name: string;
  photoStatus: string;
  bannerStatus: string;
  coverStatus: string;
  needsFields: ImageSlot[];
}

interface ArtistExecutionRecord {
  artistId: string;
  artistName: string;
  missingBefore: ImageSlot[];
  photoStatusBefore: string;
  bannerStatusBefore: string;
  coverStatusBefore: string;
  addedSlots: Array<{
    slot: ImageSlot;
    sourceName: string;
    sourceUrl: string;
    cloudinaryUrl: string;
    cloudinaryPublicId: string;
    width: number;
    height: number;
  }>;
  clearedSlots: Array<{ slot: ImageSlot; reason: string }>;
  leftBlankSlots: ImageSlot[];
  duplicatePreventedCount: number;
  failedUploads: Array<{ slot: ImageSlot; url: string; error: string }>;
  supabaseUpdated: boolean;
  verifiedUrlsOk: boolean;
  error?: string;
}

interface CheckpointFile {
  startedAt: string;
  updatedAt: string;
  processedIds: string[];
  records: ArtistExecutionRecord[];
}

const REPORT_PATH = path.resolve(process.cwd(), "scripts/artist_image_audit_report.json");
const CHECKPOINT_PATH = path.resolve(process.cwd(), "scripts/image_enrichment_checkpoint.json");
const DHASH_CACHE_PATH = path.resolve(process.cwd(), "scripts/cloudinary_dhash_cache.json");

async function fetchAllActiveArtists(): Promise<FullArtistRow[]> {
  const all: FullArtistRow[] = [];
  const pageSize = 1000;
  for (let p = 0; ; p++) {
    const { data, error } = await supabase
      .from("artists")
      .select(
        "id, name, slug, country, genres, aliases, is_active, photo_url, banner_url, cover_image_url, photo_public_id, banner_public_id, cover_image_public_id, youtube_url, website_url, instagram_url, external_ids",
      )
      .is("deleted_at", null)
      .eq("is_active", true)
      .order("name", { ascending: true })
      .range(p * pageSize, (p + 1) * pageSize - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...(data as FullArtistRow[]));
    if (data.length < pageSize) break;
  }
  return all;
}

async function buildGlobalUniquenessIndex(
  artists: FullArtistRow[],
): Promise<{
  uniqueness: GlobalImageUniquenessIndex;
  artistValidDHashes: Map<string, string[]>;
}> {
  const uniqueness: GlobalImageUniquenessIndex = {
    usedUrls: new Set<string>(),
    usedSha256: new Set<string>(),
    usedDHashes: [],
  };
  const artistValidDHashes = new Map<string, string[]>();

  const dhashCache: Record<string, string> = fs.existsSync(DHASH_CACHE_PATH)
    ? (JSON.parse(fs.readFileSync(DHASH_CACHE_PATH, "utf8")) as Record<string, string>)
    : {};

  // Collect unique canonical Cloudinary assets to compute compact 9x8 dHashes
  const cloudinaryJobs: Array<{ artistId: string; url: string; cacheKey: string }> = [];
  const seenCanonKeys = new Set<string>();
  const dhashSet = new Set<string>();

  for (const a of artists) {
    for (const u of [a.photo_url, a.banner_url, a.cover_image_url]) {
      const clean = (u || "").trim();
      if (!clean || isBlockedImageSourceUrl(clean) || !isValidImageCandidateUrl(clean)) continue;
      uniqueness.usedUrls.add(clean.toLowerCase());
      const canon = getCanonicalImageAssetKey(clean) || clean.toLowerCase();
      uniqueness.usedUrls.add(canon);

      if (clean.startsWith("https://res.cloudinary.com/") && !seenCanonKeys.has(canon)) {
        seenCanonKeys.add(canon);
        const cached = dhashCache[canon];
        if (cached) {
          if (!dhashSet.has(cached)) {
            dhashSet.add(cached);
            uniqueness.usedDHashes.push(cached);
          }
          const arr = artistValidDHashes.get(a.id) || [];
          arr.push(cached);
          artistValidDHashes.set(a.id, arr);
        } else {
          cloudinaryJobs.push({ artistId: a.id, url: clean, cacheKey: canon });
        }
      }
    }
  }

  console.log(
    `Loaded ${Object.keys(dhashCache).length} cached dHashes; fetching ${cloudinaryJobs.length} remaining unique Cloudinary assets...`,
  );
  const BATCH = 35;
  for (let i = 0; i < cloudinaryJobs.length; i += BATCH) {
    const slice = cloudinaryJobs.slice(i, i + BATCH);
    await Promise.all(
      slice.map(async ({ artistId, url, cacheKey }) => {
        const dhash = await fetchCloudinaryDHash(url);
        if (dhash) {
          dhashCache[cacheKey] = dhash;
          if (!dhashSet.has(dhash)) {
            dhashSet.add(dhash);
            uniqueness.usedDHashes.push(dhash);
          }
          const arr = artistValidDHashes.get(artistId) || [];
          arr.push(dhash);
          artistValidDHashes.set(artistId, arr);
        }
      }),
    );
    if ((i + BATCH) % 350 === 0 || i + BATCH >= cloudinaryJobs.length) {
      fs.writeFileSync(DHASH_CACHE_PATH, JSON.stringify(dhashCache));
      console.log(`  Indexed dHash ${Math.min(i + BATCH, cloudinaryJobs.length)}/${cloudinaryJobs.length}`);
    }
  }
  if (cloudinaryJobs.length > 0) {
    fs.writeFileSync(DHASH_CACHE_PATH, JSON.stringify(dhashCache));
  }

  return { uniqueness, artistValidDHashes };
}

async function evaluateCurrentNeeds(
  artist: FullArtistRow,
  baseline: BaselineArtistAudit | undefined,
): Promise<{
  repairSlots: Array<{ slot: ImageSlot; reason: string }>;
  preservedDHashes: string[];
}> {
  const repairSlots: Array<{ slot: ImageSlot; reason: string }> = [];
  const preservedUrls: string[] = [];
  const preservedDHashes: string[] = [];

  const checkLiveUrl = async (url: string, slot: ImageSlot): Promise<{ ok: boolean; reason?: string; dhash?: string | null }> => {
    const clean = url.trim();
    if (isFieldValueMissing(slot, clean)) return { ok: false, reason: "missing" };
    if (isBlockedImageSourceUrl(clean) || !isValidImageCandidateUrl(clean)) {
      return { ok: false, reason: "invalid_url" };
    }
    const probe = await fetchAndProbeImage(clean, { timeoutMs: 7000, includeDHash: true });
    if (!probe.ok) {
      return { ok: false, reason: `broken_http (${probe.error || probe.statusCode})` };
    }
    return { ok: true, dhash: probe.dhash };
  };

  // 1. Evaluate photo_url
  const photoUrl = artist.photo_url?.trim() || "";
  if (!photoUrl || baseline?.photoStatus === "invalid_url" || baseline?.photoStatus === "broken_http" || baseline?.photoStatus === "duplicate_cross_artist" || baseline?.photoStatus === "missing") {
    const check = photoUrl ? await checkLiveUrl(photoUrl, "photo_url") : { ok: false, reason: "missing" };
    if (!check.ok || baseline?.photoStatus === "duplicate_cross_artist") {
      repairSlots.push({ slot: "photo_url", reason: check.reason || baseline?.photoStatus || "missing" });
    } else {
      preservedUrls.push(photoUrl);
      if (check.dhash) preservedDHashes.push(check.dhash);
    }
  } else {
    preservedUrls.push(photoUrl);
    const dh = photoUrl.startsWith("https://res.cloudinary.com/") ? await fetchCloudinaryDHash(photoUrl) : null;
    if (dh) preservedDHashes.push(dh);
  }

  // 2. Evaluate banner_url
  const bannerUrl = artist.banner_url?.trim() || "";
  if (!bannerUrl || isFieldValueMissing("banner_url", bannerUrl)) {
    repairSlots.push({ slot: "banner_url", reason: "missing" });
  } else if (isBlockedImageSourceUrl(bannerUrl) || !isValidImageCandidateUrl(bannerUrl)) {
    repairSlots.push({ slot: "banner_url", reason: "invalid_url" });
  } else if (hasSameUnderlyingImageAsset(photoUrl, bannerUrl)) {
    repairSlots.push({ slot: "banner_url", reason: "reused_self" });
  } else if (baseline?.bannerStatus === "broken_http" || baseline?.bannerStatus === "duplicate_cross_artist") {
    const check = await checkLiveUrl(bannerUrl, "banner_url");
    if (!check.ok || baseline?.bannerStatus === "duplicate_cross_artist") {
      repairSlots.push({ slot: "banner_url", reason: check.reason || baseline?.bannerStatus });
    } else {
      preservedUrls.push(bannerUrl);
      if (check.dhash) preservedDHashes.push(check.dhash);
    }
  } else {
    preservedUrls.push(bannerUrl);
    const dh = bannerUrl.startsWith("https://res.cloudinary.com/") ? await fetchCloudinaryDHash(bannerUrl) : null;
    if (dh && preservedDHashes.some((p) => dHashHammingDistance(dh, p) <= 5)) {
      repairSlots.push({ slot: "banner_url", reason: "reused_self_perceptual" });
    } else if (dh) {
      preservedDHashes.push(dh);
    }
  }

  // 3. Evaluate cover_image_url
  const coverUrl = artist.cover_image_url?.trim() || "";
  if (!coverUrl || isFieldValueMissing("cover_image_url", coverUrl)) {
    repairSlots.push({ slot: "cover_image_url", reason: "missing" });
  } else if (isBlockedImageSourceUrl(coverUrl) || !isValidImageCandidateUrl(coverUrl)) {
    repairSlots.push({ slot: "cover_image_url", reason: "invalid_url" });
  } else if (
    hasSameUnderlyingImageAsset(photoUrl, coverUrl) ||
    hasSameUnderlyingImageAsset(bannerUrl, coverUrl)
  ) {
    repairSlots.push({ slot: "cover_image_url", reason: "reused_self" });
  } else if (baseline?.coverStatus === "broken_http" || baseline?.coverStatus === "duplicate_cross_artist") {
    const check = await checkLiveUrl(coverUrl, "cover_image_url");
    if (!check.ok || baseline?.coverStatus === "duplicate_cross_artist") {
      repairSlots.push({ slot: "cover_image_url", reason: check.reason || baseline?.coverStatus });
    } else {
      preservedUrls.push(coverUrl);
      if (check.dhash) preservedDHashes.push(check.dhash);
    }
  } else {
    const dh = coverUrl.startsWith("https://res.cloudinary.com/") ? await fetchCloudinaryDHash(coverUrl) : null;
    if (dh && preservedDHashes.some((p) => dHashHammingDistance(dh, p) <= 5)) {
      repairSlots.push({ slot: "cover_image_url", reason: "reused_self_perceptual" });
    } else if (dh) {
      preservedDHashes.push(dh);
    }
  }

  return { repairSlots, preservedDHashes };
}

async function main() {
  const limitArg = process.argv.find((a) => a.startsWith("--limit="));
  const limit = limitArg ? Number(limitArg.split("=")[1]) : Infinity;

  if (!fs.existsSync(REPORT_PATH)) {
    throw new Error(`Baseline audit report not found at ${REPORT_PATH}. Run run-complete-image-audit.ts first.`);
  }
  const baselineReport = JSON.parse(fs.readFileSync(REPORT_PATH, "utf8")) as {
    artists: BaselineArtistAudit[];
  };
  const baselineById = new Map<string, BaselineArtistAudit>(
    baselineReport.artists.map((a) => [a.id, a]),
  );

  let checkpoint: CheckpointFile = fs.existsSync(CHECKPOINT_PATH)
    ? (JSON.parse(fs.readFileSync(CHECKPOINT_PATH, "utf8")) as CheckpointFile)
    : {
        startedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        processedIds: [],
        records: [],
      };
  const processedSet = new Set(checkpoint.processedIds);

  console.log("Loading all active TuneX artists from Supabase...");
  const artists = await fetchAllActiveArtists();
  console.log(`Loaded ${artists.length} active artists. Already checkpointed: ${processedSet.size}.`);

  const { uniqueness } = await buildGlobalUniquenessIndex(artists);

  const candidates = artists.filter((a) => {
    if (processedSet.has(a.id)) return false;
    const base = baselineById.get(a.id);
    if (!base) return true;
    return base.needsFields.length > 0;
  });

  const toProcess = Number.isFinite(limit) ? candidates.slice(0, limit) : candidates;
  console.log(`Artists queued for processing in this run: ${toProcess.length}`);

  const CONCURRENCY = 8;
  for (let i = 0; i < toProcess.length; i += CONCURRENCY) {
    const batch = toProcess.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(
      batch.map(async (artist): Promise<ArtistExecutionRecord> => {
        const base = baselineById.get(artist.id);
        const rec: ArtistExecutionRecord = {
          artistId: artist.id,
          artistName: artist.name,
          missingBefore: base?.needsFields || [],
          photoStatusBefore: base?.photoStatus || "unknown",
          bannerStatusBefore: base?.bannerStatus || "unknown",
          coverStatusBefore: base?.coverStatus || "unknown",
          addedSlots: [],
          clearedSlots: [],
          leftBlankSlots: [],
          duplicatePreventedCount: 0,
          failedUploads: [],
          supabaseUpdated: false,
          verifiedUrlsOk: true,
        };

        try {
          const { repairSlots, preservedDHashes } = await evaluateCurrentNeeds(artist, base);
          if (repairSlots.length === 0) {
            return rec;
          }

          const neededSlots = repairSlots.map((r) => r.slot);
          const discovery = await discoverAndUploadMissingImagesForArtist(
            {
              ...artist,
              photo_url: repairSlots.some((r) => r.slot === "photo_url") ? null : artist.photo_url,
              banner_url: repairSlots.some((r) => r.slot === "banner_url") ? null : artist.banner_url,
              cover_image_url: repairSlots.some((r) => r.slot === "cover_image_url")
                ? null
                : artist.cover_image_url,
            },
            neededSlots,
            uniqueness,
            { localExistingDHashes: preservedDHashes },
          );

          rec.duplicatePreventedCount = discovery.duplicatePreventedCount;
          rec.failedUploads = discovery.failedUploads;

          const patch: Record<string, string | null> = {};

          for (const repair of repairSlots) {
            const up = discovery.uploaded[repair.slot];
            if (up) {
              // Verify saved Cloudinary URL returns HTTP 200 before saving to Supabase
              const verify = await fetchAndProbeImage(up.cloudinaryUrl, { timeoutMs: 7000 });
              if (verify.ok) {
                patch[repair.slot] = up.cloudinaryUrl;
                const pidCol =
                  repair.slot === "photo_url"
                    ? "photo_public_id"
                    : repair.slot === "banner_url"
                      ? "banner_public_id"
                      : "cover_image_public_id";
                patch[pidCol] = up.cloudinaryPublicId;
                rec.addedSlots.push({
                  slot: repair.slot,
                  sourceName: up.sourceName,
                  sourceUrl: up.sourceUrl,
                  cloudinaryUrl: up.cloudinaryUrl,
                  cloudinaryPublicId: up.cloudinaryPublicId,
                  width: up.width,
                  height: up.height,
                });
              } else {
                rec.failedUploads.push({
                  slot: repair.slot,
                  url: up.cloudinaryUrl,
                  error: verify.error || "Post-upload verification failed",
                });
                rec.verifiedUrlsOk = false;
                rec.leftBlankSlots.push(repair.slot);
                if (repair.reason !== "missing") {
                  patch[repair.slot] = null;
                  const pidCol =
                    repair.slot === "photo_url"
                      ? "photo_public_id"
                      : repair.slot === "banner_url"
                        ? "banner_public_id"
                        : "cover_image_public_id";
                  patch[pidCol] = null;
                  rec.clearedSlots.push({ slot: repair.slot, reason: repair.reason });
                }
              }
            } else {
              rec.leftBlankSlots.push(repair.slot);
              if (repair.reason !== "missing") {
                patch[repair.slot] = null;
                const pidCol =
                  repair.slot === "photo_url"
                    ? "photo_public_id"
                    : repair.slot === "banner_url"
                      ? "banner_public_id"
                      : "cover_image_public_id";
                patch[pidCol] = null;
                rec.clearedSlots.push({ slot: repair.slot, reason: repair.reason });
              }
            }
          }

          if (Object.keys(patch).length > 0) {
            patch.updated_at = new Date().toISOString();
            const { error: updateErr } = await supabase
              .from("artists")
              .update(patch)
              .eq("id", artist.id)
              .is("deleted_at", null);
            if (updateErr) {
              rec.error = updateErr.message;
              rec.verifiedUrlsOk = false;
            } else {
              rec.supabaseUpdated = true;
            }
          }
        } catch (err) {
          rec.error = err instanceof Error ? err.message : "Unexpected error";
          rec.verifiedUrlsOk = false;
        }

        return rec;
      }),
    );

    for (const r of batchResults) {
      processedSet.add(r.artistId);
      checkpoint.processedIds.push(r.artistId);
      checkpoint.records.push(r);
    }
    checkpoint.updatedAt = new Date().toISOString();
    fs.writeFileSync(CHECKPOINT_PATH, JSON.stringify(checkpoint, null, 2));

    const doneCount = Math.min(i + batch.length, toProcess.length);
    const totalAdded = checkpoint.records.reduce((s, x) => s + x.addedSlots.length, 0);
    const totalCleared = checkpoint.records.reduce((s, x) => s + x.clearedSlots.length, 0);
    console.log(
      `[Progress ${doneCount}/${toProcess.length}] Total checkpointed: ${checkpoint.records.length} | Added: ${totalAdded} | Cleared reused/broken: ${totalCleared}`,
    );
  }

  console.log("\n=== BATCH EXECUTION COMPLETE ===");
  console.log(`Processed artists total: ${checkpoint.records.length}`);
  console.log(
    `Added images: ${checkpoint.records.reduce((s, x) => s + x.addedSlots.length, 0)}`,
  );
  console.log(
    `Cleared reused/broken slots left null: ${checkpoint.records.reduce((s, x) => s + x.clearedSlots.length, 0)}`,
  );
  console.log(
    `Left blank (unverified): ${checkpoint.records.reduce((s, x) => s + x.leftBlankSlots.length, 0)}`,
  );
  console.log(
    `Duplicate images prevented: ${checkpoint.records.reduce((s, x) => s + x.duplicatePreventedCount, 0)}`,
  );
  console.log(
    `Failed uploads: ${checkpoint.records.reduce((s, x) => s + x.failedUploads.length, 0)}`,
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
