import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalizeLanguageCode } from "./languages";
import {
  cleanPlainLyrics,
  hydrateKaraokeLinesFromWordRecords,
  parseEnhancedLrc,
  parseLrcDetailed,
  tokenizeLineWords,
} from "./parseLrc";
import { lookupLrclibSync, projectWordSyncOntoOriginalLyrics } from "./lrclib";
import { alignTranslatedLyricsWords, generateAudioForcedAlignment } from "./audioAligner";
import { executeLyricsTranslation } from "./translator";
import type {
  KaraokeLine,
  SongLyricsWordRecord,
  WordAlignmentSource,
  WordSyncPayload,
} from "./types";

const MEMORY_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const memoryWordCache = new Map<string, { payload: WordSyncPayload; expiresAt: number }>();
const inFlightAlignments = new Map<string, Promise<WordSyncPayload>>();

function isMissingRelationError(msg?: string): boolean {
  if (!msg) return false;
  return (
    msg.includes("does not exist") ||
    msg.includes("Could not find the table") ||
    msg.includes("relation") ||
    msg.includes("42P01")
  );
}

/**
 * Persists word-level timestamps cleanly into `song_lyrics_words` without duplicates.
 * Silently no-ops if the table migration has not been applied yet.
 */
export async function persistWordTimingsToSupabase(params: {
  songId: string;
  language: string;
  lines: KaraokeLine[];
  alignmentSource: WordAlignmentSource;
}): Promise<boolean> {
  const { songId, language, lines, alignmentSource } = params;
  const rows: SongLyricsWordRecord[] = [];

  for (let lIdx = 0; lIdx < lines.length; lIdx++) {
    const line = lines[lIdx];
    if (!line.words || line.words.length === 0) continue;
    for (let wIdx = 0; wIdx < line.words.length; wIdx++) {
      const w = line.words[wIdx];
      rows.push({
        song_id: songId,
        language,
        line_index: lIdx,
        word_index: wIdx,
        word_text: w.text,
        start_time_ms: Math.max(0, Math.round(w.startTimeMs)),
        end_time_ms: Math.max(Math.round(w.startTimeMs) + 40, Math.round(w.endTimeMs)),
        line_text: line.text,
        line_start_time_ms: Math.max(0, Math.round(line.startTimeMs)),
        line_end_time_ms: Math.max(Math.round(line.startTimeMs) + 40, Math.round(line.endTimeMs)),
        alignment_source: alignmentSource,
        confidence: w.confidence ?? 0.9,
      });
    }
  }

  if (rows.length === 0) return false;

  try {
    // Delete previous rows for this (song_id, language) before batch-inserting
    // so edited lyrics never leave orphan trailing words/lines.
    const { error: delErr } = await supabaseAdmin
      .from("song_lyrics_words")
      .delete()
      .eq("song_id", songId)
      .eq("language", language);

    if (delErr) {
      if (isMissingRelationError(delErr.message)) {
        return false;
      }
      console.warn("[wordSync] Delete old rows warning:", delErr.message);
    }

    const CHUNK_SIZE = 300;
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      const { error: insErr } = await supabaseAdmin
        .from("song_lyrics_words")
        .upsert(chunk, { onConflict: "song_id,language,line_index,word_index" });

      if (insErr) {
        if (isMissingRelationError(insErr.message)) return false;
        console.warn("[wordSync] Batch upsert error:", insErr.message);
        return false;
      }
    }

    if (language === "original") {
      await supabaseAdmin
        .from("songs")
        .update({ word_sync_available: true, word_sync_source: alignmentSource })
        .eq("id", songId)
        .then(() => {}, () => {});
    } else {
      await supabaseAdmin
        .from("song_lyrics_translations")
        .update({ word_timings_synced: true, alignment_source: alignmentSource })
        .eq("song_id", songId)
        .eq("target_language", language)
        .then(() => {}, () => {});
    }

    return true;
  } catch (err) {
    console.warn("[wordSync] Persist failed:", err instanceof Error ? err.message : err);
    return false;
  }
}

