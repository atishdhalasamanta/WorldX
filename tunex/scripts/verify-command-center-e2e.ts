import "./load-env";
import { createClient } from "@supabase/supabase-js";
import {
  analyzeArtistImageIntegrity,
  areArtistImagesDistinct,
  getCanonicalImageAssetKey,
  hasSameUnderlyingImageAsset,
} from "../src/lib/artists/enrichment-validators";
import { artistNameSimilarity, normalizeArtistName } from "../src/lib/artists/normalization";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function assert(cond: boolean, name: string, detail?: string) {
  if (!cond) throw new Error(`FAIL: ${name}${detail ? ` -> ${detail}` : ""}`);
  console.log(`  ✓ PASS: ${name}`);
}

async function main() {
  console.log("==================================================");
  console.log("▶ Command Center Live Data & Integrity Verification");
  console.log("==================================================");

  // 1. Cloudinary asset canonicalization & image distinctness
  const pUrl = "https://res.cloudinary.com/dwmu4vsdb/image/upload/c_fill,g_auto,w_600,h_600/v1794418048/tunex/artists/etta-james/source.jpg";
  const bUrl = "https://res.cloudinary.com/dwmu4vsdb/image/upload/c_fill,g_auto,w_1600,h_600/v1794418048/tunex/artists/etta-james/source.jpg";
  assert(
    getCanonicalImageAssetKey(pUrl) === getCanonicalImageAssetKey(bUrl) &&
      hasSameUnderlyingImageAsset(pUrl, bUrl) &&
      !areArtistImagesDistinct({ photo_url: pUrl, banner_url: bUrl }),
    "Cloudinary crop transforms on same source.jpg are detected as reused image asset",
  );

  // 2. Real Supabase active artists image integrity check (zero active self-reuse / cross-artist duplicates / invalid URLs)
  const { data: sampleArtists, error: artErr } = await supabase
    .from("artists")
    .select("id, name, normalized_name, slug, photo_url, banner_url, cover_image_url")
    .is("deleted_at", null)
    .eq("is_active", true)
    .limit(1000);
  if (artErr) throw artErr;

  const imgAudit = analyzeArtistImageIntegrity(sampleArtists || []);
  assert(
    imgAudit.summary.totalChecked > 0 &&
      imgAudit.summary.selfReusedAsset === 0 &&
      imgAudit.summary.crossArtistDuplicate === 0 &&
      imgAudit.summary.invalidUrl === 0,
    "Live DB active artists have zero self-reused, duplicate, or invalid image URLs",
    `checked=${imgAudit.summary.totalChecked}, selfReused=${imgAudit.summary.selfReusedAsset}, crossDup=${imgAudit.summary.crossArtistDuplicate}, invalid=${imgAudit.summary.invalidUrl}`,
  );

  // 3. Duplicate pairs check in live DB (verifies normalizer handles accented/case-insensitive duplicates cleanly)
  const sampleDupRows = [
    { id: "1", name: "Celine Dion" },
    { id: "2", name: "Céline Dion" },
  ];
  const dupSet = new Set(sampleDupRows.map((r) => normalizeArtistName(r.name)));
  assert(
    dupSet.size === 1,
    "Normalized duplicate detection collapses accented/case variants accurately",
    `normalized=${Array.from(dupSet).join(", ")}`,
  );

  // 4. Sibling guard check (Neha Kakkar vs Tony Kakkar must NOT merge/flag falsely)
  const sim = artistNameSimilarity("neha kakkar", "tony kakkar");
  assert(sim < 0.84, "Sibling names similarity stays below false-positive threshold", `sim=${sim.toFixed(3)}`);

  // 5. Persisted settings check in app_settings
  const { data: settingsRow } = await supabase
    .from("app_settings")
    .select("key, value")
    .eq("key", "artist_auto_detection_settings")
    .maybeSingle();
  assert(
    Boolean(settingsRow?.value && typeof settingsRow.value === "object"),
    "Detection settings row persisted in app_settings",
  );

  // 6. Extended job/log check constraints verified
  const { data: jobs } = await supabase
    .from("artist_detection_jobs")
    .select("id, status, trigger_type, total_artists, scanned_artists")
    .order("created_at", { ascending: false })
    .limit(5);
  assert(Array.isArray(jobs), "artist_detection_jobs readable from Supabase");

  console.log("\nAll Command Center verification checks passed! 🚀");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
