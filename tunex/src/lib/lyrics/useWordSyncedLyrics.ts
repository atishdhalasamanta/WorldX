"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { normalizeLanguageCode } from "./languages";
import {
  cleanPlainLyrics,
  hasEnhancedWordTags,
  parseEnhancedLrc,
  parseLrcDetailed,
} from "./parseLrc";
import type { KaraokeLine, LyricsSyncMode, WordAlignmentSource, WordSyncPayload } from "./types";

const clientWordSyncCache = new Map<string, WordSyncPayload>();
const clientInFlight = new Map<string, Promise<WordSyncPayload | null>>();

export interface UseWordSyncedLyricsOptions {
  songId: string;
  originalLyrics?: string | null;
  romanizedLyrics?: string | null;
  translatedLyrics?: string | null;
  version: "original" | "romanized" | "translation";
  targetLanguage?: string;
  enabled?: boolean;
}

export interface UseWordSyncedLyricsResult {
  lines: KaraokeLine[];
  plainLines: string[];
  syncMode: LyricsSyncMode;
  alignmentSource: WordAlignmentSource;
  isLoading: boolean;
  isWordSynced: boolean;
  refresh: () => void;
}

export function useWordSyncedLyrics({
  songId,
  originalLyrics,
  romanizedLyrics,
  translatedLyrics,
  version,
  targetLanguage = "original",
  enabled = true,
}: UseWordSyncedLyricsOptions): UseWordSyncedLyricsResult {
  const effectiveLanguage = useMemo(() => {
    if (version === "romanized") return "romanized";
    if (version === "translation") return normalizeLanguageCode(targetLanguage);
    return "original";
  }, [version, targetLanguage]);

  const rawText = useMemo(() => {
    if (version === "romanized") return romanizedLyrics?.trim() || "";
    if (version === "translation") return translatedLyrics?.trim() || "";
    return originalLyrics?.trim() || "";
  }, [version, originalLyrics, romanizedLyrics, translatedLyrics]);

  // Synchronous immediate parse for zero-delay display while word alignment loads in background
  const instantLocal = useMemo(() => {
    if (!rawText) {
      return {
        lines: [] as KaraokeLine[],
        plainLines: [] as string[],
        syncMode: "plain" as LyricsSyncMode,
        alignmentSource: "plain" as WordAlignmentSource,
      };
    }

    if (hasEnhancedWordTags(rawText)) {
      const enh = parseEnhancedLrc(rawText, { language: effectiveLanguage });
      if (enh.hasWordTimestamps && enh.lines.length > 0) {
        return {
          lines: enh.lines,
          plainLines: enh.plainLines,
          syncMode: "word" as LyricsSyncMode,
          alignmentSource: "enhanced_lrc" as WordAlignmentSource,
        };
      }
    }

    const lrc = parseLrcDetailed(rawText);
    if (lrc.hasTimestamps && lrc.lines.length > 0) {
      const lines: KaraokeLine[] = lrc.lines.map((l, idx) => ({
        id: l.id || `local-lrc-${idx}`,
        lineIndex: idx,
        text: l.text,
        startTimeMs: Math.round(l.time * 1000),
        endTimeMs: Math.round((l.endTime ?? l.time + 4) * 1000),
        isInstrumental: l.isInstrumental,
        words: [],
      }));
      return {
        lines,
        plainLines: lrc.plainLines,
        syncMode: "line" as LyricsSyncMode,
        alignmentSource: "line_fallback" as WordAlignmentSource,
      };
    }

    return {
      lines: [] as KaraokeLine[],
      plainLines: cleanPlainLyrics(rawText),
      syncMode: "plain" as LyricsSyncMode,
      alignmentSource: "plain" as WordAlignmentSource,
    };
  }, [rawText, effectiveLanguage]);

  const cacheKey = useMemo(() => {
    if (!songId) return "";
    return `${songId}:${effectiveLanguage}:${rawText.length}`;
  }, [songId, effectiveLanguage, rawText.length]);

  const [remoteState, setRemoteState] = useState<{
    key: string;
    nonce: number;
    payload: WordSyncPayload | null;
  }>({ key: "", nonce: -1, payload: null });

  const [refreshNonce, setRefreshNonce] = useState(0);

  const refresh = useCallback(() => {
    if (cacheKey) clientWordSyncCache.delete(cacheKey);
    setRefreshNonce((n) => n + 1);
  }, [cacheKey]);

  const shouldFetchRemote =
    enabled &&
    Boolean(songId) &&
    !(version === "translation" && !translatedLyrics?.trim()) &&
    version !== "romanized" &&
    !(instantLocal.syncMode === "word" && refreshNonce === 0);

  const cachedRemote =
    refreshNonce === 0 && cacheKey ? clientWordSyncCache.get(cacheKey) ?? null : null;

  useEffect(() => {
    if (!shouldFetchRemote || cachedRemote) return;

    let cancelled = false;
    const flightKey = `${cacheKey}:${refreshNonce}`;
    let flight = clientInFlight.get(flightKey);
    if (!flight) {
      flight = (async () => {
        try {
          const url = `/api/lyrics/word-sync?songId=${encodeURIComponent(songId)}&language=${encodeURIComponent(effectiveLanguage)}${refreshNonce > 0 ? "&refresh=true" : ""}`;
          const res = await fetch(url);
          if (!res.ok) return null;
          const data = (await res.json()) as WordSyncPayload;
          if (data && Array.isArray(data.lines)) {
            clientWordSyncCache.set(cacheKey, data);
            return data;
          }
          return null;
        } catch {
          return null;
        } finally {
          clientInFlight.delete(flightKey);
        }
      })();
      clientInFlight.set(flightKey, flight);
    }

    void flight.then((data) => {
      if (cancelled) return;
      setRemoteState({ key: cacheKey, nonce: refreshNonce, payload: data });
    });

    return () => {
      cancelled = true;
    };
  }, [
    shouldFetchRemote,
    cachedRemote,
    songId,
    effectiveLanguage,
    cacheKey,
    refreshNonce,
  ]);

  const activeRemote =
    cachedRemote ??
    (remoteState.key === cacheKey && remoteState.nonce === refreshNonce
      ? remoteState.payload
      : null);
  const isLoading =
    shouldFetchRemote &&
    !cachedRemote &&
    !(remoteState.key === cacheKey && remoteState.nonce === refreshNonce);

  if (activeRemote && activeRemote.syncMode === "word" && activeRemote.lines.length > 0) {
    return {
      lines: activeRemote.lines,
      plainLines: activeRemote.plainLines,
      syncMode: "word",
      alignmentSource: activeRemote.alignmentSource,
      isLoading,
      isWordSynced: true,
      refresh,
    };
  }

  if (
    activeRemote &&
    activeRemote.syncMode === "line" &&
    activeRemote.lines.length > 0 &&
    instantLocal.syncMode !== "word"
  ) {
    return {
      lines: activeRemote.lines,
      plainLines: activeRemote.plainLines,
      syncMode: "line",
      alignmentSource: activeRemote.alignmentSource,
      isLoading,
      isWordSynced: false,
      refresh,
    };
  }

  return {
    lines: instantLocal.lines,
    plainLines: instantLocal.plainLines,
    syncMode: instantLocal.syncMode,
    alignmentSource: instantLocal.alignmentSource,
    isLoading,
    isWordSynced: instantLocal.syncMode === "word",
    refresh,
  };
}