async function loadWordTimingsFromSupabase(
  songId: string,
  language: string
): Promise<{ lines: KaraokeLine[]; source: WordAlignmentSource } | null> {
  try {
    const allRows: SongLyricsWordRecord[] = [];
    const PAGE = 1000;
    let from = 0;

    while (true) {
      const { data, error } = await supabaseAdmin
        .from("song_lyrics_words")
        .select("*")
        .eq("song_id", songId)
        .eq("language", language)
        .order("line_index", { ascending: true })
        .order("word_index", { ascending: true })
        .range(from, from + PAGE - 1);

      if (error) {
        if (!isMissingRelationError(error.message)) {
          console.warn("[wordSync] Load error:", error.message);
        }
        return null;
      }

      if (!data || data.length === 0) break;
      allRows.push(...(data as SongLyricsWordRecord[]));
      if (data.length < PAGE) break;
      from += PAGE;
    }

    if (allRows.length === 0) return null;

    const lines = hydrateKaraokeLinesFromWordRecords(allRows);
    const source = (allRows[0]?.alignment_source as WordAlignmentSource) || "database_cache";
    return { lines, source };
  } catch {
    return null;
  }
}

export async function invalidateWordSyncCache(songId: string, language?: string) {
  for (const key of [...memoryWordCache.keys()]) {
    if (key.startsWith(`${songId}:`) && (!language || key === `${songId}:${language}`)) {
      memoryWordCache.delete(key);
    }
  }
  try {
    let q = supabaseAdmin.from("song_lyrics_words").delete().eq("song_id", songId);
    if (language) q = q.eq("language", normalizeLanguageCode(language));
    await q;
  } catch {
    // Ignore if table not created yet
  }
}

/**
 * Resolves word-by-word karaoke data for any song & language.
 * Order of precedence:
 *   1. In-memory TTL cache (unless `forceRefresh`)
 *   2. Supabase `song_lyrics_words` cache
 *   3. Enhanced LRC `<mm:ss.xx>` embedded directly in lyrics
 *   4. Verified LRCLIB `lyricsfile` word-sync projected onto original lyrics
 *   5. Audio-based forced alignment (Whisper/ASR or MP3 acoustic vocal-onset DTW)
 *   6. Honest line-sync fallback or plain-text fallback (never fabricates word timings)
 */
