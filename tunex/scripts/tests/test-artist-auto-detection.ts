import {
  artistNameSimilarity,
  compactArtistKey,
  extractSongArtistCredits,
  generateArtistSlug,
  normalizeArtistName,
  parseMainArtistCreditString,
} from "../../src/lib/artists/normalization";
import {
  areArtistImagesDistinct,
  evaluateArtistSocialVerification,
  isLikelyFanOrUnofficialUrl,
  isVerifiedMusicWikipediaExtract,
  normalizeAndValidatePlatformUrl,
} from "../../src/lib/artists/enrichment-validators";

export async function runArtistAutoDetectionTests(): Promise<{
  passed: number;
  failed: number;
  errors: string[];
}> {
  console.log("\n==================================================");
  console.log("▶ Running Artist Auto-Detection & Enrichment Tests");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;
  const errors: string[] = [];

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✓ [PASS] ${testName}`);
      passed++;
    } else {
      const msg = `  ✗ [FAIL] ${testName}${detail ? ` - ${detail}` : ""}`;
      console.error(msg);
      errors.push(msg);
      failed++;
    }
  }

  // 1. Normalization & diacritic handling
  assert(
    normalizeArtistName("  Beyoncé  ") === "beyonce",
    "Normalization: strips diacritics and trims whitespace",
  );
  assert(
    compactArtistKey("A.R. Rahman") === compactArtistKey("A R Rahman"),
    "Compact Key: matches initials punctuation variants",
  );
  assert(
    generateArtistSlug("Tiësto & Sevenn!") === "tiesto-and-sevenn",
    "Slug Generation: produces clean SEO-friendly slug",
  );

  // 2. Protected composite names vs collaboration splitting
  const knownDbSet = new Set<string>(["above & beyond", "simon & garfunkel"]);
  const protectedParsed = parseMainArtistCreditString("Above & Beyond", knownDbSet);
  assert(
    protectedParsed.length === 1 && protectedParsed[0].name === "Above & Beyond",
    "Composite Protection: preserves known band name containing '&'",
  );

  const collabParsed = parseMainArtistCreditString(
    "Arijit Singh, Pritam feat. Badshah & Jonita Gandhi",
    knownDbSet,
  );
  assert(
    collabParsed.length === 4 &&
      collabParsed[0].role === "primary" &&
      collabParsed[1].role === "collaborator" &&
      collabParsed[2].role === "featured" &&
      collabParsed[3].role === "featured",
    "Collaboration Extraction: separates primary, collaborator, and featured roles",
    JSON.stringify(collabParsed),
  );

  // 3. Multi-role merging (same artist as primary + composer + producer)
  const credits = extractSongArtistCredits(
    {
      artist: "A.R. Rahman feat. Shreya Ghoshal",
      composer: "AR Rahman",
      producer: "A.R. Rahman",
    },
    knownDbSet,
  );
  const rahmanCredit = credits.find((c) => c.compactKey === "arrahman");
  assert(
    Boolean(rahmanCredit) &&
      rahmanCredit!.role === "primary" &&
      rahmanCredit!.roles.includes("primary") &&
      rahmanCredit!.roles.includes("composer") &&
      rahmanCredit!.roles.includes("producer"),
    "Role Deduplication: merges primary, composer, and producer into one artist entry",
    JSON.stringify(rahmanCredit),
  );

  // 4. Fan-page rejection & social validation
  assert(
    isLikelyFanOrUnofficialUrl("https://instagram.com/arijitsingh_fanpage") === true,
    "Fan Page Filter: rejects Instagram fanpage URLs",
  );
  assert(
    isLikelyFanOrUnofficialUrl("https://instagram.com/arijitsingh") === false,
    "Fan Page Filter: allows clean official Instagram profile",
  );
  assert(
    normalizeAndValidatePlatformUrl("twitter_url", "https://twitter.com/arrahman") ===
      "https://x.com/arrahman",
    "Social Normalization: normalizes twitter.com to https://x.com",
  );
  assert(
    normalizeAndValidatePlatformUrl("website_url", "https://en.wikipedia.org/wiki/A._R._Rahman") ===
      null,
    "Website Filter: rejects encyclopedia URLs as official artist website",
  );
  assert(
    normalizeAndValidatePlatformUrl("threads_url", "https://www.threads.net/arrahman") ===
      "https://www.threads.com/@arrahman",
    "Social Normalization: normalizes threads.net handle to https://www.threads.com/@handle",
  );

  // 4b. Truthful social verification evaluator (URL alone must not count as verified)
  const urlOnlyEval = evaluateArtistSocialVerification({
    instagram_url: "https://www.instagram.com/arrahman/",
    metadata: null,
  });
  assert(
    urlOnlyEval.hasAnySocialUrl === true &&
      urlOnlyEval.hasUnverifiedSocials === true &&
      urlOnlyEval.verifiedPlatforms.length === 0 &&
      urlOnlyEval.unverifiedPlatforms.includes("instagram"),
    "Social Verification Guard: URL alone without provenance stays unverified",
  );

  const verifiedSocialEval = evaluateArtistSocialVerification({
    instagram_url: "https://www.instagram.com/arrahman/",
    metadata: {
      social_verification: {
        instagram: {
          url: "https://www.instagram.com/arrahman",
          status: "verified",
          source: "official_website",
          checked_at: "2026-12-07T00:00:00Z",
        },
      },
    },
  });
  assert(
    verifiedSocialEval.hasUnverifiedSocials === false &&
      verifiedSocialEval.verifiedPlatforms.includes("instagram"),
    "Social Verification Guard: accepts URL backed by matching verified provenance",
  );

  // 5. Image distinctness & Wikipedia entity guard
  assert(
    areArtistImagesDistinct({
      photo_url: "https://img.example.com/a.jpg",
      banner_url: "https://img.example.com/a.jpg",
      cover_image_url: null,
    }) === false,
    "Image Distinctness: rejects reusing photo_url as banner_url",
  );
  assert(
    areArtistImagesDistinct({
      photo_url: "https://img.example.com/profile.jpg",
      banner_url: "https://img.example.com/banner.jpg",
      cover_image_url: "https://img.example.com/cover.jpg",
    }) === true,
    "Image Distinctness: accepts distinct profile, banner, and cover images",
  );
  assert(
    isVerifiedMusicWikipediaExtract(
      "Ritviz",
      "Ritviz",
      "Ritviz Srivastava is an Indian singer, songwriter and electronic music producer.",
    ) === true,
    "Wikipedia Guard: accepts confirmed musician bio",
  );
  assert(
    isVerifiedMusicWikipediaExtract(
      "Mercury",
      "Mercury (planet)",
      "Mercury is the first planet from the Sun and the smallest in the Solar System.",
    ) === false,
    "Wikipedia Guard: rejects non-music disambiguation page",
  );

  // 6. Similarity check for duplicate warning without false merging
  const simSame = artistNameSimilarity("Arijit Singh", "Arjit Singh");
  const simDifferent = artistNameSimilarity("Neha Kakkar", "Tony Kakkar");
  assert(
    simSame > 0.85 && simDifferent < 0.75,
    "Similarity Guard: flags close typo while separating distinct siblings",
    `simSame=${simSame.toFixed(2)}, simDifferent=${simDifferent.toFixed(2)}`,
  );

  return { passed, failed, errors };
}
