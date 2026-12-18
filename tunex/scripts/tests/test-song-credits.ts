import {
  ALL_CREDIT_ROLES,
  CORE_CREDIT_ROLES,
  findDuplicateCreditConflicts,
  getCreditRoleMeta,
  getCreditSourceLabel,
  normalizeCreditContributorName,
} from "../../src/lib/credits/types";

export async function runSongCreditsTests(): Promise<{
  passed: number;
  failed: number;
  errors: string[];
}> {
  console.log("\n==================================================");
  console.log("▶ Running Song Credits & Contributors System Tests");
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

  // 1. Supports all 8 required credit role categories
  const expectedRoles = [
    "singer",
    "featured_artist",
    "composer",
    "producer",
    "lyricist",
    "songwriter",
    "arranger",
    "remixer",
  ];
  assert(
    expectedRoles.every((r) => ALL_CREDIT_ROLES.includes(r as (typeof ALL_CREDIT_ROLES)[number])) &&
      ALL_CREDIT_ROLES.length === 8,
    "Role Support: includes all 8 required contributor role categories",
    JSON.stringify(ALL_CREDIT_ROLES),
  );

  assert(
    CORE_CREDIT_ROLES.includes("singer") &&
      CORE_CREDIT_ROLES.includes("composer") &&
      CORE_CREDIT_ROLES.includes("producer") &&
      CORE_CREDIT_ROLES.includes("lyricist"),
    "Core Missing Credit Roles: tracks singer, composer, producer, and lyricist",
  );

  // 2. Contributor name normalization (diacritics + dashes + quotes + whitespace)
  assert(
    normalizeCreditContributorName("  Céline   Dion  ") === "celine dion",
    "Normalization: strips diacritics and collapses whitespace",
  );
  assert(
    normalizeCreditContributorName("Sachin–Jigar") === "sachin-jigar",
    "Normalization: normalizes en-dash to hyphen",
  );

  // 3. Duplicate prevention: same artist or normalized name in same role is rejected
  const dupArtistConflicts = findDuplicateCreditConflicts([
    { artist_id: "artist-1", contributor_name: "Shashwat Sachdev", role_category: "producer" },
    { artist_id: "artist-1", contributor_name: "Shashwat Sachdev", role_category: "producer" },
  ]);
  assert(
    dupArtistConflicts.length === 1,
    "Duplicate Guard: detects duplicate linked artist within the same role",
    JSON.stringify(dupArtistConflicts),
  );

  const dupNameConflicts = findDuplicateCreditConflicts([
    { artist_id: null, contributor_name: "Céline Dion", role_category: "singer" },
    { artist_id: null, contributor_name: "Celine Dion", role_category: "singer" },
  ]);
  assert(
    dupNameConflicts.length === 1,
    "Duplicate Guard: detects diacritic-equivalent duplicate contributor within the same role",
    JSON.stringify(dupNameConflicts),
  );

  // 4. Same artist across DIFFERENT roles is explicitly allowed
  const multiRoleConflicts = findDuplicateCreditConflicts([
    { artist_id: "artist-1", contributor_name: "Shashwat Sachdev", role_category: "singer" },
    { artist_id: "artist-1", contributor_name: "Shashwat Sachdev", role_category: "composer" },
    { artist_id: "artist-1", contributor_name: "Shashwat Sachdev", role_category: "producer" },
    { artist_id: "artist-1", contributor_name: "Shashwat Sachdev", role_category: "arranger" },
  ]);
  assert(
    multiRoleConflicts.length === 0,
    "Multi-Role Support: allows same artist to hold distinct roles on a track",
  );

  // 5. Role & source labels resolve cleanly
  assert(
    getCreditRoleMeta("remixer").label === "Remixer" &&
      getCreditSourceLabel("official_label") === "Official Label / Liner Notes",
    "Metadata Labels: formats role and source labels accurately",
  );

  return { passed, failed, errors };
}