export async function resolveWordSyncedLyrics(params: {
  songId: string;
  language?: string;
  forceRefresh?: boolean;
  romanizedLyrics?: string;
  adHocLyrics?: string;
}): Promise<WordSyncPayload> {
  const { songId, forceRefresh = false, romanizedLyrics, adHocLyrics } = params;
  const language = normalizeLanguageCode(params.language || "original");
  const cacheKey = `${songId}:${language}`;

  if (!forceRefresh) {
    const mem = memoryWordCache.get(cacheKey);
    if (mem && mem.expiresAt > Date.now()) {
      return { ...mem.payload, cached: true };
    }
    const existingFlight = inFlightAlignments.get(cacheKey);
    if (existingFlight) {
      return existingFlight;
    }
  }

  const work = (async (): Promise<WordSyncPayload> => {
    // 1. Check Supabase `song_lyrics_words` cache first
    if (!forceRefresh && language !== "romanized") {
      const dbCached = await loadWordTimingsFromSupabase(songId, language);
      if (dbCached && dbCached.lines.length > 0 && dbCached.lines.some((l) => l.words.length > 0)) {
        const payload: WordSyncPayload = {
          songId,
          language,
          syncMode: "word",
          alignmentSource: dbCached.source,
          lines: dbCached.lines,
          plainLines: dbCached.lines.map((l) => l.text),
          cached: true,
          generatedAt: new Date().toISOString(),
        };
        memoryWordCache.set(cacheKey, { payload, expiresAt: Date.now() + MEMORY_CACHE_TTL_MS });
        return payload;
      }
    }

    // 2. Load song metadata & lyrics from Supabase
    const { data: song } = await supabaseAdmin
      .from("songs")
      .select("id, title, artist, duration, audio_url, lyrics, lyrics_type, language")
      .eq("id", songId)
      .maybeSingle();

    const originalLyricsText = (adHocLyrics ?? song?.lyrics ?? "").trim();

    // Handle Romanized variant if provided
    if (language === "romanized") {
      const romText = (romanizedLyrics || "").trim();
      if (romText) {
        const enh = parseEnhancedLrc(romText, { language: "en" });
        if (enh.hasWordTimestamps) {
          return {
            songId,
            language,
            syncMode: "word",
            alignmentSource: "enhanced_lrc",
            lines: enh.lines,
            plainLines: enh.plainLines,
            cached: false,
            generatedAt: new Date().toISOString(),
          };
        }
        if (enh.hasLineTimestamps) {
          return {
            songId,
            language,
            syncMode: "line",
            alignmentSource: "line_fallback",
            lines: enh.lines,
            plainLines: enh.plainLines,
            cached: false,
            generatedAt: new Date().toISOString(),
          };
        }
        return {
          songId,
          language,
          syncMode: "plain",
          alignmentSource: "plain",
          lines: [],
          plainLines: cleanPlainLyrics(romText),
          cached: false,
          generatedAt: new Date().toISOString(),
        };
      }
    }

    // 3. Handle Translation languages
    if (language !== "original") {
      const originalPayload = await resolveWordSyncedLyrics({
        songId,
        language: "original",
        forceRefresh: false,
        adHocLyrics: originalLyricsText,
      });

      // Load or generate translated lyrics text
      let translatedText = "";
      const { data: cachedTrans } = await supabaseAdmin
        .from("song_lyrics_translations")
        .select("translated_lyrics")
        .eq("song_id", songId)
        .eq("target_language", language)
        .maybeSingle();

      if (cachedTrans?.translated_lyrics) {
        translatedText = cachedTrans.translated_lyrics;
      } else if (originalLyricsText) {
        try {
          const tRes = await executeLyricsTranslation({
            songId,
            originalLyrics: originalLyricsText,
            sourceLanguage: "original",
            targetLanguage: language,
          });
          translatedText = tRes.translatedLyrics || "";
          if (translatedText) {
            await supabaseAdmin
              .from("song_lyrics_translations")
              .upsert(
                {
                  song_id: songId,
                  source_language: tRes.detectedSource || "original",
                  target_language: language,
                  translated_lyrics: translatedText,
                  updated_at: new Date().toISOString(),
                },
                { onConflict: "song_id,source_language,target_language" }
              )
              .then(() => {}, () => {});
          }
        } catch {
          translatedText = "";
        }
      }

      if (!translatedText.trim()) {
        return {
          ...originalPayload,
          language,
        };
      }

      // Check if translated lyrics themselves already contain Enhanced LRC word tags
      const enhTrans = parseEnhancedLrc(translatedText, { language });
      if (enhTrans.hasWordTimestamps) {
        await persistWordTimingsToSupabase({
          songId,
          language,
          lines: enhTrans.lines,
          alignmentSource: "enhanced_lrc",
        });
        const payload: WordSyncPayload = {
          songId,
          language,
          syncMode: "word",
          alignmentSource: "enhanced_lrc",
          lines: enhTrans.lines,
          plainLines: enhTrans.plainLines,
          cached: false,
          generatedAt: new Date().toISOString(),
        };
        memoryWordCache.set(cacheKey, { payload, expiresAt: Date.now() + MEMORY_CACHE_TTL_MS });
        return payload;
      }

      const transPlainLines = cleanPlainLyrics(translatedText).filter((l) => l.trim().length > 0);

      // If original has verified word-level timestamps, align translated words to the real vocal spans
      if (originalPayload.syncMode === "word" && originalPayload.lines.length > 0) {
        const alignedTransLines = await alignTranslatedLyricsWords({
          originalLines: originalPayload.lines,
          translatedLinesText: transPlainLines,
          targetLanguage: language,
        });

        await persistWordTimingsToSupabase({
          songId,
          language,
          lines: alignedTransLines,
          alignmentSource: "translation_aligned",
        });

        const payload: WordSyncPayload = {
          songId,
          language,
          syncMode: "word",
          alignmentSource: "translation_aligned",
          lines: alignedTransLines,
          plainLines: transPlainLines,
          cached: false,
          generatedAt: new Date().toISOString(),
        };
        memoryWordCache.set(cacheKey, { payload, expiresAt: Date.now() + MEMORY_CACHE_TTL_MS });
        return payload;
      }

      // If original is line-synced, preserve line-sync fallback for translation
      if (originalPayload.syncMode === "line" && originalPayload.lines.length > 0) {
        const parsedTransLrc = parseLrcDetailed(translatedText);
        const lineFallback: KaraokeLine[] =
          parsedTransLrc.hasTimestamps && parsedTransLrc.lines.length > 0
            ? parsedTransLrc.lines.map((l, idx) => ({
                id: `trans-lrc-${idx}`,
                lineIndex: idx,
                text: l.text,
                startTimeMs: Math.round(l.time * 1000),
                endTimeMs: Math.round((l.endTime ?? l.time + 4) * 1000),
                isInstrumental: l.isInstrumental,
                words: [],
              }))
            : originalPayload.lines.map((ol, idx) => ({
                ...ol,
                lineIndex: idx,
                text: transPlainLines[idx] ?? ol.text,
                words: [],
              }));

        const payload: WordSyncPayload = {
          songId,
          language,
          syncMode: "line",
          alignmentSource: "line_fallback",
          lines: lineFallback,
          plainLines: transPlainLines,
          cached: false,
          generatedAt: new Date().toISOString(),
        };
        memoryWordCache.set(cacheKey, { payload, expiresAt: Date.now() + MEMORY_CACHE_TTL_MS });
        return payload;
      }

      const plainPayload: WordSyncPayload = {
        songId,
        language,
        syncMode: "plain",
        alignmentSource: "plain",
        lines: [],
        plainLines: transPlainLines,
        cached: false,
        generatedAt: new Date().toISOString(),
      };
      memoryWordCache.set(cacheKey, { payload: plainPayload, expiresAt: Date.now() + MEMORY_CACHE_TTL_MS });
      return plainPayload;
    }

    // 4. Original Language Resolution
    // 4a. Check Enhanced LRC tags directly inside originalLyricsText
    const enhOrig = parseEnhancedLrc(originalLyricsText, { language: song?.language || "en" });
    if (enhOrig.hasWordTimestamps && enhOrig.lines.length > 0) {
      await persistWordTimingsToSupabase({
        songId,
        language: "original",
        lines: enhOrig.lines,
        alignmentSource: "enhanced_lrc",
      });
      const payload: WordSyncPayload = {
        songId,
        language: "original",
        syncMode: "word",
        alignmentSource: "enhanced_lrc",
        lines: enhOrig.lines,
        plainLines: enhOrig.plainLines,
        cached: false,
        generatedAt: new Date().toISOString(),
      };
      memoryWordCache.set(cacheKey, { payload, expiresAt: Date.now() + MEMORY_CACHE_TTL_MS });
      return payload;
    }

    // Collect any existing line-level LRC timestamps from song.lyrics
    let lineSyncedLines: KaraokeLine[] = enhOrig.hasLineTimestamps ? enhOrig.lines : [];

    // 4b. Lookup verified LRCLIB word-sync / line-sync
    if (song?.title) {
      const lrcHit = await lookupLrclibSync({
        title: song.title,
        artist: song.artist || undefined,
        durationSec: song.duration || undefined,
        existingLyrics: originalLyricsText || undefined,
        language: song.language || undefined,
      });

      if (lrcHit.matched && lrcHit.hasWordSync && lrcHit.lines.length > 0) {
        await persistWordTimingsToSupabase({
          songId,
          language: "original",
          lines: lrcHit.lines,
          alignmentSource: "lrclib_wordsync",
        });
        const payload: WordSyncPayload = {
          songId,
          language: "original",
          syncMode: "word",
          alignmentSource: "lrclib_wordsync",
          lines: lrcHit.lines,
          plainLines: lrcHit.lines.map((l) => l.text),
          cached: false,
          generatedAt: new Date().toISOString(),
        };
        memoryWordCache.set(cacheKey, { payload, expiresAt: Date.now() + MEMORY_CACHE_TTL_MS });
        return payload;
      }

      if (lineSyncedLines.length === 0 && lrcHit.matched && lrcHit.hasLineSync && lrcHit.lines.length > 0) {
        // Project existing original lyrics & punctuation onto verified LRCLIB line timestamps
        lineSyncedLines = originalLyricsText
          ? projectWordSyncOntoOriginalLyrics(
              lrcHit.lines.map((l) => ({
                ...l,
                words: tokenizeLineWords(l.text, song.language || "en").map((t, wi) => ({
                  lineIndex: l.lineIndex,
                  wordIndex: wi,
                  text: t,
                  startTimeMs: l.startTimeMs,
                  endTimeMs: l.endTimeMs,
                })),
              })),
              originalLyricsText,
              song.language || "en"
            ).map((l) => ({ ...l, words: [] }))
          : lrcHit.lines;
      }
    }

    // 4c. Real Audio Forced Alignment (Whisper/ASR or MP3 acoustic vocal-onset DTW within line windows)
    const plainLines = cleanPlainLyrics(originalLyricsText);
    const forced = await generateAudioForcedAlignment({
      audioUrl: song?.audio_url,
      lineSyncedLines,
      plainLines,
      language: song?.language || "original",
    });

    if (forced && forced.lines.length > 0 && forced.lines.some((l) => l.words.length > 0)) {
      await persistWordTimingsToSupabase({
        songId,
        language: "original",
        lines: forced.lines,
        alignmentSource: forced.source,
      });
      const payload: WordSyncPayload = {
        songId,
        language: "original",
        syncMode: "word",
        alignmentSource: forced.source,
        lines: forced.lines,
        plainLines: forced.lines.map((l) => l.text),
        cached: false,
        generatedAt: new Date().toISOString(),
      };
      memoryWordCache.set(cacheKey, { payload, expiresAt: Date.now() + MEMORY_CACHE_TTL_MS });
      return payload;
    }

    // 4d. Honest Line-Synchronized Fallback (when word timestamps are unavailable)
    if (lineSyncedLines.length > 0) {
      const fallbackPayload: WordSyncPayload = {
        songId,
        language: "original",
        syncMode: "line",
        alignmentSource: "line_fallback",
        lines: lineSyncedLines.map((l) => ({ ...l, words: [] })),
        plainLines,
        cached: false,
        generatedAt: new Date().toISOString(),
      };
      memoryWordCache.set(cacheKey, {
        payload: fallbackPayload,
        expiresAt: Date.now() + 10 * 60 * 1000,
      });
      return fallbackPayload;
    }

    // 4e. Honest Plain-Text Fallback
    const plainPayload: WordSyncPayload = {
      songId,
      language: "original",
      syncMode: "plain",
      alignmentSource: "plain",
      lines: [],
      plainLines,
      cached: false,
      generatedAt: new Date().toISOString(),
    };
    memoryWordCache.set(cacheKey, {
      payload: plainPayload,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });
    return plainPayload;
  })();

  inFlightAlignments.set(cacheKey, work);
  try {
    return await work;
  } finally {
    inFlightAlignments.delete(cacheKey);
  }
}
