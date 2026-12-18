import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { executeLyricsTranslation, hashLyrics } from "@/lib/lyrics/translator";
import { normalizeLanguageCode } from "@/lib/lyrics/languages";
import { resolveLanguageFromCatalog } from "@/lib/lyrics/languageDiscovery";
import {
  getCachedLyricsTranslation,
  isValidUuid,
  saveCachedLyricsTranslation,
} from "@/lib/lyrics/cache";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth().catch(() => ({ userId: null }));
    const rateKey = `lyrics-translate:${userId || req.headers.get("x-forwarded-for") || "anon"}`;
    const rl = rateLimit(rateKey, 30, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: "Too many translation requests. Please wait a moment and try again.",
          code: "RATE_LIMITED",
        },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    let body: {
      songId?: string;
      targetLanguage?: string;
      originalLyrics?: string;
      sourceLanguage?: string;
      songLanguageHint?: string;
      forceRefresh?: boolean;
    };

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body", code: "INVALID_JSON" },
        { status: 400 }
      );
    }

    const {
      songId,
      targetLanguage,
      sourceLanguage = "original",
      forceRefresh = false,
    } = body;
    let { originalLyrics, songLanguageHint } = body;

    if (!targetLanguage || typeof targetLanguage !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid targetLanguage", code: "MISSING_TARGET_LANGUAGE" },
        { status: 400 }
      );
    }

    const normalizedTarget = normalizeLanguageCode(targetLanguage);
    const resolvedLang = await resolveLanguageFromCatalog(normalizedTarget);

    if (!resolvedLang && normalizedTarget !== "original") {
      return NextResponse.json(
        {
          error: `Language '${targetLanguage}' is not supported by the translation provider`,
          code: "UNSUPPORTED_LANGUAGE",
        },
        { status: 400 }
      );
    }

    // Fetch song lyrics and language metadata from Supabase when needed
    if (songId && isValidUuid(songId) && (!originalLyrics?.trim() || !songLanguageHint)) {
      const { data: song, error: songErr } = await supabaseAdmin
        .from("songs")
        .select("lyrics, language")
        .eq("id", songId)
        .maybeSingle();

      if (!songErr && song) {
        if (!originalLyrics?.trim()) {
          originalLyrics = song.lyrics || "";
        }
        if (!songLanguageHint && song.language) {
          songLanguageHint = song.language;
        }
      } else if (!originalLyrics?.trim()) {
        return NextResponse.json(
          { error: "Song not found or database error", code: "SONG_NOT_FOUND" },
          { status: 404 }
        );
      }
    }

    if (!originalLyrics || !originalLyrics.trim()) {
      return NextResponse.json(
        { error: "No lyrics available to translate", code: "NO_LYRICS" },
        { status: 400 }
      );
    }

    if (originalLyrics.length > 50000) {
      return NextResponse.json(
        { error: "Lyrics exceed maximum allowable size (50KB)", code: "PAYLOAD_TOO_LARGE" },
        { status: 413 }
      );
    }

    if (normalizedTarget === "original") {
      return NextResponse.json(
        {
          translation: {
            id: "original",
            song_id: songId || "adhoc",
            source_language: "original",
            target_language: "original",
            translated_lyrics: originalLyrics,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          cached: true,
          provider: "original",
        },
        { status: 200 }
      );
    }

    const lyricsHash = hashLyrics(originalLyrics);

    // 1. Check Supabase cache (validating lyrics hash & line completeness)
    if (songId && !forceRefresh) {
      const { translation: cached } = await getCachedLyricsTranslation(
        songId,
        normalizedTarget,
        { originalLyrics, originalLyricsHash: lyricsHash }
      );

      if (cached?.translated_lyrics) {
        return NextResponse.json(
          {
            translation: cached,
            cached: true,
            provider: cached.provider || "cache",
            originalLyricsHash: lyricsHash,
          },
          { status: 200 }
        );
      }
    }

    // 2. Execute chunked AI/NMT translation
    const result = await executeLyricsTranslation({
      songId,
      originalLyrics,
      sourceLanguage,
      targetLanguage: normalizedTarget,
      songLanguageHint,
    });

    if (!result.translatedLyrics?.trim()) {
      return NextResponse.json(
        { error: "Translation returned an empty result", code: "EMPTY_TRANSLATION" },
        { status: 502 }
      );
    }

    // 3. Persist in Supabase cache (deduplicated)
    let savedRecord = null;
    if (songId) {
      savedRecord = await saveCachedLyricsTranslation({
        songId,
        sourceLanguage: result.detectedSource || sourceLanguage || "auto",
        targetLanguage: normalizedTarget,
        originalLyricsHash: result.originalLyricsHash,
        translatedLyrics: result.translatedLyrics,
        provider: result.provider,
      });
    }

    const nowIso = new Date().toISOString();
    const payload = savedRecord || {
      id: "adhoc",
      song_id: songId || "adhoc",
      source_language: result.detectedSource || sourceLanguage || "auto",
      target_language: normalizedTarget,
      original_lyrics_hash: result.originalLyricsHash,
      translated_lyrics: result.translatedLyrics,
      provider: result.provider,
      created_at: nowIso,
      updated_at: nowIso,
    };

    return NextResponse.json(
      {
        translation: payload,
        cached: false,
        provider: result.provider,
        originalLyricsHash: result.originalLyricsHash,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Translation service unavailable";
    const isRateLimit = /rate limit|429/i.test(errorMsg);
    console.error("[api/lyrics/translate] Error:", errorMsg);

    return NextResponse.json(
      {
        error: errorMsg,
        code: isRateLimit ? "RATE_LIMITED" : "TRANSLATION_FAILED",
      },
      { status: isRateLimit ? 429 : 500 }
    );
  }
}
