import "./load-env";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  getCanonicalImageAssetKey,
  isFieldValueMissing,
  isValidImageCandidateUrl,
} from "../src/lib/artists/enrichment-validators";
import {
  type ImageSlot,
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

interface ActiveArtistRow extends ArtistForImageDiscovery {
  is_active: boolean | null;
  deleted_at: string | null;
  photo_public_id: string | null;
  banner_public_id: string | null;
  cover_image_public_id: string | null;
}

interface EnrichmentLogEntry {
  artistId: string;
  artistName: string;
  artistSlug: string | null;
  missingSlotsAtStart: Array<"banner_url" | "cover_image_url">;
  results: Array<{
    imageType: "banner_url" | "cover_image_url";
    status: "added" | "left_blank" | "failed_verification";
    sourceName?: string;
    sourceUrl?: string;
    provenanceUrl?: string;
    license?: string;
    licenseUrl?: string;
    author?: string;
    cloudinaryUrl?: string;
    cloudinaryPublicId?: string;
    width?: number;
    height?: number;
    reason?: string;
  }>;
  failedAttempts: Array<{ slot: ImageSlot; url: string; error: string }>;
  duplicatePreventedCount: number;
  supabaseUpdated: boolean;
  error?: string;
}

const DHASH_CACHE_PATH = path.resolve(process.cwd(), "scripts/cloudinary_dhash_cache.json");
const LOG_PATH = path.resolve(process.cwd(), "scripts/banner_cover_enrichment_log.json");

async function fetchAllActiveArtists(): Promise<ActiveArtistRow[]> {
  const all: ActiveArtistRow[] = [];
  const pageSize = 1000;
  for (let p = 0; ; p++) {
    const { data, error } = await supabase
      .from("artists")
      .select(
        "id, name, slug, country, genres, aliases, is_active, deleted_at, photo_url, banner_url, cover_image_url, photo_public_id, banner_public_id, cover_image_public_id, youtube_url, website_url, instagram_url, external_ids",
      )
      .is("deleted_at", null)
      .or("is_active.is.null,is_active.eq.true")
      .order("name", { ascending: true })
      .range(p * pageSize, (p + 1) * pageSize - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...(data as ActiveArtistRow[]));
    if (data.length < pageSize) break;
  }
  return all;
}

async function buildUniquenessIndex(artists: ActiveArtistRow[]): Promise<{
  uniqueness: GlobalImageUniquenessIndex;
  dhashCache: Record<string, string>;
}> {
  const uniqueness: GlobalImageUniquenessIndex = {
    usedUrls: new Set<string>(),
    usedSha256: new Set<string>(),
    usedDHashes: [],
  };

  const dhashCache: Record<string, string> = fs.existsSync(DHASH_CACHE_PATH)
    ? (JSON.parse(fs.readFileSync(DHASH_CACHE_PATH, "utf8")) as Record<string, string>)
    : {};

  const dhashSet = new Set<string>();
  const pendingCloudinary: Array<{ url: string; canon: string }> = [];
  const seenCanon = new Set<string>();

  for (const a of artists) {
    for (const u of [a.photo_url, a.banner_url, a.cover_image_url]) {
      const clean = (u || "").trim();
      if (!clean || isBlockedImageSourceUrl(clean) || !isValidImageCandidateUrl(clean)) continue;
      uniqueness.usedUrls.add(clean.toLowerCase());
      const canon = getCanonicalImageAssetKey(clean) || clean.toLowerCase();
      uniqueness.usedUrls.add(canon);

      if (clean.startsWith("https://res.cloudinary.com/") && !seenCanon.has(canon)) {
        seenCanon.add(canon);
        const cached = dhashCache[canon];
        if (cached) {
          if (!dhashSet.has(cached)) {
            dhashSet.add(cached);
            uniqueness.usedDHashes.push(cached);
          }
        } else {
          pendingCloudinary.push({ url: clean, canon });
        }
      }
    }
  }

  console.log(
    `Uniqueness index: ${uniqueness.usedUrls.size} URL keys, ${dhashSet.size} cached dHashes, ${pendingCloudinary.length} new Cloudinary assets to hash...`,
  );

  const BATCH = 30;
  for (let i = 0; i < pendingCloudinary.length; i += BATCH) {
    const slice = pendingCloudinary.slice(i, i + BATCH);
    await Promise.all(
      slice.map(async ({ url, canon }) => {
        const dh = await fetchCloudinaryDHash(url);
        if (dh) {
          dhashCache[canon] = dh;
          if (!dhashSet.has(dh)) {
            dhashSet.add(dh);
            uniqueness.usedDHashes.push(dh);
          }
        }
      }),
    );
  }
  if (pendingCloudinary.length > 0) {
    fs.writeFileSync(DHASH_CACHE_PATH, JSON.stringify(dhashCache));
  }

  return { uniqueness, dhashCache };
}

async function getArtistExistingFingerprints(
  artist: ActiveArtistRow,
  dhashCache: Record<string, string>,
): Promise<{ dhashes: string[]; sha256s: string[] }> {
  const dhashes: string[] = [];
  const sha256s: string[] = [];

  for (const raw of [artist.photo_url, artist.banner_url, artist.cover_image_url]) {
    const clean = (raw || "").trim();
    if (!clean) continue;
    const canon = getCanonicalImageAssetKey(clean) || clean.toLowerCase();
    if (dhashCache[canon]) {
      dhashes.push(dhashCache[canon]);
      continue;
    }
    const probe = await fetchAndProbeImage(clean, { timeoutMs: 7000, includeDHash: true });
    if (probe.ok) {
      if (probe.dhash) dhashes.push(probe.dhash);
      if (probe.sha256) sha256s.push(probe.sha256);
    }
  }

  return { dhashes, sha256s };
}

async function main() {
  const limitArg = process.argv.find((a) => a.startsWith("--limit="));
  const limit = limitArg ? Number(limitArg.split("=")[1]) : Infinity;
  const dryRun = process.argv.includes("--dry-run");
  const namesArg = process.argv.find((a) => a.startsWith("--names="));
  const filterNames = namesArg
    ? new Set(namesArg.slice("--names=".length).split("|").map((s) => s.trim().toLowerCase()))
    : null;

  console.log("=== Step 1: Live Database Audit ===");
  const artists = await fetchAllActiveArtists();
  const missingBannerArtists = artists.filter((a) => isFieldValueMissing("banner_url", a.banner_url));
  const missingCoverArtists = artists.filter((a) =>
    isFieldValueMissing("cover_image_url", a.cover_image_url),
  );
  const missingPhotoArtists = artists.filter((a) => isFieldValueMissing("photo_url", a.photo_url));

  console.log(`Active artists: ${artists.length}`);
  console.log(`Missing profile photos: ${missingPhotoArtists.length}`);
  console.log(`Missing banners: ${missingBannerArtists.length}`);
  console.log(`Missing covers: ${missingCoverArtists.length}`);

  const { uniqueness, dhashCache } = await buildUniquenessIndex(artists);

  const targets = artists.filter((a) => {
    const missB = isFieldValueMissing("banner_url", a.banner_url);
    const missC = isFieldValueMissing("cover_image_url", a.cover_image_url);
    if (!missB && !missC) return false;
    if (filterNames && !filterNames.has(a.name.toLowerCase())) return false;
    return true;
  });

  const queue = Number.isFinite(limit) ? targets.slice(0, limit) : targets;
  console.log(`\nArtists queued for banner/cover enrichment: ${queue.length}${dryRun ? " (DRY RUN)" : ""}`);

  const existingEntriesById = new Map<string, EnrichmentLogEntry>();
  if (fs.existsSync(LOG_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(LOG_PATH, "utf8")) as {
        entries?: EnrichmentLogEntry[];
      };
      for (const e of prev.entries || []) {
        existingEntriesById.set(e.artistId, e);
      }
    } catch {
      // ignore invalid previous log
    }
  }
  const logEntries: EnrichmentLogEntry[] = [];
  const CONCURRENCY = 3;

  for (let i = 0; i < queue.length; i += CONCURRENCY) {
    const batch = queue.slice(i, i + CONCURRENCY);
    const batchOut = await Promise.all(
      batch.map(async (artist): Promise<EnrichmentLogEntry> => {
        const missingSlots: Array<"banner_url" | "cover_image_url"> = [];
        if (isFieldValueMissing("banner_url", artist.banner_url)) missingSlots.push("banner_url");
        if (isFieldValueMissing("cover_image_url", artist.cover_image_url)) {
          missingSlots.push("cover_image_url");
        }

        const entry: EnrichmentLogEntry = {
          artistId: artist.id,
          artistName: artist.name,
          artistSlug: artist.slug,
          missingSlotsAtStart: missingSlots,
          results: [],
          failedAttempts: [],
          duplicatePreventedCount: 0,
          supabaseUpdated: false,
        };

        try {
          const { dhashes, sha256s } = await getArtistExistingFingerprints(artist, dhashCache);
          const discovery = await discoverAndUploadMissingImagesForArtist(
            artist,
            missingSlots,
            uniqueness,
            {
              localExistingDHashes: dhashes,
              localExistingSha256: sha256s,
            },
          );

          entry.failedAttempts = discovery.failedUploads;
          entry.duplicatePreventedCount = discovery.duplicatePreventedCount;

          const patch: Record<string, string> = {};

          for (const slot of missingSlots) {
            const up = discovery.uploaded[slot];
            if (!up) {
              entry.results.push({
                imageType: slot,
                status: "left_blank",
                reason: "No verified unique >=1150x600 landscape image found",
              });
              continue;
            }

            // Verify Cloudinary delivery URL loads cleanly and has expected dimensions
            const verify = await fetchAndProbeImage(up.cloudinaryUrl, { timeoutMs: 12000 });
            if (!verify.ok || (verify.width && verify.width < 1280) || (verify.height && verify.height < 720)) {
              entry.results.push({
                imageType: slot,
                status: "failed_verification",
                sourceName: up.sourceName,
                sourceUrl: up.sourceUrl,
                provenanceUrl: up.provenanceUrl,
                license: up.license,
                licenseUrl: up.licenseUrl,
                author: up.author,
                cloudinaryUrl: up.cloudinaryUrl,
                cloudinaryPublicId: up.cloudinaryPublicId,
                width: verify.width ?? undefined,
                height: verify.height ?? undefined,
                reason: verify.error || `Unexpected dimensions ${verify.width}x${verify.height}`,
              });
              continue;
            }

            patch[slot] = up.cloudinaryUrl;
            patch[slot === "banner_url" ? "banner_public_id" : "cover_image_public_id"] =
              up.cloudinaryPublicId;

            if (up.dhash) {
              const canon = getCanonicalImageAssetKey(up.cloudinaryUrl);
              if (canon) dhashCache[canon] = up.dhash;
            }

            entry.results.push({
              imageType: slot,
              status: "added",
              sourceName: up.sourceName,
              sourceUrl: up.sourceUrl,
              provenanceUrl: up.provenanceUrl,
              license: up.license,
              licenseUrl: up.licenseUrl,
              author: up.author,
              cloudinaryUrl: up.cloudinaryUrl,
              cloudinaryPublicId: up.cloudinaryPublicId,
              width: verify.width ?? up.width,
              height: verify.height ?? up.height,
            });
          }

          if (Object.keys(patch).length > 0 && !dryRun) {
            // Re-read current row to ensure we NEVER overwrite an already-populated field
            const { data: fresh, error: readErr } = await supabase
              .from("artists")
              .select("id, banner_url, cover_image_url")
              .eq("id", artist.id)
              .is("deleted_at", null)
              .single();

            if (readErr || !fresh) {
              entry.error = readErr?.message || "Failed to verify fresh artist row before update";
              return entry;
            }

            const safePatch: Record<string, string> = {};
            if (patch.banner_url && isFieldValueMissing("banner_url", fresh.banner_url)) {
              safePatch.banner_url = patch.banner_url;
              safePatch.banner_public_id = patch.banner_public_id;
            }
            if (patch.cover_image_url && isFieldValueMissing("cover_image_url", fresh.cover_image_url)) {
              safePatch.cover_image_url = patch.cover_image_url;
              safePatch.cover_image_public_id = patch.cover_image_public_id;
            }

            if (Object.keys(safePatch).length > 0) {
              safePatch.updated_at = new Date().toISOString();
              const { error: upErr } = await supabase
                .from("artists")
                .update(safePatch)
                .eq("id", artist.id)
                .is("deleted_at", null);

              if (upErr) {
                entry.error = upErr.message;
              } else {
                entry.supabaseUpdated = true;
              }
            }
          }
        } catch (err) {
          entry.error = err instanceof Error ? err.message : "Unexpected error";
        }

        return entry;
      }),
    );

    for (const r of batchOut) {
      const prev = existingEntriesById.get(r.artistId);
      if (prev) {
        const mergedResults = [...prev.results.filter((x) => x.status === "added"), ...r.results];
        existingEntriesById.set(r.artistId, {
          ...r,
          results: mergedResults,
          supabaseUpdated: prev.supabaseUpdated || r.supabaseUpdated,
        });
      } else {
        existingEntriesById.set(r.artistId, r);
      }
      logEntries.push(r);
      for (const item of r.results) {
        if (item.status === "added") {
          console.log(
            `  [ADDED] ${r.artistName} (${r.artistId}) | ${item.imageType} | ${item.sourceName} | ${item.sourceUrl} -> ${item.cloudinaryUrl} (${item.width}x${item.height})`,
          );
        } else {
          console.log(
            `  [${item.status.toUpperCase()}] ${r.artistName} (${r.artistId}) | ${item.imageType} | ${item.reason || ""}`,
          );
        }
      }
    }

    const allMergedEntries = Array.from(existingEntriesById.values());
    fs.writeFileSync(
      LOG_PATH,
      JSON.stringify(
        {
          updatedAt: new Date().toISOString(),
          dryRun,
          processedCount: allMergedEntries.length,
          entries: allMergedEntries,
        },
        null,
        2,
      ),
    );
    fs.writeFileSync(DHASH_CACHE_PATH, JSON.stringify(dhashCache));

    const addedB = logEntries.reduce(
      (s, e) => s + e.results.filter((x) => x.imageType === "banner_url" && x.status === "added").length,
      0,
    );
    const addedC = logEntries.reduce(
      (s, e) =>
        s + e.results.filter((x) => x.imageType === "cover_image_url" && x.status === "added").length,
      0,
    );
    console.log(
      `[Batch ${Math.min(i + batch.length, queue.length)}/${queue.length}] Added banners: ${addedB} | Added covers: ${addedC}`,
    );
  }

  console.log("\n=== ENRICHMENT RUN COMPLETE ===");
  console.log(`Processed: ${logEntries.length}`);
  console.log(
    `Added banners: ${logEntries.reduce((s, e) => s + e.results.filter((x) => x.imageType === "banner_url" && x.status === "added").length, 0)}`,
  );
  console.log(
    `Added covers: ${logEntries.reduce((s, e) => s + e.results.filter((x) => x.imageType === "cover_image_url" && x.status === "added").length, 0)}`,
  );
  console.log(
    `Left blank: ${logEntries.reduce((s, e) => s + e.results.filter((x) => x.status === "left_blank").length, 0)}`,
  );
  console.log(
    `Failed verification: ${logEntries.reduce((s, e) => s + e.results.filter((x) => x.status === "failed_verification").length, 0)}`,
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
