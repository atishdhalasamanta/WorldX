import {
  SUPPORTED_LANGUAGES,
  mergeProviderLanguages,
  normalizeLanguageCode,
  type LanguageOption,
} from "./languages";

export interface DiscoveredLanguagesResult {
  languages: LanguageOption[];
  source: "provider" | "fallback";
  cachedAt: number;
  total: number;
}

const PROVIDER_LANGS_URL = "https://translate.googleapis.com/translate_a/l?client=gtx";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

let cachedCatalog: DiscoveredLanguagesResult | null = null;
let inFlightDiscovery: Promise<DiscoveredLanguagesResult> | null = null;

/**
 * Retrieves the complete list of supported languages dynamically from the
 * configured neural translation provider, merged with curated TuneX metadata
 * (native scripts, regional categories, and search aliases).
 */
export async function getProviderSupportedLanguages(): Promise<DiscoveredLanguagesResult> {
  const now = Date.now();
  if (cachedCatalog && now - cachedCatalog.cachedAt < CACHE_TTL_MS) {
    return cachedCatalog;
  }

  if (inFlightDiscovery) {
    return inFlightDiscovery;
  }

  inFlightDiscovery = (async (): Promise<DiscoveredLanguagesResult> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      const res = await fetch(PROVIDER_LANGS_URL, {
        method: "GET",
        signal: controller.signal,
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`Provider language endpoint returned ${res.status}`);
      }

      const data = (await res.json()) as { tl?: Record<string, string> };
      if (!data?.tl || typeof data.tl !== "object" || Object.keys(data.tl).length === 0) {
        throw new Error("Invalid provider language payload");
      }

      const merged = mergeProviderLanguages(data.tl);
      const result: DiscoveredLanguagesResult = {
        languages: merged,
        source: "provider",
        cachedAt: Date.now(),
        total: merged.length,
      };
      cachedCatalog = result;
      return result;
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn(
        "[languageDiscovery] Using curated fallback catalog:",
        err instanceof Error ? err.message : String(err)
      );

      // If we had an older cached provider catalog, prefer it over curated fallback
      if (cachedCatalog) {
        return cachedCatalog;
      }

      const fallback = SUPPORTED_LANGUAGES.map((l) => ({ ...l }));
      return {
        languages: fallback,
        source: "fallback",
        cachedAt: Date.now(),
        total: fallback.length,
      };
    } finally {
      inFlightDiscovery = null;
    }
  })();

  return inFlightDiscovery;
}

/**
 * Resolves a language option against the live discovered catalog.
 */
export async function resolveLanguageFromCatalog(
  codeOrAlias: string | null | undefined
): Promise<LanguageOption | null> {
  if (!codeOrAlias) return null;
  const normalized = normalizeLanguageCode(codeOrAlias);
  if (normalized === "original") {
    return SUPPORTED_LANGUAGES[0];
  }
  const { languages } = await getProviderSupportedLanguages();
  return (
    languages.find((l) => l.code.toLowerCase() === normalized.toLowerCase()) ||
    null
  );
}
