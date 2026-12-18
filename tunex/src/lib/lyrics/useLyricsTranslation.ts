"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { normalizeLanguageCode, formatLanguageDisplay } from "./languages";
import { recordRecentLanguage, useLanguageCatalog } from "./useLanguageCatalog";

export type TranslationStatus = "idle" | "loading" | "success" | "error";

interface ClientCacheEntry {
  translatedLyrics: string;
  detectedSource: string;
  provider: string;
}

// Client-side session cache keyed by `${songId}:${targetLang}:${lyricsSignature}`
const clientTranslationCache = new Map<string, ClientCacheEntry>();

/**
 * Fast, deterministic FNV-1a signature for client cache invalidation when lyrics edit.
 */
function computeLyricsSignature(lyrics: string): string {
  const normalized = lyrics.replace(/\r\n/g, "\n").trim();
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${normalized.length}:${(hash >>> 0).toString(16)}`;
}

export interface UseLyricsTranslationOptions {
  songId: string;
  originalLyrics?: string | null;
  songLanguageHint?: string | null;
  targetLanguage: string;
  enabled: boolean;
  onSuccess?: (info: {
    targetLanguage: string;
    displayLabel: string;
    cached: boolean;
    provider: string;
  }) => void;
  onError?: (errorMessage: string) => void;
}

export interface UseLyricsTranslationResult {
  status: TranslationStatus;
  translatedLyrics: string | null;
  detectedSource: string | null;
  provider: string | null;
  cached: boolean;
  progress: number;
  statusMessage: string;
  error: string | null;
  retry: () => void;
}

export function useLyricsTranslation({
  songId,
  originalLyrics,
  songLanguageHint,
  targetLanguage,
  enabled,
  onSuccess,
  onError,
}: UseLyricsTranslationOptions): UseLyricsTranslationResult {
  const { languages } = useLanguageCatalog();
  const normalizedTarget = normalizeLanguageCode(targetLanguage);
  const trimmedLyrics = useMemo(() => originalLyrics?.trim() || "", [originalLyrics]);

  const cacheKey = useMemo(() => {
    if (!trimmedLyrics || normalizedTarget === "original") return "";
    return `${songId}:${normalizedTarget}:${computeLyricsSignature(trimmedLyrics)}`;
  }, [songId, normalizedTarget, trimmedLyrics]);

  // Store callbacks in refs to avoid re-running fetch effects on callback identity change
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);

  const [state, setState] = useState<{
    key: string;
    status: TranslationStatus;
    translatedLyrics: string | null;
    detectedSource: string | null;
    provider: string | null;
    cached: boolean;
    progress: number;
    statusMessage: string;
    error: string | null;
  }>({
    key: "",
    status: "idle",
    translatedLyrics: null,
    detectedSource: null,
    provider: null,
    cached: false,
    progress: 0,
    statusMessage: "",
    error: null,
  });

  const [reloadNonce, setReloadNonce] = useState(0);

  const retry = useCallback(() => {
    if (cacheKey) {
      clientTranslationCache.delete(cacheKey);
    }
    setReloadNonce((n) => n + 1);
  }, [cacheKey]);

  useEffect(() => {
    if (!enabled || !trimmedLyrics || normalizedTarget === "original") {
      return;
    }

    // Immediate client cache hit — derived return below serves it synchronously
    const cachedHit = clientTranslationCache.get(cacheKey);
    if (cachedHit && reloadNonce === 0) {
      recordRecentLanguage(normalizedTarget);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    const displayLabel = formatLanguageDisplay(normalizedTarget, languages);

    const startTimer = setTimeout(() => {
      if (!cancelled) {
        setState({
          key: cacheKey,
          status: "loading",
          translatedLyrics: null,
          detectedSource: null,
          provider: null,
          cached: false,
          progress: 25,
          statusMessage: `Checking cache for ${displayLabel}...`,
          error: null,
        });
      }
    }, 0);

    const progressTimer = setTimeout(() => {
      if (!cancelled) {
        setState((prev) =>
          prev.key === cacheKey && prev.status === "loading"
            ? {
                ...prev,
                progress: 60,
                statusMessage: `Translating lyrics into ${displayLabel}...`,
              }
            : prev
        );
      }
    }, 350);

    const slowTimer = setTimeout(() => {
      if (!cancelled) {
        setState((prev) =>
          prev.key === cacheKey && prev.status === "loading"
            ? {
                ...prev,
                progress: 85,
                statusMessage: `Aligning lines & timestamps for ${displayLabel}...`,
              }
            : prev
        );
      }
    }, 2200);

    (async () => {
      try {
        const res = await fetch("/api/lyrics/translate", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            songId: String(songId),
            targetLanguage: normalizedTarget,
            originalLyrics: trimmedLyrics,
            songLanguageHint: songLanguageHint || undefined,
            forceRefresh: reloadNonce > 0,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (!res.ok) {
          throw new Error(data.error || `Translation failed (HTTP ${res.status})`);
        }

        const translatedText = data?.translation?.translated_lyrics;
        if (typeof translatedText !== "string" || !translatedText.trim()) {
          throw new Error("Translation service returned empty lyrics");
        }

        const detectedSource = data?.translation?.source_language || "auto";
        const provider = data?.provider || data?.translation?.provider || "ai";
        const wasCached = Boolean(data?.cached);

        clientTranslationCache.set(cacheKey, {
          translatedLyrics: translatedText,
          detectedSource,
          provider,
        });
        recordRecentLanguage(normalizedTarget);

        setState({
          key: cacheKey,
          status: "success",
          translatedLyrics: translatedText,
          detectedSource,
          provider,
          cached: wasCached,
          progress: 100,
          statusMessage: `Ready in ${displayLabel}`,
          error: null,
        });

        if (!wasCached) {
          onSuccessRef.current?.({
            targetLanguage: normalizedTarget,
            displayLabel,
            cached: wasCached,
            provider,
          });
        }
      } catch (err: unknown) {
        if (cancelled || (err instanceof DOMException && err.name === "AbortError")) {
          return;
        }
        const msg =
          err instanceof Error ? err.message : "Translation service unavailable";
        setState({
          key: cacheKey,
          status: "error",
          translatedLyrics: null,
          detectedSource: null,
          provider: null,
          cached: false,
          progress: 0,
          statusMessage: "",
          error: msg,
        });
        onErrorRef.current?.(msg);
      } finally {
        clearTimeout(startTimer);
        clearTimeout(progressTimer);
        clearTimeout(slowTimer);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(startTimer);
      clearTimeout(progressTimer);
      clearTimeout(slowTimer);
      controller.abort();
    };
  }, [enabled, cacheKey, songId, normalizedTarget, trimmedLyrics, songLanguageHint, reloadNonce, languages]);

  // Strict stale-state guard: if active key does not match state.key, never expose stale lyrics!
  if (!enabled || !trimmedLyrics || normalizedTarget === "original") {
    return {
      status: "idle",
      translatedLyrics: null,
      detectedSource: null,
      provider: null,
      cached: false,
      progress: 0,
      statusMessage: "",
      error: null,
      retry,
    };
  }

  if (state.key !== cacheKey) {
    const quickCache = clientTranslationCache.get(cacheKey);
    if (quickCache) {
      return {
        status: "success",
        translatedLyrics: quickCache.translatedLyrics,
        detectedSource: quickCache.detectedSource,
        provider: quickCache.provider,
        cached: true,
        progress: 100,
        statusMessage: `Ready in ${formatLanguageDisplay(normalizedTarget, languages)}`,
        error: null,
        retry,
      };
    }
    return {
      status: "loading",
      translatedLyrics: null,
      detectedSource: null,
      provider: null,
      cached: false,
      progress: 15,
      statusMessage: `Preparing ${formatLanguageDisplay(normalizedTarget, languages)} translation...`,
      error: null,
      retry,
    };
  }

  return {
    status: state.status,
    translatedLyrics: state.translatedLyrics,
    detectedSource: state.detectedSource,
    provider: state.provider,
    cached: state.cached,
    progress: state.progress,
    statusMessage: state.statusMessage,
    error: state.error,
    retry,
  };
}
