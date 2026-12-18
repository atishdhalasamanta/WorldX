/**
 * Test Suite: TuneX Next-Generation Ecosystem Features
 *
 * Covers:
 * - 12 Mood Discovery canonical categories & scoring helper
 * - Audio Studio 10-band & 20-band frequency layout, bounds, & labels
 * - Search Levenshtein typo tolerance & Taxonomy shape invariants
 * - Personalization Studio accent preset palette integrity
 */

import {
  TUNEX_MOODS,
  findMoodDefinition,
  songMatchesMood,
} from "../../src/lib/moods/catalog";
import {
  AUDIO_LAB_FREQUENCIES,
  AUDIO_LAB_20_FREQUENCIES,
  MIN_EQ_GAIN,
  MAX_EQ_GAIN,
  formatFrequencyLabel,
} from "../../src/types/audio-lab";
import {
  levenshteinDistance,
  fuzzySimilarity,
  emptyResults,
  sanitizeQuery,
} from "../../src/lib/search/utils";
import {
  ACCENT_PRESETS,
  DEFAULT_PERSONALIZATION,
} from "../../src/lib/theme/personalization";

export async function runEcosystemFeatureTests(): Promise<{
  passed: number;
  failed: number;
  errors: string[];
}> {
  console.log("\n==================================================");
  console.log("▶ Running Ecosystem Features Verification Tests");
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

  // 1. Mood Discovery: all 12 required moods present
  const expectedMoods = [
    "happy",
    "sad",
    "romantic",
    "energetic",
    "chill",
    "focus",
    "workout",
    "party",
    "relax",
    "travel",
    "sleep",
    "nostalgic",
  ];
  assert(
    TUNEX_MOODS.length === 12 &&
      expectedMoods.every((id) => Boolean(findMoodDefinition(id))),
    "Mood Discovery: contains all 12 required canonical moods"
  );

  // 2. Mood Discovery: songMatchesMood scores mood + genre + title relevance cleanly
  const romanticDef = findMoodDefinition("Romantic")!;
  const romanticScore = songMatchesMood(
    { mood: "Romantic", genre: "Bollywood", title: "Tum Hi Ho" },
    romanticDef
  );
  const unrelatedScore = songMatchesMood(
    { mood: "Workout", genre: "Rock", title: "Heavy Steel" },
    romanticDef
  );
  assert(
    romanticScore >= 10 && unrelatedScore === 0,
    "Mood Discovery: songMatchesMood differentiates matching vs unrelated tracks"
  );

  // 3. Audio Studio 10-band and 20-band configurations
  assert(
    AUDIO_LAB_FREQUENCIES.length === 10 &&
      AUDIO_LAB_20_FREQUENCIES.length === 20 &&
      MIN_EQ_GAIN === -12 &&
      MAX_EQ_GAIN === 12,
    "Audio Studio: exposes 10-band and 20-band EQ arrays within [-12, 12] dB"
  );

  assert(
    formatFrequencyLabel(1000) === "1k" && formatFrequencyLabel(44) === "44",
    "Audio Studio: formatFrequencyLabel formats Hz and kHz cleanly"
  );

  // 4. Search typo tolerance & Levenshtein distance
  assert(
    levenshteinDistance("arijit", "arijt") === 1 &&
      fuzzySimilarity("arijt", "Arijit Singh") >= 0.7,
    "Search Fuzzy Matching: tolerates minor character typos via Levenshtein similarity"
  );

  // 5. Search emptyResults taxonomy + query sanitization
  const empty = emptyResults();
  assert(
    Array.isArray(empty.genres) &&
      Array.isArray(empty.languages) &&
      Array.isArray(empty.moods) &&
      sanitizeQuery("\u0000pop\u0007") === "pop",
    "Search Utils: includes taxonomy arrays and strips control characters safely"
  );

  // 6. Personalization Studio presets adhere to Cyber/Indigo identity (no red/gold themes)
  const presetKeys = Object.keys(ACCENT_PRESETS) as Array<keyof typeof ACCENT_PRESETS>;
  assert(
    presetKeys.includes(DEFAULT_PERSONALIZATION.accentPreset) &&
      presetKeys.length >= 4 &&
      ACCENT_PRESETS["cyber-indigo"].primary === "#6366f1" &&
      ACCENT_PRESETS["cyber-indigo"].secondary === "#06b6d4",
    "Personalization Studio: preserves Midnight / Electric Indigo / Cyber Cyan defaults"
  );

  return { passed, failed, errors };
}
