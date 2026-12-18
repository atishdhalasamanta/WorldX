/**
 * Test Suite: TuneX Global Multilingual Lyrics Translation System
 *
 * Covers:
 * - Dynamic language provider discovery (200+ languages) & normalization
 * - LRC timestamp preservation & karaoke active-line sync
 * - Complete chunked translation across 8 core language pairs + Romanized Indic
 * - Long lyrics (45+ lines) chunking without line loss or order drift
 * - Anti-fake/anti-echo & error handling
 * - Hash-validated Supabase translation caching without duplicates
 */

import "../load-env";
import {
  normalizeLanguageCode,
  toProviderLanguageCode,
  formatLanguageDisplay,
} from "../../src/lib/lyrics/languages";
import { getProviderSupportedLanguages } from "../../src/lib/lyrics/languageDiscovery";
import {
  executeLyricsTranslation,
  hashLyrics,
} from "../../src/lib/lyrics/translator";
import {
  parseLrcDetailed,
  getActiveLineIndex,
} from "../../src/lib/lyrics/parseLrc";
import {
  getCachedLyricsTranslation,
  saveCachedLyricsTranslation,
} from "../../src/lib/lyrics/cache";
import { supabaseAdmin } from "../../src/lib/supabase/admin";

export async function runLyricsTranslationTests(): Promise<{
  passed: number;
  failed: number;
  errors: string[];
}> {
  console.log("\n==================================================");
  console.log("▶ Running Global Lyrics Translation System Tests");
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

  // -------------------------------------------------------------------------
  // 1. Dynamic Provider Language Discovery & Normalization
  // -------------------------------------------------------------------------
  const catalog = await getProviderSupportedLanguages();
  assert(
    catalog.languages.length >= 100,
    `Provider language discovery returns worldwide catalog (${catalog.languages.length} languages, source=${catalog.source})`
  );

  const requiredCodes = [
    "en", "hi", "or", "bn", "pa", "ta", "te", "ml", "kn", "mr", "gu", "ur",
    "as", "ne", "sa", "es", "fr", "de", "pt", "it", "ru", "ar", "zh-CN",
    "zh-TW", "ja", "ko", "id", "th", "vi", "tr", "fa", "he", "sw",
  ];
  const catalogSet = new Set(catalog.languages.map((l) => l.code));
  const missingCodes = requiredCodes.filter((c) => !catalogSet.has(c));
  assert(
    missingCodes.length === 0,
    "All 33 required global & Indian languages present in catalog",
    missingCodes.length ? `Missing: ${missingCodes.join(", ")}` : undefined
  );

  assert(normalizeLanguageCode("odia") === "or", "Alias normalization: odia -> or");
  assert(normalizeLanguageCode("zh") === "zh-CN", "Alias normalization: zh -> zh-CN");
  assert(toProviderLanguageCode("he") === "iw", "Provider mapping: he -> iw");
  assert(
    formatLanguageDisplay("or") === "Odia (ଓଡ଼ିଆ)",
    "Display format shows English + native script for Odia"
  );

  // -------------------------------------------------------------------------
  // 2. All 8 Required Language Pairs (Including LRC Timestamps & Scripts)
  // -------------------------------------------------------------------------
  const pairTests: Array<{
    name: string;
    target: string;
    lyrics: string;
    scriptRegex?: RegExp;
    mustDifferFromInput?: boolean;
    songLanguageHint?: string;
  }> = [
    {
      name: "Hindi (Devanagari LRC) → English",
      target: "en",
      lyrics: `[00:10.00] दिल की बातें कह न सके\n[00:15.20] तेरे बिना हम रह न सके\n[00:20.40] चाँदनी रातों में तेरा ही ख़्याल है`,
      scriptRegex: /[A-Za-z]{3,}/,
      mustDifferFromInput: true,
    },
    {
      name: "Hindi (Romanized Hinglish LRC) → English",
      target: "en",
      songLanguageHint: "Hindi",
      lyrics: `[00:05.00] Main qaatil nahi, aashiq hoon\n[00:09.50] Aur nishana meri mashooka\n[00:14.00] Aur woh aashiq hi kya jo dil cheer na de`,
      scriptRegex: /[A-Za-z]{3,}/,
      mustDifferFromInput: true,
    },
    {
      name: "English LRC → Hindi",
      target: "hi",
      lyrics: `[00:12.00] Under the stars we hold our hands\n[00:17.50] You are the light in my darkest night\n[00:22.00] Never let go of this melody`,
      scriptRegex: /[\u0900-\u097F]/,
      mustDifferFromInput: true,
    },
    {
      name: "Punjabi (Romanized & Gurmukhi) → English",
      target: "en",
      songLanguageHint: "Punjabi",
      lyrics: `[00:08.00] ਘਿਰ ਘਿਰ ਬੱਦਲ ਬਰਸਣਗੇ\n[00:13.00] Pattalan chon digde hanjoo\n[00:18.00] Akh meri phir vi roi na`,
      scriptRegex: /[A-Za-z]{3,}/,
      mustDifferFromInput: true,
    },
    {
      name: "Hindi → Odia",
      target: "or",
      lyrics: `[00:10.00] दिल की बातें कह न सके\n[00:15.00] तेरे बिना हम रह न सके\n[00:20.00] तुम ही मेरी ज़िंदगी हो`,
      scriptRegex: /[\u0B00-\u0B7F]/,
      mustDifferFromInput: true,
    },
    {
      name: "Bengali → English",
      target: "en",
      lyrics: `[00:04.00] তুমি আমার ভালোবাসা\n[00:09.00] তোমায় ছাড়া বাঁচি না\n[00:14.00] আকাশের তারাগুলো সাক্ষী আছে`,
      scriptRegex: /[A-Za-z]{3,}/,
      mustDifferFromInput: true,
    },
    {
      name: "Tamil → English",
      target: "en",
      lyrics: `[00:06.00] காதல் என்னைக் கொல்லுதே\n[00:11.00] உன்னைப் பார்க்க ஏங்குதே\n[00:16.00] என் இதயம் உன் பெயரைச் சொல்லுதே`,
      scriptRegex: /[A-Za-z]{3,}/,
      mustDifferFromInput: true,
    },
    {
      name: "English → Japanese",
      target: "ja",
      lyrics: `[00:12.00] Dancing under the neon rain\n[00:18.00] Your voice echoes through my soul\n[00:24.00] Forever chasing the morning sun`,
      scriptRegex: /[\u3040-\u30FF\u4E00-\u9FFF]/,
      mustDifferFromInput: true,
    },
    {
      name: "English → Arabic",
      target: "ar",
      lyrics: `[00:12.00] Dancing under the neon rain\n[00:18.00] Your voice echoes through my soul\n[00:24.00] Forever chasing the morning sun`,
      scriptRegex: /[\u0600-\u06FF]/,
      mustDifferFromInput: true,
    },
  ];

  for (const tc of pairTests) {
    try {
      const res = await executeLyricsTranslation({
        originalLyrics: tc.lyrics,
        targetLanguage: tc.target,
        songLanguageHint: tc.songLanguageHint,
      });

      const origParsed = parseLrcDetailed(tc.lyrics);
      const transParsed = parseLrcDetailed(res.translatedLyrics);

      const sameTimestampCount =
        origParsed.lines.length === transParsed.lines.length &&
        origParsed.lines.every(
          (l, idx) => Math.abs(l.time - transParsed.lines[idx].time) < 0.01
        );

      const hasScript = tc.scriptRegex
        ? tc.scriptRegex.test(res.translatedLyrics)
        : true;

      const differs = tc.mustDifferFromInput
        ? res.translatedLyrics.trim() !== tc.lyrics.trim() &&
          transParsed.lines[0]?.text.toLowerCase() !==
            origParsed.lines[0]?.text.toLowerCase()
        : true;

      assert(
        sameTimestampCount && hasScript && differs,
        `${tc.name} (provider=${res.provider})`,
        !sameTimestampCount
          ? `Timestamp mismatch (${transParsed.lines.length} vs ${origParsed.lines.length})`
          : !hasScript
            ? `Missing expected target script in: ${res.translatedLyrics}`
            : !differs
              ? `Output echoed original text: ${res.translatedLyrics}`
              : undefined
      );
    } catch (err) {
      assert(
        false,
        tc.name,
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  // -------------------------------------------------------------------------
  // 3. Long Lyrics Chunking (45 LRC lines) & Karaoke Sync Preservation
  // -------------------------------------------------------------------------
  const longLines: string[] = ["[ti:Long Test Track]", "[ar:TuneX]"];
  for (let i = 0; i < 45; i++) {
    const mm = String(Math.floor((i * 4) / 60)).padStart(2, "0");
    const ss = String((i * 4) % 60).padStart(2, "0");
    longLines.push(`[${mm}:${ss}.00] Dil ki dhadkan line number ${i + 1}`);
  }
  const longLrc = longLines.join("\n");

  try {
    const longRes = await executeLyricsTranslation({
      originalLyrics: longLrc,
      targetLanguage: "en",
      songLanguageHint: "Hindi",
    });
    const origLong = parseLrcDetailed(longLrc);
    const transLong = parseLrcDetailed(longRes.translatedLyrics);
    const activeAt25s = getActiveLineIndex(transLong.lines, 25);

    assert(
      origLong.lines.length === 45 &&
        transLong.lines.length === 45 &&
        transLong.metadata.title === "Long Test Track" &&
        activeAt25s === 6,
      `Long 45-line LRC chunking preserves all 45 timestamps, metadata, and karaoke sync (active@25s=${activeAt25s})`,
      `orig=${origLong.lines.length}, trans=${transLong.lines.length}, active=${activeAt25s}`
    );
  } catch (err) {
    assert(false, "Long 45-line LRC chunking", err instanceof Error ? err.message : String(err));
  }

  // -------------------------------------------------------------------------
  // 4. Error Handling Guards
  // -------------------------------------------------------------------------
  let emptyFailed = false;
  try {
    await executeLyricsTranslation({ originalLyrics: "   ", targetLanguage: "en" });
  } catch {
    emptyFailed = true;
  }
  assert(emptyFailed, "Rejects empty lyrics with explicit error");

  let sameLangFailed = false;
  try {
    await executeLyricsTranslation({
      originalLyrics: "Hello world",
      sourceLanguage: "en",
      targetLanguage: "en",
    });
  } catch {
    sameLangFailed = true;
  }
  assert(sameLangFailed, "Rejects identical explicit source & target language");

  // -------------------------------------------------------------------------
  // 5. Supabase Cache Roundtrip & Deduplication Check
  // -------------------------------------------------------------------------
  try {
    const { data: realSong } = await supabaseAdmin
      .from("songs")
      .select("id,title,lyrics,language")
      .eq("id", "c45b1d3a-227f-4759-bdab-ea175a9ef49e")
      .maybeSingle();

    if (realSong?.lyrics) {
      const hash = hashLyrics(realSong.lyrics);
      const trans = await executeLyricsTranslation({
        songId: realSong.id,
        originalLyrics: realSong.lyrics,
        targetLanguage: "en",
        songLanguageHint: realSong.language || "Hindi",
      });

      await saveCachedLyricsTranslation({
        songId: realSong.id,
        sourceLanguage: trans.detectedSource,
        targetLanguage: "en",
        originalLyricsHash: hash,
        translatedLyrics: trans.translatedLyrics,
        provider: trans.provider,
      });

      const cachedRead = await getCachedLyricsTranslation(realSong.id, "en", {
        originalLyrics: realSong.lyrics,
        originalLyricsHash: hash,
      });

      const { count } = await supabaseAdmin
        .from("song_lyrics_translations")
        .select("id", { count: "exact", head: true })
        .eq("song_id", realSong.id)
        .eq("target_language", "en");

      const firstLineOrig = realSong.lyrics.split(/\r?\n/)[0]?.trim();
      const firstLineTrans = cachedRead.translation?.translated_lyrics
        ?.split(/\r?\n/)[0]
        ?.trim();

      assert(
        Boolean(cachedRead.translation?.translated_lyrics) &&
          count === 1 &&
          firstLineTrans !== firstLineOrig,
        `Supabase cache stores deduplicated English translation for "${realSong.title}" (rows=${count}, line1="${firstLineTrans}")`,
        `cached=${Boolean(cachedRead.translation)}, count=${count}, line1=${firstLineTrans}`
      );
    } else {
      assert(false, "Supabase real song lookup for cache test", "Song not found");
    }
  } catch (err) {
    assert(false, "Supabase cache roundtrip", err instanceof Error ? err.message : String(err));
  }

  console.log(`\nLyrics Translation Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed, errors };
}

if (
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("test-lyrics-translation.ts")
) {
  runLyricsTranslationTests().then((res) => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
