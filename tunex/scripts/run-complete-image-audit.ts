import "./load-env";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  getCanonicalImageAssetKey,
  hasSameUnderlyingImageAsset,
  isValidImageCandidateUrl,
} from "../src/lib/artists/enrichment-validators";
import { isBlockedImageSourceUrl } from "../src/lib/artists/image-audit";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

interface ArtistRow {
  id: string;
  name: string;
  slug: string | null;
  country: string | null;
  genres: string[] | null;
  is_active: boolean;
  photo_url: string | null;
  banner_url: string | null;
  cover_image_url: string | null;
  photo_public_id: string | null;
  banner_public_id: string | null;
  cover_image_public_id: string | null;
  youtube_url: string | null;
  website_url: string | null;
  instagram_url: string | null;
  external_ids: Record<string, unknown> | null;
}

type FieldStatus =
  | "valid"
  | "missing"
  | "invalid_url"
  | "broken_http"
  | "reused_self"
  | "duplicate_cross_artist";

async function checkUrlAvailability(url: string): Promise<{
  ok: boolean;
  status: number | null;
  contentType: string | null;
  error?: string;
}> {
  if (isBlockedImageSourceUrl(url) || !isValidImageCandidateUrl(url)) {
    return { ok: false, status: null, contentType: null, error: "Blocked or invalid URL format" };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      headers: { "User-Agent": "TuneXMusicPlatform/2.0 (https://tunex.app)" },
      signal: controller.signal,
    });
    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: {
          "User-Agent": "TuneXMusicPlatform/2.0 (https://tunex.app)",
          Range: "bytes=0-2048",
        },
        signal: controller.signal,
      });
    }
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    const isImg = !ct || ct.startsWith("image/") || ct.includes("octet-stream");
    return {
      ok: res.ok && isImg && !ct.includes("svg"),
      status: res.status,
      contentType: ct,
      error: !res.ok ? `HTTP ${res.status}` : !isImg ? `Bad MIME ${ct}` : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      status: null,
      contentType: null,
      error: err instanceof Error ? err.message : "Network error",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  console.log("Fetching all active artists from Supabase...");
  const artists: ArtistRow[] = [];
  const pageSize = 1000;
  for (let p = 0; ; p++) {
    const { data, error } = await supabase
      .from("artists")
      .select(
        "id, name, slug, country, genres, is_active, photo_url, banner_url, cover_image_url, photo_public_id, banner_public_id, cover_image_public_id, youtube_url, website_url, instagram_url, external_ids",
      )
      .is("deleted_at", null)
      .eq("is_active", true)
      .order("name", { ascending: true })
      .range(p * pageSize, (p + 1) * pageSize - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    artists.push(...(data as ArtistRow[]));
    if (data.length < pageSize) break;
  }

  console.log(`Active artists loaded: ${artists.length}`);

  // Collect unique URLs to probe once
  const uniqueUrls = new Set<string>();
  const canonicalOwners = new Map<string, Array<{ artistId: string; artistName: string; slot: string }>>();

  for (const a of artists) {
    for (const [slot, val] of [
      ["photo_url", a.photo_url],
      ["banner_url", a.banner_url],
      ["cover_image_url", a.cover_image_url],
    ] as const) {
      const clean = (val || "").trim();
      if (!clean) continue;
      uniqueUrls.add(clean);
      const key = getCanonicalImageAssetKey(clean) || clean.toLowerCase();
      const arr = canonicalOwners.get(key) || [];
      arr.push({ artistId: a.id, artistName: a.name, slot });
      canonicalOwners.set(key, arr);
    }
  }

  console.log(`Probing ${uniqueUrls.size} unique image URLs for HTTP availability...`);
  const probeResults = new Map<string, Awaited<ReturnType<typeof checkUrlAvailability>>>();
  const urlList = Array.from(uniqueUrls);
  const CONCURRENCY = 24;
  let completed = 0;

  for (let i = 0; i < urlList.length; i += CONCURRENCY) {
    const batch = urlList.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (u) => {
        const res = await checkUrlAvailability(u);
        probeResults.set(u, res);
      }),
    );
    completed += batch.length;
    if (completed % 300 === 0 || completed === urlList.length) {
      console.log(`  Probed ${completed}/${urlList.length} URLs`);
    }
  }

  const summary = {
    totalActiveArtists: artists.length,
    completeValidDistinctArtists: 0,
    artistsNeedingWork: 0,
    missingPhoto: 0,
    missingBanner: 0,
    missingCover: 0,
    brokenPhoto: 0,
    brokenBanner: 0,
    brokenCover: 0,
    invalidPhoto: 0,
    invalidBanner: 0,
    invalidCover: 0,
    reusedBannerFromPhoto: 0,
    reusedCoverFromPhotoOrBanner: 0,
    crossArtistDuplicateArtists: 0,
    externalNonCloudinaryUrls: 0,
  };

  const artistReports: Array<{
    id: string;
    name: string;
    slug: string | null;
    country: string | null;
    photoStatus: FieldStatus;
    bannerStatus: FieldStatus;
    coverStatus: FieldStatus;
    needsFields: Array<"photo_url" | "banner_url" | "cover_image_url">;
    issues: string[];
  }> = [];

  for (const a of artists) {
    const issues: string[] = [];
    const needsFields: Array<"photo_url" | "banner_url" | "cover_image_url"> = [];

    const evalSlot = (
      slot: "photo_url" | "banner_url" | "cover_image_url",
      val: string | null,
    ): FieldStatus => {
      const clean = (val || "").trim();
      if (!clean || ["null", "undefined", "none", "n/a"].includes(clean.toLowerCase())) {
        return "missing";
      }
      if (isBlockedImageSourceUrl(clean) || !isValidImageCandidateUrl(clean)) {
        return "invalid_url";
      }
      if (!clean.startsWith("https://res.cloudinary.com/")) {
        summary.externalNonCloudinaryUrls += 1;
      }
      const probe = probeResults.get(clean);
      if (probe && !probe.ok) {
        issues.push(`${slot} broken (${probe.error || probe.status})`);
        return "broken_http";
      }
      const key = getCanonicalImageAssetKey(clean) || clean.toLowerCase();
      const cross = (canonicalOwners.get(key) || []).filter((o) => o.artistId !== a.id);
      if (cross.length > 0) {
        issues.push(`${slot} duplicated with ${cross.map((c) => c.artistName).join(", ")}`);
        return "duplicate_cross_artist";
      }
      return "valid";
    };

    const photoStatus = evalSlot("photo_url", a.photo_url);
    let bannerStatus = evalSlot("banner_url", a.banner_url);
    let coverStatus = evalSlot("cover_image_url", a.cover_image_url);

    // Check self-reuse: banner reusing photo, cover reusing photo or banner
    if (bannerStatus === "valid" && hasSameUnderlyingImageAsset(a.photo_url, a.banner_url)) {
      bannerStatus = "reused_self";
      issues.push("banner_url reuses same image as photo_url");
    }
    if (
      coverStatus === "valid" &&
      (hasSameUnderlyingImageAsset(a.photo_url, a.cover_image_url) ||
        hasSameUnderlyingImageAsset(a.banner_url, a.cover_image_url))
    ) {
      coverStatus = "reused_self";
      issues.push("cover_image_url reuses same image as photo_url or banner_url");
    }

    if (photoStatus === "missing") summary.missingPhoto += 1;
    if (photoStatus === "broken_http") summary.brokenPhoto += 1;
    if (photoStatus === "invalid_url") summary.invalidPhoto += 1;

    if (bannerStatus === "missing") summary.missingBanner += 1;
    if (bannerStatus === "broken_http") summary.brokenBanner += 1;
    if (bannerStatus === "invalid_url") summary.invalidBanner += 1;
    if (bannerStatus === "reused_self") summary.reusedBannerFromPhoto += 1;

    if (coverStatus === "missing") summary.missingCover += 1;
    if (coverStatus === "broken_http") summary.brokenCover += 1;
    if (coverStatus === "invalid_url") summary.invalidCover += 1;
    if (coverStatus === "reused_self") summary.reusedCoverFromPhotoOrBanner += 1;

    if (
      photoStatus === "duplicate_cross_artist" ||
      bannerStatus === "duplicate_cross_artist" ||
      coverStatus === "duplicate_cross_artist"
    ) {
      summary.crossArtistDuplicateArtists += 1;
    }

    if (photoStatus !== "valid") needsFields.push("photo_url");
    if (bannerStatus !== "valid") needsFields.push("banner_url");
    if (coverStatus !== "valid") needsFields.push("cover_image_url");

    if (needsFields.length === 0) {
      summary.completeValidDistinctArtists += 1;
    } else {
      summary.artistsNeedingWork += 1;
    }

    artistReports.push({
      id: a.id,
      name: a.name,
      slug: a.slug,
      country: a.country,
      photoStatus,
      bannerStatus,
      coverStatus,
      needsFields,
      issues,
    });
  }

  console.log("\n=== COMPLETE IMAGE AUDIT SUMMARY ===");
  console.log(JSON.stringify(summary, null, 2));

  const outArg = process.argv.find((a) => a.startsWith("--out="));
  const outPath = path.resolve(
    process.cwd(),
    outArg ? outArg.split("=")[1] : "scripts/artist_image_audit_report.json",
  );
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        auditedAt: new Date().toISOString(),
        summary,
        brokenUrls: Array.from(probeResults.entries())
          .filter(([, r]) => !r.ok)
          .map(([url, r]) => ({ url, ...r })),
        artists: artistReports,
      },
      null,
      2,
    ),
  );
  console.log(`Saved full report to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
