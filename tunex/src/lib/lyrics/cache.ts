import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalizeLanguageCode } from "./languages";

export interface CachedLyricsTranslationRecord {
  id: string;
  song_id: string;
  source_language: string;
  target_language: string;
  original_lyrics_hash?: string | null;
  translated_lyrics: string;
  provider?: string | null;
  created_at: string;
  updated_at: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string | null | undefined): id is string {
  return Boolean(id && UUID_REGEX.test(id.trim()));
}

/**
 * Verifies cached translation isn't severely truncated compared to original lyrics.
 */
function isReasonableLineRatio(
  originalLyrics: string | undefined,
  translatedLyrics: string
): boolean {
  if (!originalLyrics?.trim()) return Boolean(translatedLyrics.trim());
  const origLines = originalLyrics
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0).length;
  const transLines = translatedLyrics
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0).length;

  if (origLines >= 6 && transLines < Math.max(2, Math.floor(origLines * 0.5))) {
    return false;
  }
  return true;
}

/**
 * Fetches a valid cached translation from Supabase.
 * Validates original_lyrics_hash (when column exists) and line completeness.
 */
export async function getCachedLyricsTranslation(
  songId: string,
  targetLanguage: string,
  options?: { originalLyrics?: string; originalLyricsHash?: string }
): Promise<{ translation: CachedLyricsTranslationRecord | null; error: string | null }> {
  if (!isValidUuid(songId)) {
    return { translation: null, error: null };
  }

  const normalizedTarget = normalizeLanguageCode(targetLanguage);
  if (normalizedTarget === "original") {
    return { translation: null, error: null };
  }

  const { data, error } = await supabaseAdmin
    .from("song_lyrics_translations")
    .select("*")
    .eq("song_id", songId)
    .eq("target_language", normalizedTarget)
    .order("updated_at", { ascending: false })
    .limit(1);

  if (error) {
    console.error("[lyrics/cache] DB read error:", error.message);
    return { translation: null, error: "Failed to load cached translation" };
  }

  const row = (data?.[0] as CachedLyricsTranslationRecord | undefined) ?? null;
  if (!row || !row.translated_lyrics?.trim()) {
    return { translation: null, error: null };
  }

  // If hash column exists and differs from current lyrics hash, treat as stale
  if (
    options?.originalLyricsHash &&
    row.original_lyrics_hash &&
    row.original_lyrics_hash !== options.originalLyricsHash
  ) {
    return { translation: null, error: null };
  }

  // Guard against truncated legacy cache rows
  if (!isReasonableLineRatio(options?.originalLyrics, row.translated_lyrics)) {
    return { translation: null, error: null };
  }

  return { translation: row, error: null };
}

/**
 * Saves or updates a translation in Supabase without creating duplicate rows
 * for the same (song_id, target_language).
 * Gracefully degrades if optional migration columns (original_lyrics_hash, provider)
 * are not yet present in the remote database.
 */
export async function saveCachedLyricsTranslation(params: {
  songId: string;
  sourceLanguage: string;
  targetLanguage: string;
  originalLyricsHash: string;
  translatedLyrics: string;
  provider: string;
}): Promise<CachedLyricsTranslationRecord | null> {
  if (!isValidUuid(params.songId)) {
    return null;
  }

  const normalizedTarget = normalizeLanguageCode(params.targetLanguage);
  const normalizedSource = normalizeLanguageCode(params.sourceLanguage) || "auto";
  const nowIso = new Date().toISOString();

  // Check if a record already exists for (song_id, target_language) to prevent duplicates
  const { data: existingRows } = await supabaseAdmin
    .from("song_lyrics_translations")
    .select("id")
    .eq("song_id", params.songId)
    .eq("target_language", normalizedTarget)
    .order("updated_at", { ascending: false });

  const existingId = existingRows?.[0]?.id as string | undefined;

  const fullPayload = {
    song_id: params.songId,
    source_language: normalizedSource,
    target_language: normalizedTarget,
    original_lyrics_hash: params.originalLyricsHash,
    translated_lyrics: params.translatedLyrics,
    provider: params.provider,
    updated_at: nowIso,
  };

  const legacyPayload = {
    song_id: params.songId,
    source_language: normalizedSource,
    target_language: normalizedTarget,
    translated_lyrics: params.translatedLyrics,
    updated_at: nowIso,
  };

  const writeRecord = async (
    payload: Record<string, unknown>
  ): Promise<{ data: CachedLyricsTranslationRecord | null; errorMsg: string | null }> => {
    if (existingId) {
      const { data, error } = await supabaseAdmin
        .from("song_lyrics_translations")
        .update(payload)
        .eq("id", existingId)
        .select("*")
        .single();
      return {
        data: (data as CachedLyricsTranslationRecord | null) ?? null,
        errorMsg: error?.message ?? null,
      };
    }

    const { data, error } = await supabaseAdmin
      .from("song_lyrics_translations")
      .insert(payload)
      .select("*")
      .single();

    return {
      data: (data as CachedLyricsTranslationRecord | null) ?? null,
      errorMsg: error?.message ?? null,
    };
  };

  let res = await writeRecord(fullPayload);
  if (
    res.errorMsg &&
    /original_lyrics_hash|provider|column .* does not exist|schema cache/i.test(res.errorMsg)
  ) {
    res = await writeRecord(legacyPayload);
  }

  if (res.errorMsg) {
    console.warn("[lyrics/cache] Could not persist translation:", res.errorMsg);
    return null;
  }

  // Clean up any stale extra duplicate rows for the same (song_id, target_language)
  if (existingRows && existingRows.length > 1 && res.data?.id) {
    const extraIds = existingRows
      .map((r) => r.id as string)
      .filter((id) => id !== res.data!.id);
    if (extraIds.length > 0) {
      await supabaseAdmin
        .from("song_lyrics_translations")
        .delete()
        .in("id", extraIds);
    }
  }

  return res.data;
}
