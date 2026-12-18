/**
 * Test Suite: TuneX Real-Time Word-by-Word Synchronized Karaoke Lyrics
 *
 * Covers:
 * 1. Enhanced LRC (<mm:ss.xx>) word parsing, round-trip serialization & punctuation preservation
 * 2. Multilingual tokenization & punctuation fidelity (English, Hindi, Odia, Punjabi)
 * 3. Real-time binary search across fast rap, slow vocals, instrumental breaks & seeking
 * 4. Shared Audio/Video playback timeline switching & speed changes (no React re-render polling)
 * 5. LRCLIB word-sync projection onto original lyrics & punctuation
 * 6. Acoustic forced alignment vs honest non-uniform durations & phonetic weighting
 * 7. Independent multilingual translation word alignment (divergent word counts/boundaries)
 * 8. Live Supabase real-song verification (word-synced LRCLIB, acoustic-aligned MP3, & plain fallback)
 */

import "../load-env";
import {
  getActiveKaraokePosition,
  hydrateKaraokeLinesFromWordRecords,
  parseEnhancedLrc,
  serializeKaraokeToEnhancedLrc,
  tokenizeLineWords,
} from "../../src/lib/lyrics/parseLrc";
import {
  alignTranslatedLyricsWords,
  distributeByPhoneticWeights,
} from "../../src/lib/lyrics/audioAligner";
import { projectWordSyncOntoOriginalLyrics } from "../../src/lib/lyrics/lrclib";
import {
  getActivePlaybackTimeMs,
  registerPlaybackMediaElements,
} from "../../src/lib/playback/timeline";
import { usePlayerStore } from "../../src/lib/playerStore";
import { resolveWordSyncedLyrics } from "../../src/lib/lyrics/wordSyncService";
import { supabaseAdmin } from "../../src/lib/supabase/admin";
import type { KaraokeLine, SongLyricsWordRecord } from "../../src/lib/lyrics/types";

