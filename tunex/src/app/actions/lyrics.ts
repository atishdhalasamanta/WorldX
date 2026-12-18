"use server";

import { normalizeLanguageCode } from "@/lib/lyrics/languages";
import {
  getProviderSupportedLanguages,
  resolveLanguageFromCatalog,
} from "@/lib/lyrics/languageDiscovery";
import { executeLyricsTranslation, hashLyrics } from "@/lib/lyrics/translator";
import {
  getCachedLyricsTranslation,
  saveCachedLyricsTranslation,
} from "@/lib/lyrics/cache";
import { resolveWordSyncedLyrics } from "@/lib/lyrics/wordSyncService";
import type { WordSyncPayload } from "@/lib/lyrics/types";

export type LyricsTranslation = {
  id: string;
  song_id: string;
  source_language: string;
  target_language: string;
  original_lyrics_hash?: string | null;
  translated_lyrics: string;
  provider?: string | null;
  created_at: string;
  updated_at: string;
};

export async function getSupportedLanguages() {
  const catalog = await getProviderSupportedLanguages();
  return catalog.languages;
}

export async function getLyricsTranslation(
  songId: string,
  targetLanguage: string,
  originalLyrics?: string
): Promise<{ translation: LyricsTranslation | null; error: string | null }> {
  try {
    const normalizedTarget = normalizeLanguageCode(targetLanguage);

    if (normalizedTarget === "original") {
      return { translation: null, error: null };
    }

    const originalLyricsHash = originalLyrics?.trim()
      ? hashLyrics(originalLyrics)
      : undefined;

    const { translation, error } = await getCachedLyricsTranslation(
      songId,
      normalizedTarget,
      { originalLyrics, originalLyricsHash }
    );

    return {
      translation: (translation as LyricsTranslation | null) ?? null,
      error,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to load translation";
    console.error("[lyrics] getLyricsTranslation unexpected error:", msg);
    return { translation: null, error: msg };
  }
}

export async function translateLyrics(
  songId: string,
  targetLanguage: string,
  originalLyrics: string,
  sourceLanguage: string = "original",
  songLanguageHint?: string
): Promise<{ translation: LyricsTranslation | null; error: string | null }> {
  try {
    if (!originalLyrics?.trim()) {
      return { translation: null, error: "No lyrics available to translate" };
    }

    const normalizedTarget = normalizeLanguageCode(targetLanguage);
    const normalizedSource = normalizeLanguageCode(sourceLanguage);

    if (normalizedTarget === "original") {
      return { translation: null, error: null };
    }

    if (normalizedTarget === normalizedSource && normalizedSource !== "original" && normalizedSource !== "auto") {
      return { translation: null, error: "Source and target languages are the same" };
    }

    const resolvedLang = await resolveLanguageFromCatalog(normalizedTarget);
    if (!resolvedLang) {
      return {
        translation: null,
        error: `Language '${targetLanguage}' is not supported.`,
      };
    }

    const lyricsHash = hashLyrics(originalLyrics);

    // Check DB cache first (hash-validated)
    const existing = await getCachedLyricsTranslation(songId, normalizedTarget, {
      originalLyrics,
      originalLyricsHash: lyricsHash,
    });
    if (existing.translation?.translated_lyrics) {
      return { translation: existing.translation as LyricsTranslation, error: null };
    }

    // Execute translation via our hybrid chunked engine
    const result = await executeLyricsTranslation({
      songId,
      targetLanguage: normalizedTarget,
      originalLyrics,
      sourceLanguage: normalizedSource,
      songLanguageHint,
    });

    if (!result.translatedLyrics?.trim()) {
      return { translation: null, error: "Translation returned an empty result" };
    }

    const saved = await saveCachedLyricsTranslation({
      songId,
      sourceLanguage: result.detectedSource || normalizedSource || "auto",
      targetLanguage: normalizedTarget,
      originalLyricsHash: result.originalLyricsHash,
      translatedLyrics: result.translatedLyrics,
      provider: result.provider,
    });

    if (saved) {
      return { translation: saved as LyricsTranslation, error: null };
    }

    const nowIso = new Date().toISOString();
    return {
      translation: {
        id: "mem_" + Date.now(),
        song_id: songId,
        source_language: result.detectedSource || normalizedSource || "auto",
        target_language: normalizedTarget,
        original_lyrics_hash: result.originalLyricsHash,
        translated_lyrics: result.translatedLyrics,
        provider: result.provider,
        created_at: nowIso,
        updated_at: nowIso,
      },
      error: null,
    };
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error
        ? err.message
        : "Translation service encountered an error. Please try again.";
    console.error("[lyrics] translateLyrics failed:", errorMsg);
    return { translation: null, error: errorMsg };
  }
}

export async function getWordSyncedLyrics(
  songId: string,
  language: string = "original",
  options?: { forceRefresh?: boolean; adHocLyrics?: string; romanizedLyrics?: string }
): Promise<{ data: WordSyncPayload | null; error: string | null }> {
  try {
    const data = await resolveWordSyncedLyrics({
      songId,
      language,
      forceRefresh: options?.forceRefresh,
      adHocLyrics: options?.adHocLyrics,
      romanizedLyrics: options?.romanizedLyrics,
    });
    return { data, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to resolve word-synced lyrics";
    console.error("[lyrics] getWordSyncedLyrics error:", msg);
    return { data: null, error: msg };
  }
}
