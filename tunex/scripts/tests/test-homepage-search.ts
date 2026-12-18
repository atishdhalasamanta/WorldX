/**
 * Test Suite: Homepage & Search Functionality
 *
 * Covers:
 * - Query sanitization & regex escaping
 * - Empty & whitespace query handling
 * - Single-character short query checks
 * - Search relevance scoring and multi-word token matching
 * - Diagnostics integration on search errors
 */

import {
  sanitizeQuery,
  escapeIlike,
  buildPatterns,
  SCORERS,
  normalizeQuery,
  cleanForCompare,
  emptyResults,
} from "../../src/lib/search/utils";
import { diagnoseSearchError } from "../../src/lib/diagnostics";

export async function runHomepageSearchTests(): Promise<{ passed: number; failed: number; errors: string[] }> {
  console.log("\n==================================================");
  console.log("▶ Running Homepage & Search Tests");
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

  // 1. Sanitization of raw queries
  const dirtyQuery = "Astral\u0000Pulse\u001F 2026" + "a".repeat(150);
  const clean = sanitizeQuery(dirtyQuery);
  assert(
    !clean.includes("\u0000") && !clean.includes("\u001F") && clean.length <= 100 && clean.startsWith("AstralPulse 2026"),
    "Sanitize Query: removes control characters and caps max query length",
    `Got length: ${clean.length}`
  );

  // 2. Empty query handling
  const emptyClean = normalizeQuery("     ");
  assert(emptyClean === "", "Empty Query Normalization: resolves whitespace to empty string");

  const diagEmpty = diagnoseSearchError(new Error("Empty"), "   ");
  assert(
    diagEmpty.code === "SEARCH_QUERY_EMPTY" && diagEmpty.recoverable === true,
    "Search Diagnostics: correctly identifies empty search queries with actionable recovery message"
  );

  // 3. Regex escaping for PostgreSQL ILIKE
  const escaped = escapeIlike("50% off_now\\forever");
  assert(
    escaped === "50\\% off\\_now\\\\forever",
    "Escape ILIKE: properly escapes %, _, and backslashes for safe SQL queries",
    `Got: "${escaped}"`
  );

  // 4. Pattern builder for multi-word search
  const patterns = buildPatterns("Cyber Horizon");
  assert(
    patterns.length >= 2 && patterns[0].includes("Cyber Horizon"),
    "Pattern Builder: generates exact phrase and individual token patterns for fuzzy matching"
  );

  // 5. Scorer accuracy
  const exactScore = SCORERS.song({ title: "Neon Nights", artist: "Retrowave" }, "Neon Nights");
  const partialScore = SCORERS.song({ title: "Summer Neon Nights", artist: "Other" }, "Neon");
  const mismatchScore = SCORERS.song({ title: "Acoustic Sun", artist: "Other" }, "Neon");

  assert(
    exactScore > partialScore && partialScore > mismatchScore,
    "Search Relevance Scoring: exact title matches rank strictly higher than partial or unrelated matches",
    `Exact: ${exactScore}, Partial: ${partialScore}, Mismatch: ${mismatchScore}`
  );

  // 6. Normalization & Diacritic Handling
  const norm1 = normalizeQuery("  Astral   Pulse   2026  ");
  assert(
    norm1 === "Astral Pulse 2026",
    "Query Normalization: collapses multiple spaces and trims outer whitespace",
    `Got: "${norm1}"`
  );

  const cleanCompare = cleanForCompare("Mötley  Crüe - 2026!!");
  assert(
    cleanCompare.includes("motley") && cleanCompare.includes("crue"),
    "Clean For Compare: folds diacritics and strips punctuation for forgiving match",
    `Got: "${cleanCompare}"`
  );

  // 7. Search Error Diagnostics for Timeouts
  const timeoutDiag = diagnoseSearchError(new Error("Request timed out after 5000ms"), "future synth");
  assert(
    timeoutDiag.code === "SEARCH_TIMEOUT" && timeoutDiag.category === "SEARCH",
    "Search Timeout Diagnostics: maps timeout exception to clean SEARCH_TIMEOUT code"
  );

  return { passed, failed, errors };
}

if (process.argv[1]?.endsWith("test-homepage-search.ts")) {
  runHomepageSearchTests().then(({ passed, failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