export async function runKaraokeWordSyncTests(): Promise<{
  passed: number;
  failed: number;
  errors: string[];
}> {
  console.log("\n==================================================");
  console.log("▶ Running Real-Time Word-by-Word Karaoke Sync Tests");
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
  // 1. Enhanced LRC Parsing & Multilingual Punctuation Preservation
  // -------------------------------------------------------------------------
  const enhancedSample = [
    "[00:01.00]<00:01.00>Wait, <00:01.42>don't <00:01.78>let <00:02.05>go!<00:02.60>",
    "[00:06.50]<00:06.50>मेरी <00:07.10>ज़िंदगी, <00:08.00>तुझसे <00:08.75>है।<00:09.50>",
    "[00:11.00]<00:11.00>ତୁ <00:11.45>ମୋ <00:11.90>ସୁନ୍ଦର <00:12.60>ସ୍ୱପ୍ନ!<00:13.40>",
    "[00:15.00]<00:15.00>ਮੇਰਾ <00:15.55>ਦਿਲ, <00:16.20>ਤੇਰੇ <00:16.80>ਨਾਲ਼।<00:17.40>",
  ].join("\n");

  const parsedEnh = parseEnhancedLrc(enhancedSample);
  assert(
    parsedEnh.hasWordTimestamps && parsedEnh.lines.length === 4,
    "Enhanced LRC parses 4 multilingual word-synced lines"
  );
  assert(
    parsedEnh.lines[0].words.map((w) => w.text).join(" ") === "Wait, don't let go!",
    "Enhanced LRC preserves punctuation & apostrophes (English)",
    `Got: ${parsedEnh.lines[0]?.words.map((w) => w.text).join(" ")}`
  );
  assert(
    parsedEnh.lines[1].words[1]?.text === "ज़िंदगी," &&
      parsedEnh.lines[1].words[3]?.text === "है।",
    "Enhanced LRC preserves Hindi Devanagari matras, commas, and danda (।)"
  );
  assert(
    parsedEnh.lines[2].words[3]?.text === "ସ୍ୱପ୍ନ!" &&
      parsedEnh.lines[3].words[1]?.text === "ਦਿਲ,",
    "Enhanced LRC preserves Odia conjuncts and Punjabi Gurmukhi punctuation"
  );

  // Round-trip serialization
  const roundTripped = parseEnhancedLrc(serializeKaraokeToEnhancedLrc(parsedEnh.lines));
  assert(
    roundTripped.lines.length === 4 &&
      Math.abs(roundTripped.lines[0].words[1].startTimeMs - 1420) <= 20,
    "serializeKaraokeToEnhancedLrc round-trips word timestamps cleanly"
  );

  // -------------------------------------------------------------------------
  // 2. Tempos (Fast Rap vs Slow Ballad), Instrumental Gaps, Seeking & Offset
  // -------------------------------------------------------------------------
  const rapidRapTokens = tokenizeLineWords(
    "Check the cadence flip it fast never miss a beat!",
    "en"
  );
  const rapWords = distributeByPhoneticWeights(rapidRapTokens, 20000, 22400, 0);
  assert(
    rapWords.length === rapidRapTokens.length &&
      rapWords[0].startTimeMs === 20000 &&
      rapWords[rapWords.length - 1].endTimeMs <= 22400,
    `Fast rap tokenization & non-uniform durations (${rapWords.length} words in 2.4s)`
  );

  const syntheticLines: KaraokeLine[] = [
    {
      id: "l-0",
      lineIndex: 0,
      text: "Check the cadence flip it fast!",
      startTimeMs: 1000,
      endTimeMs: 2600,
      words: [
        { lineIndex: 0, wordIndex: 0, text: "Check", startTimeMs: 1000, endTimeMs: 1200 },
        { lineIndex: 0, wordIndex: 1, text: "the", startTimeMs: 1200, endTimeMs: 1320 },
        { lineIndex: 0, wordIndex: 2, text: "cadence", startTimeMs: 1320, endTimeMs: 1850 },
        { lineIndex: 0, wordIndex: 3, text: "flip", startTimeMs: 1850, endTimeMs: 2050 },
        { lineIndex: 0, wordIndex: 4, text: "it", startTimeMs: 2050, endTimeMs: 2180 },
        { lineIndex: 0, wordIndex: 5, text: "fast!", startTimeMs: 2180, endTimeMs: 2600 },
      ],
    },
    // Long 5.4s instrumental gap between 2600ms and 8000ms
    {
      id: "l-1",
      lineIndex: 1,
      text: "Soooooo slow...",
      startTimeMs: 8000,
      endTimeMs: 12500,
      words: [
        { lineIndex: 1, wordIndex: 0, text: "Soooooo", startTimeMs: 8000, endTimeMs: 10200 },
        { lineIndex: 1, wordIndex: 1, text: "slow...", startTimeMs: 10400, endTimeMs: 12500 },
      ],
    },
  ];

  const posMidWord = getActiveKaraokePosition(syntheticLines, 1585);
  assert(
    posMidWord.lineIndex === 0 &&
      posMidWord.wordIndex === 2 &&
      posMidWord.wordProgress > 0.45 &&
      posMidWord.wordProgress < 0.55 &&
      !posMidWord.isInstrumentalGap,
    "Binary search resolves active word ('cadence') and mid-word progress accurately"
  );

  const posGap = getActiveKaraokePosition(syntheticLines, 5200);
  assert(
    posGap.wordIndex === -1 && posGap.isInstrumentalGap === true,
    "Instrumental gap (5.4s pause) sets isInstrumentalGap=true and clears active word"
  );

  // Seek backward from 11.2s back to 1.05s
  const posAfterSlow = getActiveKaraokePosition(syntheticLines, 11200);
  const posSeekBack = getActiveKaraokePosition(syntheticLines, 1050);
  assert(
    posAfterSlow.lineIndex === 1 &&
      posAfterSlow.wordIndex === 1 &&
      posSeekBack.lineIndex === 0 &&
      posSeekBack.wordIndex === 0,
    "Forward/backward seeking jumps immediately to exact active word"
  );

  // -------------------------------------------------------------------------
  // 3. Shared Audio / Video Playback Timeline Clock
  // -------------------------------------------------------------------------
  const fakeAudio = { readyState: 4, currentTime: 42.75 } as unknown as HTMLAudioElement;
  const fakeVideo = { readyState: 4, currentTime: 89.25 } as unknown as HTMLVideoElement;
  registerPlaybackMediaElements(fakeAudio, fakeVideo);

  usePlayerStore.setState({ playerMode: "audio", currentTime: 0 });
  const audioMs = getActivePlaybackTimeMs();
  usePlayerStore.setState({ playerMode: "video", currentTime: 0 });
  const videoMs = getActivePlaybackTimeMs();
  registerPlaybackMediaElements(null, null);
  usePlayerStore.setState({ playerMode: "audio", currentTime: 0 });

  assert(
    Math.abs(audioMs - 42750) < 1 && Math.abs(videoMs - 89250) < 1,
    `Shared playback timeline switches cleanly between Audio (${audioMs}ms) and Video (${videoMs}ms)`
  );

  // -------------------------------------------------------------------------
  // 4. LRCLIB Projection & Supabase Hydration
  // -------------------------------------------------------------------------
  const lrclibSourceLines: KaraokeLine[] = [
    {
      id: "src-0",
      lineIndex: 0,
      text: "Hello world how are you",
      startTimeMs: 1000,
      endTimeMs: 3000,
      words: [
        { lineIndex: 0, wordIndex: 0, text: "Hello", startTimeMs: 1000, endTimeMs: 1350 },
        { lineIndex: 0, wordIndex: 1, text: "world", startTimeMs: 1380, endTimeMs: 1750 },
        { lineIndex: 0, wordIndex: 2, text: "how", startTimeMs: 1950, endTimeMs: 2200 },
        { lineIndex: 0, wordIndex: 3, text: "are", startTimeMs: 2220, endTimeMs: 2500 },
        { lineIndex: 0, wordIndex: 4, text: "you", startTimeMs: 2520, endTimeMs: 3000 },
      ],
    },
  ];
  const projected = projectWordSyncOntoOriginalLyrics(
    lrclibSourceLines,
    "Hello, world! How are you?",
    "en"
  );
  assert(
    projected.length === 1 &&
      projected[0].words.map((w) => w.text).join(" ") === "Hello, world! How are you?" &&
      projected[0].words[1].startTimeMs === 1380,
    "projectWordSyncOntoOriginalLyrics preserves original punctuation & exact timestamps"
  );

  const dbRecords: SongLyricsWordRecord[] = projected[0].words.map((w) => ({
    song_id: "00000000-0000-0000-0000-000000000001",
    language: "original",
    line_index: 0,
    word_index: w.wordIndex,
    word_text: w.text,
    start_time_ms: w.startTimeMs,
    end_time_ms: w.endTimeMs,
    line_text: projected[0].text,
    line_start_time_ms: projected[0].startTimeMs,
    line_end_time_ms: projected[0].endTimeMs,
  }));
  const hydrated = hydrateKaraokeLinesFromWordRecords(dbRecords);
  assert(
    hydrated.length === 1 &&
      hydrated[0].words.length === 5 &&
      hydrated[0].words[4].text === "you?",
    "hydrateKaraokeLinesFromWordRecords reconstructs structured lines from song_lyrics_words schema"
  );

  // -------------------------------------------------------------------------
  // 5. Cross-Lingual Translated Word Alignment (Independent Word Boundaries)
  // -------------------------------------------------------------------------
  const origWithGap: KaraokeLine[] = [
    {
      id: "en-0",
      lineIndex: 0,
      text: "My heart waits, for your voice!",
      startTimeMs: 5000,
      endTimeMs: 10000,
      words: [
        // Clause 1: 5000..6200
        { lineIndex: 0, wordIndex: 0, text: "My", startTimeMs: 5000, endTimeMs: 5300 },
        { lineIndex: 0, wordIndex: 1, text: "heart", startTimeMs: 5320, endTimeMs: 5750 },
        { lineIndex: 0, wordIndex: 2, text: "waits,", startTimeMs: 5760, endTimeMs: 6200 },
        // Mid-line breath/pause 6200..7800 (1.6s)
        // Clause 2: 7800..9900
        { lineIndex: 0, wordIndex: 3, text: "for", startTimeMs: 7800, endTimeMs: 8100 },
        { lineIndex: 0, wordIndex: 4, text: "your", startTimeMs: 8120, endTimeMs: 8600 },
        { lineIndex: 0, wordIndex: 5, text: "voice!", startTimeMs: 8650, endTimeMs: 9900 },
      ],
    },
  ];

  const transHindi = await alignTranslatedLyricsWords({
    originalLines: origWithGap,
    translatedLinesText: ["मेरा दिल इंतज़ार करता है, तुम्हारी आवाज़ का!"],
    targetLanguage: "hi",
  });
  const transOdia = await alignTranslatedLyricsWords({
    originalLines: origWithGap,
    translatedLinesText: ["ମୋ ହୃଦୟ ଅପେକ୍ଷା କରେ, ତୁମ ସ୍ୱର ପାଇଁ!"],
    targetLanguage: "or",
  });
  const transPunjabi = await alignTranslatedLyricsWords({
    originalLines: origWithGap,
    translatedLinesText: ["ਮੇਰਾ ਦਿਲ ਉਡੀਕਦਾ ਹੈ, ਤੇਰੀ ਆਵਾਜ਼ ਲਈ!"],
    targetLanguage: "pa",
  });

  const hiWords = transHindi[0]?.words ?? [];
  const hiMonotonic = hiWords.every(
    (w, i) =>
      w.endTimeMs > w.startTimeMs &&
      w.startTimeMs >= 5000 &&
      w.endTimeMs <= 10000 &&
      (i === 0 || w.startTimeMs >= hiWords[i - 1].startTimeMs)
  );
  assert(
    hiWords.length === 8 &&
      hiMonotonic &&
      (transOdia[0]?.words.length ?? 0) === 7 &&
      (transPunjabi[0]?.words.length ?? 0) === 7,
    `Multilingual alignment adapts independently to target word counts (hi=${hiWords.length}, or=${transOdia[0]?.words.length}, pa=${transPunjabi[0]?.words.length}) without copying English count (6)`
  );

  // -------------------------------------------------------------------------
  // 6. Live Supabase Real Songs Integration Verification
  // -------------------------------------------------------------------------
  try {
    const { data: liveSongs, error: dbErr } = await supabaseAdmin
      .from("songs")
      .select("id, title, artist, lyrics, audio_url, video_url, language")
      .limit(30);

    if (dbErr || !liveSongs || liveSongs.length === 0) {
      assert(false, "Supabase live songs fetch", dbErr?.message || "No songs returned");
    } else {
      // A: Real word-synced song via LRCLIB word sync (`Gehra Hua` or `Ez-Ez` or any matched)
      const wordSong =
        liveSongs.find((s) => /gehra hua/i.test(s.title)) ||
        liveSongs.find((s) => /ez-ez/i.test(s.title)) ||
        liveSongs[0];

      const wordRes = await resolveWordSyncedLyrics({
        songId: wordSong.id,
        language: "original",
        forceRefresh: true,
      });

      const hasNonUniformWords = wordRes.lines.some((line) => {
        if (line.words.length < 3) return false;
        const durations = line.words.map((w) => w.endTimeMs - w.startTimeMs);
        return Math.max(...durations) - Math.min(...durations) >= 40;
      });

      assert(
        wordRes.syncMode === "word" &&
          wordRes.lines.length >= 5 &&
          hasNonUniformWords,
        `Live Song LRCLIB/Audio Word Sync "${wordSong.title}" -> syncMode=${wordRes.syncMode}, source=${wordRes.alignmentSource}, lines=${wordRes.lines.length}`
      );

      // Verify translated Hindi sync on this real song
      const transResHi = await resolveWordSyncedLyrics({
        songId: wordSong.id,
        language: "hi",
        forceRefresh: true,
      });
      assert(
        transResHi.syncMode === "word" &&
          transResHi.lines.length >= 5 &&
          transResHi.lines.every((l) => l.words.length > 0 || l.isInstrumental),
        `Live Song Hindi Translation Word Sync "${wordSong.title}" -> lines=${transResHi.lines.length}, source=${transResHi.alignmentSource}`
      );

      // B: Real Acoustic Forced Alignment inside line-LRC windows from live MP3 audio (`Main Aur Tu` & `Phir Se`)
      const acousticSong =
        liveSongs.find((s) => /main aur tu/i.test(s.title)) ||
        liveSongs.find((s) => /tere ishq ne/i.test(s.title)) ||
        liveSongs.find((s) => /aari aari/i.test(s.title));

      if (acousticSong) {
        const acousticRes = await resolveWordSyncedLyrics({
          songId: acousticSong.id,
          language: "original",
          forceRefresh: true,
        });
        assert(
          acousticRes.syncMode === "word" &&
            acousticRes.lines.length >= 5 &&
            (acousticRes.alignmentSource === "acoustic_forced_align" ||
              acousticRes.alignmentSource === "lrclib_wordsync" ||
              acousticRes.alignmentSource === "asr_forced_align"),
          `Live Song Real Audio Alignment "${acousticSong.title}" -> syncMode=${acousticRes.syncMode}, source=${acousticRes.alignmentSource}, lines=${acousticRes.lines.length}`
        );

        // Verify caching on subsequent lookup
        const cachedHit = await resolveWordSyncedLyrics({
          songId: acousticSong.id,
          language: "original",
        });
        assert(
          cachedHit.cached === true && cachedHit.lines.length === acousticRes.lines.length,
          `Word-sync cache returns cached payload for "${acousticSong.title}"`
        );
      }

      // C: Hindi Devanagari Song (`Phir Se`) real MP3 acoustic forced alignment
      const hindiLiveSong = liveSongs.find((s) => /^phir se$/i.test(s.title.trim()));
      if (hindiLiveSong) {
        const hindiRes = await resolveWordSyncedLyrics({
          songId: hindiLiveSong.id,
          language: "original",
          forceRefresh: true,
        });
        assert(
          hindiRes.syncMode === "word" &&
            hindiRes.lines.length >= 10 &&
            hindiRes.alignmentSource === "acoustic_forced_align",
          `Live Hindi Song Acoustic Forced Alignment "${hindiLiveSong.title}" -> syncMode=${hindiRes.syncMode}, source=${hindiRes.alignmentSource}, lines=${hindiRes.lines.length}`
        );
      }

      // D: Honest Fallback verification (never fabricates fake word timings)
      const lineOnlyFallback = await resolveWordSyncedLyrics({
        songId: "00000000-0000-0000-0000-000000000098",
        language: "original",
        forceRefresh: true,
        adHocLyrics: "[00:05.00]First line without audio\n[00:10.00]Second line without audio",
      });
      const plainOnlyFallback = await resolveWordSyncedLyrics({
        songId: "00000000-0000-0000-0000-000000000099",
        language: "original",
        forceRefresh: true,
        adHocLyrics: "Unsynced opening line\nUnsynced closing line",
      });
      assert(
        lineOnlyFallback.syncMode === "line" &&
          lineOnlyFallback.alignmentSource === "line_fallback" &&
          lineOnlyFallback.lines.every((l) => l.words.length === 0) &&
          plainOnlyFallback.syncMode === "plain" &&
          plainOnlyFallback.alignmentSource === "plain" &&
          plainOnlyFallback.lines.length === 0,
        "Honest Fallback returns syncMode='line' (no fake words) and syncMode='plain' when word timing is unavailable"
      );
    }
  } catch (err) {
    assert(
      false,
      "Live Supabase karaoke verification",
      err instanceof Error ? err.message : String(err)
    );
  }

  console.log(`\nKaraoke Word-Sync Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed, errors };
}

if (
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("test-karaoke-word-sync.ts")
) {
  runKaraokeWordSyncTests().then((res) => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
