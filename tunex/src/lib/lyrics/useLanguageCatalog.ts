"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  SUPPORTED_LANGUAGES,
  normalizeLanguageCode,
  type LanguageOption,
} from "./languages";

// ---------------------------------------------------------------------------
// Dynamic Language Catalog (Client-side session cache from /api/lyrics/languages)
// ---------------------------------------------------------------------------

const INITIAL_LANGUAGES: LanguageOption[] = SUPPORTED_LANGUAGES.filter(
  (l) => l.code !== "original"
).map((l) => ({ ...l }));

let cachedDynamicLanguages: LanguageOption[] | null = null;
let catalogSource: "provider" | "fallback" = "fallback";
let catalogFetchPromise: Promise<LanguageOption[]> | null = null;

async function fetchDynamicCatalog(): Promise<LanguageOption[]> {
  if (cachedDynamicLanguages) return cachedDynamicLanguages;
  if (catalogFetchPromise) return catalogFetchPromise;

  catalogFetchPromise = (async () => {
    try {
      const res = await fetch("/api/lyrics/languages", { method: "GET" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        languages?: LanguageOption[];
        source?: "provider" | "fallback";
      };
      if (Array.isArray(data.languages) && data.languages.length > 0) {
        cachedDynamicLanguages = data.languages;
        catalogSource = data.source || "provider";
        return cachedDynamicLanguages;
      }
    } catch {
      // Keep fallback catalog silently
    } finally {
      catalogFetchPromise = null;
    }
    return INITIAL_LANGUAGES;
  })();

  return catalogFetchPromise;
}

export function useLanguageCatalog() {
  const [languages, setLanguages] = useState<LanguageOption[]>(
    () => cachedDynamicLanguages || INITIAL_LANGUAGES
  );
  const [source, setSource] = useState<"provider" | "fallback">(catalogSource);
  const [loading, setLoading] = useState(!cachedDynamicLanguages);

  useEffect(() => {
    if (cachedDynamicLanguages) return;
    let active = true;

    void fetchDynamicCatalog().then((list) => {
      if (!active) return;
      setLanguages(list);
      setSource(catalogSource);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  return { languages, source, loading };
}

// ---------------------------------------------------------------------------
// Recently Used Translation Languages (Persisted in localStorage)
// ---------------------------------------------------------------------------

const RECENT_STORAGE_KEY = "tunex-recent-translation-languages-v1";
const MAX_RECENT_LANGUAGES = 6;
const EMPTY_RECENTS: string[] = [];

let cachedRecentRaw: string | null = null;
let cachedRecentList: string[] = EMPTY_RECENTS;
const recentListeners = new Set<() => void>();

function readRecentsSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_RECENTS;
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (raw === cachedRecentRaw) return cachedRecentList;
    cachedRecentRaw = raw;
    if (!raw) {
      cachedRecentList = EMPTY_RECENTS;
    } else {
      const parsed = JSON.parse(raw);
      cachedRecentList = Array.isArray(parsed)
        ? parsed.filter((c): c is string => typeof c === "string" && c !== "original")
        : EMPTY_RECENTS;
    }
  } catch {
    cachedRecentList = EMPTY_RECENTS;
  }
  return cachedRecentList;
}

function getRecentsServerSnapshot(): string[] {
  return EMPTY_RECENTS;
}

function subscribeRecents(cb: () => void) {
  recentListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === RECENT_STORAGE_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    recentListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function recordRecentLanguage(code: string): void {
  if (typeof window === "undefined") return;
  const normalized = normalizeLanguageCode(code);
  if (!normalized || normalized === "original" || normalized === "auto") return;

  try {
    const current = readRecentsSnapshot();
    const next = [
      normalized,
      ...current.filter((c) => c.toLowerCase() !== normalized.toLowerCase()),
    ].slice(0, MAX_RECENT_LANGUAGES);
    const raw = JSON.stringify(next);
    cachedRecentRaw = raw;
    cachedRecentList = next;
    window.localStorage.setItem(RECENT_STORAGE_KEY, raw);
    recentListeners.forEach((fn) => fn());
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function useRecentLanguages(): string[] {
  return useSyncExternalStore(
    subscribeRecents,
    readRecentsSnapshot,
    getRecentsServerSnapshot
  );
}
