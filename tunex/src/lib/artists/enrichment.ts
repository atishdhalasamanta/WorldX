import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalizeArtistName } from "./normalization";
import {
  type ImageSlot,
  dHashHammingDistance,
  doesImageFitSlot,
  fetchAndProbeImage,
  fetchCloudinaryDHash,
  uploadImageUrlToCloudinaryUnsigned,
} from "./image-audit";
import { discoverImageCandidatesForArtist } from "./image-discovery";
import {
  type ArtistDetectionSettings,
  getArtistDetectionSettings,
} from "./detection-settings";
import {
  type DetectableFieldName,
  DETECTABLE_FIELD_NAMES,
  areArtistImagesDistinct,
  getMissingArtistFields,
  getRepairableImageFields,
  hasSameUnderlyingImageAsset,
  isFieldValueMissing,
  isLikelyFanOrUnofficialUrl,
  isSafePublicWebsiteUrl,
  isValidImageCandidateUrl,
  isVerifiedMusicWikipediaExtract,
  normalizeAndValidatePlatformUrl,
} from "./enrichment-validators";

const USER_AGENT = "TuneXMusicPlatform/2.0 (https://tunex.app; admin@tunex.app)";
const DEFAULT_TIMEOUT_MS = 8500;

export interface DetectedFieldCandidate {
  field_name: DetectableFieldName;
  detected_value: string;
  detected_payload: Record<string, unknown>;
  source: string;
  source_url: string | null;
  confidence: number;
  status: "found" | "needs_review";
  match_reason: string;
}

export interface ArtistDetectionOutcome {
  artistId: string;
  artistName: string;
  status: "found" | "needs_review" | "no_new_data" | "skipped_complete" | "failed";
  missingFields: DetectableFieldName[];
  candidates: DetectedFieldCandidate[];
  providerErrors: Array<{ provider: string; error: string }>;
  discoveredExternalIds: Record<string, string>;
  error?: string;
}

export interface EnrichmentResult {
  artistId: string;
  status: "enriched" | "partial" | "failed" | "skipped";
  updatedFields: string[];
  sources: string[];
  error?: string;
}

// -----------------------------------------------------------------------------
// Polite Per-Host Rate Limiter + Exponential Backoff Retries
// -----------------------------------------------------------------------------

const HOST_MIN_INTERVAL_MS: Record<string, number> = {
  "musicbrainz.org": 1150,
  "www.wikidata.org": 250,
  "en.wikipedia.org": 250,
  "commons.wikimedia.org": 250,
  "api.deezer.com": 250,
};

const hostLastRequestAt = new Map<string, number>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHostSlot(url: string): Promise<void> {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return;
  }
  const minGap = HOST_MIN_INTERVAL_MS[host] ?? 200;
  const last = hostLastRequestAt.get(host) ?? 0;
  const waitMs = last + minGap - Date.now();
  if (waitMs > 0) {
    await sleep(waitMs);
  }
  hostLastRequestAt.set(host, Date.now());
}

type FetchResult<T> =
  | { ok: true; data: T }
  | { ok: false; transient: boolean; status?: number; error: string };

async function fetchJsonWithRetry<T>(
  url: string,
  options: { timeoutMs?: number; retries?: number; accept?: string } = {},
): Promise<FetchResult<T>> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = options.retries ?? 3;
  const accept = options.accept ?? "application/json";

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    await waitForHostSlot(url);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: accept,
        },
        signal: controller.signal,
        cache: "no-store",
      });

      clearTimeout(timer);

      if (res.ok) {
        try {
          const json = (await res.json()) as T;
          return { ok: true, data: json };
        } catch (parseErr) {
          return {
            ok: false,
            transient: false,
            status: res.status,
            error: `Invalid JSON from ${new URL(url).hostname}: ${parseErr instanceof Error ? parseErr.message : "parse error"}`,
          };
        }
      }

      const isTransient = res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504;
      if (isTransient && attempt < maxRetries) {
        const retryAfterRaw = res.headers.get("retry-after");
        const retryAfterSec = retryAfterRaw ? Number(retryAfterRaw) : NaN;
        const backoffMs =
          Number.isFinite(retryAfterSec) && retryAfterSec > 0
            ? Math.min(retryAfterSec * 1000, 3500)
            : Math.min(900 * Math.pow(2, attempt) + Math.floor(Math.random() * 250), 3500);
        await sleep(backoffMs);
        continue;
      }

      return {
        ok: false,
        transient: isTransient,
        status: res.status,
        error: `HTTP ${res.status} from ${new URL(url).hostname}`,
      };
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === "AbortError";
      const message = isAbort
        ? `Request timeout (${timeoutMs}ms) to ${new URL(url).hostname}`
        : err instanceof Error
          ? err.message
          : "Network error";

      if (attempt < maxRetries) {
        await sleep(900 * Math.pow(2, attempt));
        continue;
      }
      return { ok: false, transient: true, error: message };
    }
  }

  return { ok: false, transient: true, error: "Exhausted retries" };
}

async function fetchHtmlWithTimeout(url: string, timeoutMs = 5000): Promise<string | null> {
  if (!isSafePublicWebsiteUrl(url)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
      },
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const finalUrl = res.url || url;
    if (!isSafePublicWebsiteUrl(finalUrl)) return null;
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (!ct.includes("text/html") && !ct.includes("application/xhtml")) return null;
    const text = await res.text();
    return text.slice(0, 450_000);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// -----------------------------------------------------------------------------
// Country & Genre Helpers
// -----------------------------------------------------------------------------

const ISO_COUNTRY_MAP: Record<string, string> = {
  IN: "India",
  US: "United States",
  GB: "United Kingdom",
  CA: "Canada",
  AU: "Australia",
  PK: "Pakistan",
  BD: "Bangladesh",
  KR: "South Korea",
  JP: "Japan",
  FR: "France",
  DE: "Germany",
  ES: "Spain",
  IT: "Italy",
  BR: "Brazil",
  MX: "Mexico",
  NG: "Nigeria",
  SE: "Sweden",
  NO: "Norway",
  NL: "Netherlands",
  IE: "Ireland",
  NZ: "New Zealand",
  ZA: "South Africa",
  CO: "Colombia",
  PR: "Puerto Rico",
  LK: "Sri Lanka",
  AE: "United Arab Emirates",
};

function formatGenreLabel(raw: string): string {
  return raw
    .trim()
    .split(/[\s-]+/)
    .map((part) => (part.length > 0 ? part[0].toUpperCase() + part.slice(1).toLowerCase() : ""))
    .join(" ");
}

function stripWikiTrackingParams(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    u.searchParams.delete("utm_source");
    u.searchParams.delete("utm_campaign");
    u.searchParams.delete("utm_content");
    return u.toString();
  } catch {
    return rawUrl;
  }
}

// -----------------------------------------------------------------------------
// Source 1: MusicBrainz
// -----------------------------------------------------------------------------

interface MusicBrainzArtistCandidate {
  id: string;
  name: string;
  "sort-name"?: string;
  score?: number;
  country?: string;
  area?: { name?: string };
  disambiguation?: string;
  aliases?: Array<{ name?: string }>;
  tags?: Array<{ name?: string; count?: number }>;
  genres?: Array<{ name?: string; count?: number }>;
  relations?: Array<{
    type?: string;
    url?: { resource?: string };
  }>;
}

interface MusicBrainzLookupData {
  mbid: string;
  confidence: number;
  country?: string;
  genres: string[];
  aliases: string[];
  website_url?: string | null;
  instagram_url?: string | null;
  facebook_url?: string | null;
  twitter_url?: string | null;
  youtube_url?: string | null;
  threads_url?: string | null;
  wikidataId?: string;
  wikipediaTitle?: string;
  commonsCategory?: string;
}

async function lookupMusicBrainz(
  artistName: string,
  options: { knownMbid?: string | null; artistCountry?: string | null; retries?: number } = {},
): Promise<{ data: MusicBrainzLookupData | null; error?: string }> {
  let chosenId = options.knownMbid?.trim() || "";
  let confidence = 0.96;

  if (!chosenId) {
    const query = encodeURIComponent(`artist:"${artistName}"`);
    const searchUrl = `https://musicbrainz.org/ws/2/artist/?query=${query}&limit=6&fmt=json`;
    const searchRes = await fetchJsonWithRetry<{ artists?: MusicBrainzArtistCandidate[] }>(searchUrl, {
      retries: options.retries,
    });
    if (!searchRes.ok) {
      return { data: null, error: searchRes.error };
    }

    const candidates = searchRes.data.artists || [];
    if (candidates.length === 0) return { data: null };

    const targetNorm = normalizeArtistName(artistName);
    const highConfidence = candidates.filter((c) => {
      const score = Number(c.score ?? 0);
      if (score < 90) return false;
      const nameMatch = normalizeArtistName(c.name) === targetNorm;
      const aliasMatch = (c.aliases || []).some(
        (a) => a.name && normalizeArtistName(a.name) === targetNorm,
      );
      return nameMatch || aliasMatch;
    });

    if (highConfidence.length === 0) {
      return { data: null };
    }

    if (highConfidence.length === 1) {
      chosenId = highConfidence[0].id;
      confidence = 0.95;
    } else if (options.artistCountry) {
      const targetCountryNorm = options.artistCountry.trim().toLowerCase();
      const countryFiltered = highConfidence.filter((c) => {
        const areaName = c.area?.name?.toLowerCase() || "";
        const isoName = c.country ? (ISO_COUNTRY_MAP[c.country.toUpperCase()] || "").toLowerCase() : "";
        return areaName === targetCountryNorm || isoName === targetCountryNorm;
      });
      if (countryFiltered.length === 1) {
        chosenId = countryFiltered[0].id;
        confidence = 0.91;
      } else {
        // Ambiguous multiple matches with same name — do not guess
        return { data: null };
      }
    } else {
      return { data: null };
    }
  }

  const detailUrl = `https://musicbrainz.org/ws/2/artist/${encodeURIComponent(chosenId)}?inc=url-rels+genres+tags+aliases&fmt=json`;
  const detailRes = await fetchJsonWithRetry<MusicBrainzArtistCandidate>(detailUrl);
  if (!detailRes.ok) {
    return { data: null, error: detailRes.error };
  }

  const artist = detailRes.data;
  const rawCountry =
    artist.area?.name ||
    (artist.country ? ISO_COUNTRY_MAP[artist.country.toUpperCase()] || artist.country : undefined);

  const genrePool = [...(artist.genres || []), ...(artist.tags || [])]
    .filter((g) => g.name && (g.count === undefined || g.count >= 1))
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
    .map((g) => formatGenreLabel(g.name!));
  const genres = Array.from(new Set(genrePool)).slice(0, 6);

  const targetNorm = normalizeArtistName(artistName);
  const aliases = Array.from(
    new Set(
      (artist.aliases || [])
        .map((a) => a.name?.trim() || "")
        .filter((n) => n.length > 0 && normalizeArtistName(n) !== targetNorm),
    ),
  ).slice(0, 8);

  let website_url: string | null = null;
  let instagram_url: string | null = null;
  let facebook_url: string | null = null;
  let twitter_url: string | null = null;
  let youtube_url: string | null = null;
  let threads_url: string | null = null;
  let wikidataId: string | undefined;
  let wikipediaTitle: string | undefined;
  let commonsCategory: string | undefined;

  for (const rel of artist.relations || []) {
    const resource = rel.url?.resource;
    if (!resource) continue;
    const relType = (rel.type || "").toLowerCase();

    if (relType === "official homepage" && !website_url) {
      website_url = normalizeAndValidatePlatformUrl("website_url", resource);
    } else if (relType === "wikidata") {
      const match = resource.match(/\/wiki\/(Q\d+)/i);
      if (match) wikidataId = match[1];
    } else if (relType === "wikipedia") {
      const match = resource.match(/en\.wikipedia\.org\/wiki\/(.+)$/i);
      if (match) wikipediaTitle = decodeURIComponent(match[1].replace(/_/g, " "));
    } else if (relType === "wikimedia commons" || relType === "image") {
      const catMatch = resource.match(/commons\.wikimedia\.org\/wiki\/Category:(.+)$/i);
      if (catMatch) commonsCategory = decodeURIComponent(catMatch[1].replace(/_/g, " "));
    } else if (
      relType === "social network" ||
      relType === "youtube" ||
      relType === "video channel" ||
      relType === "official social media"
    ) {
      if (!instagram_url) instagram_url = normalizeAndValidatePlatformUrl("instagram_url", resource);
      if (!facebook_url) facebook_url = normalizeAndValidatePlatformUrl("facebook_url", resource);
      if (!twitter_url) twitter_url = normalizeAndValidatePlatformUrl("twitter_url", resource);
      if (!youtube_url) youtube_url = normalizeAndValidatePlatformUrl("youtube_url", resource);
      if (!threads_url) threads_url = normalizeAndValidatePlatformUrl("threads_url", resource);
    }
  }

  return {
    data: {
      mbid: artist.id,
      confidence,
      country: rawCountry || undefined,
      genres,
      aliases,
      website_url,
      instagram_url,
      facebook_url,
      twitter_url,
      youtube_url,
      threads_url,
      wikidataId,
      wikipediaTitle,
      commonsCategory,
    },
  };
}

// -----------------------------------------------------------------------------
// Source 2: Wikidata
// -----------------------------------------------------------------------------

interface WikidataClaimValue {
  mainsnak?: {
    datavalue?: {
      value?: string | { id?: string };
    };
  };
}

interface WikidataEntityResponse {
  entities?: Record<
    string,
    {
      labels?: { en?: { value?: string } };
      aliases?: { en?: Array<{ value?: string }> };
      claims?: Record<string, WikidataClaimValue[]>;
      sitelinks?: {
        enwiki?: { title?: string };
      };
    }
  >;
}

const MUSIC_QIDS = new Set([
  "Q5", // human (validated further with occupation)
  "Q215380", // musical group
  "Q2088357", // musical ensemble
  "Q5741069", // rock band
  "Q9212979", // musical duo
]);

const MUSIC_OCCUPATION_QIDS = new Set([
  "Q177220", // singer
  "Q639669", // musician
  "Q36834", // composer
  "Q753110", // songwriter
  "Q2252262", // rapper
  "Q130857", // disc jockey
  "Q183945", // record producer
  "Q488205", // singer-songwriter
  "Q2643890", // playback singer
  "Q822146", // lyricist
  "Q158852", // conductor
]);

interface WikidataLookupData {
  qid: string;
  confidence: number;
  website_url?: string | null;
  instagram_url?: string | null;
  facebook_url?: string | null;
  twitter_url?: string | null;
  youtube_url?: string | null;
  threads_url?: string | null;
  commonsCategory?: string;
  p18Filename?: string;
  wikipediaTitle?: string;
  mbid?: string;
}

async function searchWikidataMusicQid(artistName: string): Promise<{ qid: string | null; error?: string }> {
  const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(artistName)}&language=en&limit=5&format=json`;
  const searchRes = await fetchJsonWithRetry<{
    search?: Array<{ id: string; label?: string; description?: string }>;
  }>(searchUrl);

  if (!searchRes.ok) return { qid: null, error: searchRes.error };
  const targetNorm = normalizeArtistName(artistName);
  const hits = (searchRes.data.search || []).filter((h) => {
    const labelNorm = normalizeArtistName(h.label || "");
    return labelNorm === targetNorm;
  });

  if (hits.length === 0) return { qid: null };

  // Inspect first matching candidate and confirm music occupation / musical group
  for (const hit of hits.slice(0, 2)) {
    const desc = (hit.description || "").toLowerCase();
    const hasMusicDesc =
      /singer|musician|rapper|composer|band|duo|dj|producer|songwriter|artist/.test(desc);
    if (hasMusicDesc) {
      return { qid: hit.id };
    }
  }

  return { qid: null };
}

async function lookupWikidata(
  qid: string,
  artistName: string,
  verifiedSource: boolean,
): Promise<{ data: WikidataLookupData | null; error?: string }> {
  const url = `https://www.wikidata.org/wiki/Special:EntityData/${encodeURIComponent(qid)}.json`;
  const res = await fetchJsonWithRetry<WikidataEntityResponse>(url);
  if (!res.ok) return { data: null, error: res.error };

  const entity = res.data.entities?.[qid];
  if (!entity?.claims) return { data: null };

  const getStrClaims = (prop: string): string[] =>
    (entity.claims?.[prop] || [])
      .map((c) => c.mainsnak?.datavalue?.value)
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      .map((v) => v.trim());

  const getEntityIds = (prop: string): string[] =>
    (entity.claims?.[prop] || [])
      .map((c) => {
        const val = c.mainsnak?.datavalue?.value;
        return typeof val === "object" && val && "id" in val ? val.id : undefined;
      })
      .filter((v): v is string => Boolean(v));

  // Verify entity is genuinely a musical artist/group when QID came from search
  if (!verifiedSource) {
    const instanceOf = getEntityIds("P31");
    const occupations = getEntityIds("P106");
    const hasMusicType = instanceOf.some((id) => MUSIC_QIDS.has(id) && id !== "Q5");
    const hasMusicOcc = occupations.some((id) => MUSIC_OCCUPATION_QIDS.has(id));
    if (!hasMusicType && !hasMusicOcc) {
      return { data: null };
    }
    const labelNorm = normalizeArtistName(entity.labels?.en?.value || "");
    const aliasMatch = (entity.aliases?.en || []).some(
      (a) => a.value && normalizeArtistName(a.value) === normalizeArtistName(artistName),
    );
    if (labelNorm !== normalizeArtistName(artistName) && !aliasMatch) {
      return { data: null };
    }
  }

  const rawWebsite = getStrClaims("P856")[0] || null;
  const igHandle = getStrClaims("P2003")[0] || null;
  const fbHandle = getStrClaims("P2013")[0] || null;
  const xHandle = getStrClaims("P2002")[0] || null;
  const ytChannel = getStrClaims("P2397")[0] || null;
  const ytHandle = getStrClaims("P11245")[0] || null;
  const threadsHandle = getStrClaims("P11892")[0] || null;
  const commonsCategory = getStrClaims("P373")[0] || undefined;
  const p18Filename = getStrClaims("P18")[0] || undefined;
  const mbid = getStrClaims("P434")[0] || undefined;

  const youtube_url = ytHandle
    ? normalizeAndValidatePlatformUrl("youtube_url", `https://www.youtube.com/@${ytHandle.replace(/^@/, "")}`)
    : ytChannel
      ? normalizeAndValidatePlatformUrl("youtube_url", `https://www.youtube.com/channel/${ytChannel}`)
      : null;

  return {
    data: {
      qid,
      confidence: verifiedSource || Boolean(mbid) ? 0.94 : 0.86,
      website_url: rawWebsite ? normalizeAndValidatePlatformUrl("website_url", rawWebsite) : null,
      instagram_url: igHandle
        ? normalizeAndValidatePlatformUrl("instagram_url", `https://www.instagram.com/${igHandle.replace(/^@/, "")}/`)
        : null,
      facebook_url: fbHandle
        ? normalizeAndValidatePlatformUrl("facebook_url", `https://www.facebook.com/${fbHandle}/`)
        : null,
      twitter_url: xHandle
        ? normalizeAndValidatePlatformUrl("twitter_url", `https://x.com/${xHandle.replace(/^@/, "")}`)
        : null,
      youtube_url,
      threads_url: threadsHandle
        ? normalizeAndValidatePlatformUrl("threads_url", `https://www.threads.net/@${threadsHandle.replace(/^@/, "")}`)
        : null,
      commonsCategory,
      p18Filename,
      wikipediaTitle: entity.sitelinks?.enwiki?.title,
      mbid,
    },
  };
}

// -----------------------------------------------------------------------------
// Source 3: Wikipedia + Wikimedia Commons
// -----------------------------------------------------------------------------

interface WikiPageEntry {
  pageid?: number;
  missing?: string;
  title?: string;
  extract?: string;
  original?: { source?: string; width?: number; height?: number };
  thumbnail?: { source?: string; width?: number; height?: number };
  pageprops?: { wikibase_item?: string };
}

interface WikiQueryResponse {
  query?: {
    search?: Array<{ title: string; snippet?: string }>;
    pages?: Record<string, WikiPageEntry>;
  };
}

async function lookupWikipedia(
  artistName: string,
  explicitTitle?: string,
): Promise<{
  data: {
    title: string;
    bio: string | null;
    photo_url: string | null;
    wikidataId?: string;
    confidence: number;
  } | null;
  error?: string;
}> {
  const candidateTitles = explicitTitle
    ? [explicitTitle]
    : [
        artistName,
        `${artistName} (musician)`,
        `${artistName} (singer)`,
        `${artistName} (rapper)`,
        `${artistName} (band)`,
      ];

  const batchUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages|pageprops&exintro=1&explaintext=1&piprop=original|thumbnail&pithumbsize=1000&redirects=1&titles=${encodeURIComponent(candidateTitles.join("|"))}&format=json`;
  const batchRes = await fetchJsonWithRetry<WikiQueryResponse>(batchUrl);
  if (!batchRes.ok) {
    return { data: null, error: batchRes.error };
  }

  let pages = Object.values(batchRes.data.query?.pages || {}).filter(
    (p) => !("missing" in p && p.missing !== undefined) && Boolean(p.title) && Boolean(p.extract),
  );

  let matchedPage = pages.find((p) =>
    isVerifiedMusicWikipediaExtract(artistName, p.title!, p.extract!),
  );

  if (!matchedPage && !explicitTitle) {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(artistName)}&srlimit=6&format=json`;
    const searchRes = await fetchJsonWithRetry<WikiQueryResponse>(searchUrl);
    if (!searchRes.ok) {
      return { data: null, error: searchRes.error };
    }

    const normArtist = normalizeArtistName(artistName);
    const hit = (searchRes.data.query?.search || []).find((h) => {
      const cleanTitle = normalizeArtistName(h.title.replace(/\s*\([^)]*\)\s*$/g, ""));
      return cleanTitle === normArtist;
    });

    if (hit) {
      const pageUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages|pageprops&exintro=1&explaintext=1&piprop=original|thumbnail&pithumbsize=1000&redirects=1&titles=${encodeURIComponent(hit.title)}&format=json`;
      const pageRes = await fetchJsonWithRetry<WikiQueryResponse>(pageUrl);
      if (!pageRes.ok) {
        return { data: null, error: pageRes.error };
      }
      pages = Object.values(pageRes.data.query?.pages || {}).filter(
        (p) => !("missing" in p && p.missing !== undefined) && Boolean(p.title) && Boolean(p.extract),
      );
      matchedPage = pages.find((p) =>
        isVerifiedMusicWikipediaExtract(artistName, p.title!, p.extract!),
      );
    }
  }

  if (!matchedPage || !matchedPage.title || !matchedPage.extract) {
    return { data: null };
  }

  const cleanExtract = matchedPage.extract.replace(/\s+/g, " ").trim();
  const bio = cleanExtract.length > 30 ? cleanExtract.slice(0, 1200) : null;

  const rawImg = matchedPage.original?.source || matchedPage.thumbnail?.source || null;
  const normalizedImg = rawImg ? stripWikiTrackingParams(rawImg.replace(/^http:\/\//, "https://")) : null;
  const photo_url =
    normalizedImg &&
    normalizedImg.startsWith("https://upload.wikimedia.org/") &&
    isValidImageCandidateUrl(normalizedImg)
      ? normalizedImg
      : null;

  return {
    data: {
      title: matchedPage.title,
      bio,
      photo_url,
      wikidataId: matchedPage.pageprops?.wikibase_item,
      confidence: explicitTitle ? 0.94 : 0.9,
    },
  };
}

interface CommonsFileCandidate {
  url: string;
  width: number;
  height: number;
  title: string;
}

async function lookupWikimediaCommonsImages(
  categoryName: string,
  artistName: string,
): Promise<CommonsFileCandidate[]> {
  const catTitle = categoryName.startsWith("Category:") ? categoryName : `Category:${categoryName}`;
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(catTitle)}&gcmtype=file&gcmlimit=12&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1600&format=json`;
  const res = await fetchJsonWithRetry<{
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            width?: number;
            height?: number;
            mime?: string;
          }>;
        }
      >;
    };
  }>(url);

  if (!res.ok) return [];

  const artistTokens = normalizeArtistName(artistName)
    .split(" ")
    .filter((t) => t.length >= 3);

  const valid: CommonsFileCandidate[] = [];
  for (const page of Object.values(res.data.query?.pages || {})) {
    const title = page.title || "";
    const info = page.imageinfo?.[0];
    if (!info) continue;

    const mime = (info.mime || "").toLowerCase();
    if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) continue;

    const width = Number(info.width ?? 0);
    const height = Number(info.height ?? 0);
    if (width < 360 || height < 300) continue;

    const normTitle = normalizeArtistName(title.replace(/^File:/i, ""));
    if (artistTokens.length > 0 && !artistTokens.every((t) => normTitle.includes(t))) {
      // Only include files whose title explicitly identifies the artist
      continue;
    }

    const chosenUrl = stripWikiTrackingParams((info.thumburl || info.url || "").replace(/^http:\/\//, "https://"));
    if (!isValidImageCandidateUrl(chosenUrl)) continue;

    valid.push({ url: chosenUrl, width, height, title });
  }

  return valid;
}

// -----------------------------------------------------------------------------
// Source 4: Official Website Social Link Extraction
// -----------------------------------------------------------------------------

async function lookupOfficialWebsiteSocials(websiteUrl: string): Promise<{
  instagram_url?: string | null;
  facebook_url?: string | null;
  twitter_url?: string | null;
  youtube_url?: string | null;
  threads_url?: string | null;
}> {
  const html = await fetchHtmlWithTimeout(websiteUrl, 5000);
  if (!html) return {};

  const hrefRegex = /href\s*=\s*["']([^"']+)["']/gi;
  const found: {
    instagram_url?: string | null;
    facebook_url?: string | null;
    twitter_url?: string | null;
    youtube_url?: string | null;
    threads_url?: string | null;
  } = {};

  let match: RegExpExecArray | null;
  while ((match = hrefRegex.exec(html)) !== null) {
    const rawHref = match[1]?.trim();
    if (!rawHref || !rawHref.startsWith("http")) continue;
    if (isLikelyFanOrUnofficialUrl(rawHref)) continue;

    if (!found.instagram_url) {
      found.instagram_url = normalizeAndValidatePlatformUrl("instagram_url", rawHref);
    }
    if (!found.facebook_url) {
      found.facebook_url = normalizeAndValidatePlatformUrl("facebook_url", rawHref);
    }
    if (!found.twitter_url) {
      found.twitter_url = normalizeAndValidatePlatformUrl("twitter_url", rawHref);
    }
    if (!found.youtube_url) {
      found.youtube_url = normalizeAndValidatePlatformUrl("youtube_url", rawHref);
    }
    if (!found.threads_url) {
      found.threads_url = normalizeAndValidatePlatformUrl("threads_url", rawHref);
    }
  }

  return found;
}

// -----------------------------------------------------------------------------
// Source 5: Deezer Public Artist Portrait Fallback (lower confidence -> needs_review)
// -----------------------------------------------------------------------------

async function lookupDeezerArtistPhoto(
  artistName: string,
): Promise<{ photo_url: string; source_url: string } | null> {
  const searchUrl = `https://api.deezer.com/search/artist?q=${encodeURIComponent(artistName)}&limit=5`;
  const res = await fetchJsonWithRetry<{
    data?: Array<{ id: number; name: string; link?: string; picture_xl?: string }>;
  }>(searchUrl, { retries: 1, timeoutMs: 5000 });

  if (!res.ok) return null;
  const targetNorm = normalizeArtistName(artistName);
  const exactMatches = (res.data.data || []).filter(
    (d) => normalizeArtistName(d.name) === targetNorm && isValidImageCandidateUrl(d.picture_xl),
  );

  // Only accept if unambiguously 1 exact-name match on Deezer
  if (exactMatches.length !== 1 || !exactMatches[0].picture_xl) return null;

  return {
    photo_url: exactMatches[0].picture_xl,
    source_url: exactMatches[0].link || `https://www.deezer.com/artist/${exactMatches[0].id}`,
  };
}

// -----------------------------------------------------------------------------
// Uniqueness & Safety Guards
// -----------------------------------------------------------------------------

async function isAssetAlreadyUsedByAnotherArtist(
  artistId: string,
  field:
    | "photo_url"
    | "banner_url"
    | "cover_image_url"
    | "instagram_url"
    | "facebook_url"
    | "twitter_url"
    | "youtube_url"
    | "threads_url"
    | "website_url",
  value: string,
): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("artists")
    .select("id")
    .eq(field, value)
    .neq("id", artistId)
    .is("deleted_at", null)
    .limit(1);

  if ((data || []).length > 0) return true;

  // Also check if another artist already has an approved or pending detection result with this exact URL
  const { data: staged } = await supabaseAdmin
    .from("artist_detection_results")
    .select("id")
    .eq("field_name", field)
    .eq("detected_value", value)
    .neq("artist_id", artistId)
    .in("status", ["found", "needs_review", "approved"])
    .limit(1);

  return (staged || []).length > 0;
}

function serializeCandidateValue(field: DetectableFieldName, value: string | string[]): string {
  if (field === "genres" && Array.isArray(value)) {
    return value.join(", ");
  }
  return String(value).trim();
}

// -----------------------------------------------------------------------------
// Core Detection Engine: Stages candidates WITHOUT mutating existing artist fields
// -----------------------------------------------------------------------------

export async function detectArtistMissingFieldCandidates(
  artistId: string,
  options: {
    jobId?: string | null;
    targetFields?: DetectableFieldName[];
    adminId?: string | null;
    settings?: ArtistDetectionSettings;
    previewOnly?: boolean;
  } = {},
): Promise<ArtistDetectionOutcome> {
  const settings = options.settings ?? (await getArtistDetectionSettings());
  const { data: artist, error: fetchError } = await supabaseAdmin
    .from("artists")
    .select("*")
    .eq("id", artistId)
    .is("deleted_at", null)
    .maybeSingle();

  if (fetchError || !artist) {
    return {
      artistId,
      artistName: "Unknown",
      status: "failed",
      missingFields: [],
      candidates: [],
      providerErrors: [{ provider: "database", error: fetchError?.message || "Artist not found" }],
      discoveredExternalIds: {},
      error: fetchError?.message || "Artist not found",
    };
  }

  const baseMissing = getMissingArtistFields(artist);
  const repairableImages = settings.imageValidationEnabled ? getRepairableImageFields(artist) : [];
  const allMissing = Array.from(new Set<DetectableFieldName>([...baseMissing, ...repairableImages]));
  const missingFields = options.targetFields?.length
    ? allMissing.filter((f) => options.targetFields!.includes(f))
    : allMissing;

  if (missingFields.length === 0) {
    return {
      artistId,
      artistName: artist.name,
      status: "skipped_complete",
      missingFields: [],
      candidates: [],
      providerErrors: [],
      discoveredExternalIds: {},
    };
  }

  const missingSet = new Set<DetectableFieldName>(missingFields);
  const providerErrors: Array<{ provider: string; error: string }> = [];
  let succeededProviders = 0;
  const existingExt =
    artist.external_ids && typeof artist.external_ids === "object"
      ? (artist.external_ids as Record<string, string>)
      : {};

  // Fetch previously rejected values for this artist so we don't re-propose identical rejected suggestions
  const { data: rejectedRows } = await supabaseAdmin
    .from("artist_detection_results")
    .select("field_name, detected_value")
    .eq("artist_id", artistId)
    .eq("status", "rejected");

  const rejectedSet = new Set<string>(
    (rejectedRows || []).map((r) => `${r.field_name}::${(r.detected_value || "").trim().toLowerCase()}`),
  );

  // 1. MusicBrainz lookup (using stored MBID if present)
  const mbRes = settings.enabledSources.musicbrainz
    ? await lookupMusicBrainz(artist.name, {
        knownMbid: existingExt.musicbrainz_id,
        artistCountry: artist.country,
        retries: settings.retryLimit,
      })
    : { data: null };
  if (mbRes.error) providerErrors.push({ provider: "musicbrainz", error: mbRes.error });
  else if (settings.enabledSources.musicbrainz) succeededProviders += 1;
  const mb = mbRes.data;

  // 2. Wikipedia lookup (using stored title or MB wikipediaTitle, or batched exact title)
  const wikiTitleHint = existingExt.wikipedia_title || mb?.wikipediaTitle;
  const wikiRes = settings.enabledSources.wikipedia
    ? await lookupWikipedia(artist.name, wikiTitleHint)
    : { data: null };
  if (wikiRes.error) providerErrors.push({ provider: "wikipedia", error: wikiRes.error });
  else if (settings.enabledSources.wikipedia) succeededProviders += 1;
  const wiki = wikiRes.data;

  // 3. Wikidata lookup (using stored QID, MB QID, Wikipedia QID, or verified search)
  let qid = existingExt.wikidata_id || mb?.wikidataId || wiki?.wikidataId || null;
  let qidVerified = Boolean(qid);
  if (!qid && settings.enabledSources.wikidata) {
    const qidSearch = await searchWikidataMusicQid(artist.name);
    if (qidSearch.error) providerErrors.push({ provider: "wikidata_search", error: qidSearch.error });
    if (qidSearch.qid) {
      qid = qidSearch.qid;
      qidVerified = false;
    }
  }

  let wd: WikidataLookupData | null = null;
  if (qid && settings.enabledSources.wikidata) {
    const wdRes = await lookupWikidata(qid, artist.name, qidVerified);
    if (wdRes.error) providerErrors.push({ provider: "wikidata", error: wdRes.error });
    else succeededProviders += 1;
    wd = wdRes.data;
  }

  // If Wikidata gave a wikipediaTitle and we hadn't found wiki yet, fetch it now
  let finalWiki = wiki;
  if (!finalWiki && wd?.wikipediaTitle && settings.enabledSources.wikipedia) {
    const wikiRetry = await lookupWikipedia(artist.name, wd.wikipediaTitle);
    if (wikiRetry.error) providerErrors.push({ provider: "wikipedia", error: wikiRetry.error });
    finalWiki = wikiRetry.data;
  }

  // 4. Official Website social scraping (use existing artist.website_url or verified MB/Wikidata website)
  const candidateWebsiteUrl =
    (!isFieldValueMissing("website_url", artist.website_url) ? artist.website_url : null) ||
    mb?.website_url ||
    wd?.website_url ||
    null;

  const websiteSocials =
    candidateWebsiteUrl && settings.enabledSources.official_website && settings.socialVerificationEnabled
      ? await lookupOfficialWebsiteSocials(candidateWebsiteUrl)
      : {};

  // 5. Wikimedia Commons category images (for distinct banner_url / cover_image_url / photo_url)
  const commonsCategory = wd?.commonsCategory || mb?.commonsCategory;
  const needsAnyImage =
    settings.imageValidationEnabled &&
    (missingSet.has("photo_url") || missingSet.has("banner_url") || missingSet.has("cover_image_url"));
  const commonsImages =
    needsAnyImage && commonsCategory && settings.enabledSources.wikimedia_commons
      ? await lookupWikimediaCommonsImages(commonsCategory, artist.name)
      : [];

  // 6. Deezer portrait fallback ONLY if photo_url is still missing and Wikipedia/Commons didn't yield one
  let deezerPhoto: { photo_url: string; source_url: string } | null = null;
  if (
    settings.imageValidationEnabled &&
    settings.enabledSources.deezer &&
    missingSet.has("photo_url") &&
    !finalWiki?.photo_url &&
    commonsImages.length === 0
  ) {
    deezerPhoto = await lookupDeezerArtistPhoto(artist.name);
  }

  // Collect candidate fields (strictly only for missingFields!)
  const candidates: DetectedFieldCandidate[] = [];
  const discoveredExternalIds: Record<string, string> = {};
  if (mb?.mbid) discoveredExternalIds.musicbrainz_id = mb.mbid;
  if (wd?.qid) discoveredExternalIds.wikidata_id = wd.qid;
  else if (qid) discoveredExternalIds.wikidata_id = qid;
  if (finalWiki?.title) discoveredExternalIds.wikipedia_title = finalWiki.title;

  const addCandidate = async (
    field: DetectableFieldName,
    value: string | string[] | null | undefined,
    meta: {
      source: string;
      source_url: string | null;
      confidence: number;
      match_reason: string;
      payload?: Record<string, unknown>;
    },
  ): Promise<boolean> => {
    if (!missingSet.has(field)) return false;
    if (!value) return false;
    if (Array.isArray(value) && value.length === 0) return false;

    const serialized = serializeCandidateValue(field, value);
    if (!serialized) return false;

    if (rejectedSet.has(`${field}::${serialized.toLowerCase()}`)) {
      return false;
    }

    // Check uniqueness for image and social URLs
    if (
      field === "photo_url" ||
      field === "banner_url" ||
      field === "cover_image_url" ||
      field === "instagram_url" ||
      field === "facebook_url" ||
      field === "twitter_url" ||
      field === "youtube_url" ||
      field === "website_url" ||
      field === "threads_url"
    ) {
      const usedElsewhere = await isAssetAlreadyUsedByAnotherArtist(artistId, field, serialized);
      if (usedElsewhere) return false;
    }

    const reviewThreshold = Math.max(0.85, settings.confidenceThreshold);
    candidates.push({
      field_name: field,
      detected_value: serialized,
      detected_payload: {
        ...(meta.payload || {}),
        ...(Array.isArray(value) ? { genres: value } : {}),
        external_ids: discoveredExternalIds,
      },
      source: meta.source,
      source_url: meta.source_url,
      confidence: Number(meta.confidence.toFixed(3)),
      status: meta.confidence >= reviewThreshold ? "found" : "needs_review",
      match_reason: meta.match_reason,
    });
    return true;
  };

  // Text & structured metadata
  if (missingSet.has("bio") && finalWiki?.bio) {
    await addCandidate("bio", finalWiki.bio, {
      source: "wikipedia",
      source_url: `https://en.wikipedia.org/wiki/${encodeURIComponent(finalWiki.title.replace(/ /g, "_"))}`,
      confidence: finalWiki.confidence,
      match_reason: `Verified music biography from Wikipedia ("${finalWiki.title}")`,
    });
  }

  if (missingSet.has("country") && mb?.country) {
    await addCandidate("country", mb.country, {
      source: "musicbrainz",
      source_url: `https://musicbrainz.org/artist/${mb.mbid}`,
      confidence: mb.confidence,
      match_reason: `Country/area from MusicBrainz artist record`,
    });
  }

  if (missingSet.has("genres") && mb?.genres && mb.genres.length > 0) {
    await addCandidate("genres", mb.genres, {
      source: "musicbrainz",
      source_url: `https://musicbrainz.org/artist/${mb.mbid}`,
      confidence: mb.confidence,
      match_reason: `Verified community/official genres from MusicBrainz`,
    });
  }

  // Images: strictly distinct across photo_url, banner_url, cover_image_url (both exact URL and underlying asset)
  const repairableSet = new Set<string>(repairableImages);
  const existingArtistImages = [
    !repairableSet.has("photo_url") ? artist.photo_url : null,
    !repairableSet.has("banner_url") ? artist.banner_url : null,
    !repairableSet.has("cover_image_url") ? artist.cover_image_url : null,
  ].filter((u): u is string => typeof u === "string" && u.trim().length > 0);
  const isImageAlreadyUsedOnArtist = (url: string): boolean =>
    existingArtistImages.some((ex) => hasSameUnderlyingImageAsset(ex, url));

  let chosenPhoto: string | null = !repairableSet.has("photo_url") ? (artist.photo_url as string | null) : null;
  if (settings.imageValidationEnabled && missingSet.has("photo_url")) {
    if (finalWiki?.photo_url && !isImageAlreadyUsedOnArtist(finalWiki.photo_url)) {
      const ok = await addCandidate("photo_url", finalWiki.photo_url, {
        source: "wikimedia",
        source_url: `https://en.wikipedia.org/wiki/${encodeURIComponent(finalWiki.title.replace(/ /g, "_"))}`,
        confidence: finalWiki.confidence,
        match_reason: `Official Wikipedia/Wikimedia artist portrait`,
      });
      if (ok) {
        chosenPhoto = finalWiki.photo_url;
        existingArtistImages.push(finalWiki.photo_url);
      }
    } else if (commonsImages.length > 0) {
      const portrait =
        commonsImages.find((img) => img.height >= img.width && !isImageAlreadyUsedOnArtist(img.url)) ||
        commonsImages.find((img) => !isImageAlreadyUsedOnArtist(img.url));
      if (portrait) {
        const ok = await addCandidate("photo_url", portrait.url, {
          source: "wikimedia_commons",
          source_url: `https://commons.wikimedia.org/wiki/${encodeURIComponent(portrait.title.replace(/ /g, "_"))}`,
          confidence: 0.89,
          match_reason: `Verified Wikimedia Commons portrait (${portrait.width}x${portrait.height})`,
        });
        if (ok) {
          chosenPhoto = portrait.url;
          existingArtistImages.push(portrait.url);
        }
      }
    } else if (deezerPhoto && !isImageAlreadyUsedOnArtist(deezerPhoto.photo_url)) {
      const ok = await addCandidate("photo_url", deezerPhoto.photo_url, {
        source: "deezer",
        source_url: deezerPhoto.source_url,
        confidence: 0.78,
        match_reason: `Exact-name Deezer artist portrait match (requires admin visual check)`,
      });
      if (ok) {
        chosenPhoto = deezerPhoto.photo_url;
        existingArtistImages.push(deezerPhoto.photo_url);
      }
    }
  }

  if (settings.imageValidationEnabled && missingSet.has("banner_url") && commonsImages.length > 0) {
    const bannerCandidate = commonsImages.find(
      (img) =>
        doesImageFitSlot("banner_url", img.width, img.height).valid &&
        !isImageAlreadyUsedOnArtist(img.url),
    );
    if (bannerCandidate) {
      const ok = await addCandidate("banner_url", bannerCandidate.url, {
        source: "wikimedia_commons",
        source_url: `https://commons.wikimedia.org/wiki/${encodeURIComponent(bannerCandidate.title.replace(/ /g, "_"))}`,
        confidence: 0.89,
        match_reason: `Distinct landscape Wikimedia Commons photo (${bannerCandidate.width}x${bannerCandidate.height})`,
        payload: {
          verified_width: bannerCandidate.width,
          verified_height: bannerCandidate.height,
          aspect_ratio: Number((bannerCandidate.width / bannerCandidate.height).toFixed(3)),
          cloudinary_status: "pending_upload",
        },
      });
      if (ok) existingArtistImages.push(bannerCandidate.url);
    }
  }

  if (settings.imageValidationEnabled && missingSet.has("cover_image_url") && commonsImages.length > 0) {
    const coverCandidate = commonsImages.find(
      (img) =>
        doesImageFitSlot("cover_image_url", img.width, img.height).valid &&
        !isImageAlreadyUsedOnArtist(img.url),
    );
    if (coverCandidate && (!chosenPhoto || !hasSameUnderlyingImageAsset(coverCandidate.url, chosenPhoto))) {
      const ok = await addCandidate("cover_image_url", coverCandidate.url, {
        source: "wikimedia_commons",
        source_url: `https://commons.wikimedia.org/wiki/${encodeURIComponent(coverCandidate.title.replace(/ /g, "_"))}`,
        confidence: 0.88,
        match_reason: `Distinct landscape Wikimedia Commons cover photo (${coverCandidate.width}x${coverCandidate.height})`,
        payload: {
          verified_width: coverCandidate.width,
          verified_height: coverCandidate.height,
          aspect_ratio: Number((coverCandidate.width / coverCandidate.height).toFixed(3)),
          cloudinary_status: "pending_upload",
        },
      });
      if (ok) existingArtistImages.push(coverCandidate.url);
    }
  }

  // Fallback to Official Website, YouTube Official Channel, Expanded Commons & Openverse when image slots remain unfilled
  if (settings.imageValidationEnabled) {
    const remainingSlots = (["photo_url", "banner_url", "cover_image_url"] as ImageSlot[]).filter(
      (slot) => missingSet.has(slot) && !candidates.some((c) => c.field_name === slot),
    );
    if (remainingSlots.length > 0) {
      const discovered = await discoverImageCandidatesForArtist(
        {
          id: artist.id,
          name: artist.name,
          slug: artist.slug ?? null,
          country: artist.country ?? null,
          genres: Array.isArray(artist.genres) ? (artist.genres as string[]) : null,
          aliases: Array.isArray(artist.aliases) ? (artist.aliases as string[]) : null,
          youtube_url: (artist.youtube_url as string | null) ?? null,
          website_url: (artist.website_url as string | null) ?? null,
          instagram_url: (artist.instagram_url as string | null) ?? null,
          external_ids:
            artist.external_ids && typeof artist.external_ids === "object"
              ? (artist.external_ids as Record<string, unknown>)
              : null,
          photo_url: !repairableSet.has("photo_url") ? (artist.photo_url as string | null) : null,
          banner_url: !repairableSet.has("banner_url") ? (artist.banner_url as string | null) : null,
          cover_image_url: !repairableSet.has("cover_image_url")
            ? (artist.cover_image_url as string | null)
            : null,
        },
        remainingSlots,
      );

      for (const slot of remainingSlots) {
        for (const cand of discovered[slot].sort((a, b) => b.confidence - a.confidence)) {
          if (isImageAlreadyUsedOnArtist(cand.sourceUrl)) continue;
          const probe = await fetchAndProbeImage(cand.sourceUrl, { timeoutMs: 8000 });
          if (!probe.ok) continue;
          const w = probe.width ?? cand.width;
          const h = probe.height ?? cand.height;
          if (!doesImageFitSlot(slot, w, h).valid) continue;
          const ok = await addCandidate(slot, cand.sourceUrl, {
            source: cand.sourceName,
            source_url: cand.provenanceUrl,
            confidence: cand.confidence,
            match_reason: cand.matchReason,
            payload: {
              verified_width: w,
              verified_height: h,
              aspect_ratio: w && h ? Number((w / h).toFixed(3)) : null,
              verified_mime: probe.mimeType,
              cloudinary_status: "pending_upload",
            },
          });
          if (ok) {
            existingArtistImages.push(cand.sourceUrl);
            break;
          }
        }
      }
    }
  }

  // Official Website & Social Links (priority: Official Website > MusicBrainz > Wikidata)
  if (settings.socialVerificationEnabled && missingSet.has("website_url")) {
    const webUrl = mb?.website_url || wd?.website_url;
    if (webUrl) {
      const fromMb = Boolean(mb?.website_url);
      await addCandidate("website_url", webUrl, {
        source: fromMb ? "musicbrainz" : `wikidata:${wd?.qid}`,
        source_url: fromMb
          ? `https://musicbrainz.org/artist/${mb?.mbid}`
          : `https://www.wikidata.org/wiki/${wd?.qid}`,
        confidence: fromMb ? mb!.confidence : wd!.confidence,
        match_reason: fromMb
          ? `Official homepage linked on MusicBrainz`
          : `Official website (P856) from Wikidata ${wd?.qid}`,
      });
    }
  }

  const socialMappings: Array<{
    field: "instagram_url" | "facebook_url" | "twitter_url" | "youtube_url" | "threads_url";
    label: string;
  }> = [
    { field: "instagram_url", label: "Instagram" },
    { field: "facebook_url", label: "Facebook" },
    { field: "twitter_url", label: "X / Twitter" },
    { field: "youtube_url", label: "YouTube" },
    { field: "threads_url", label: "Threads" },
  ];

  if (settings.socialVerificationEnabled) {
    for (const { field, label } of socialMappings) {
      if (!missingSet.has(field)) continue;

      const fromSite = websiteSocials[field];
      const fromMb = mb?.[field];
      const fromWd = wd?.[field];

      if (fromSite) {
        await addCandidate(field, fromSite, {
          source: "official_website",
          source_url: candidateWebsiteUrl,
          confidence: 0.94,
          match_reason: `Verified ${label} link extracted directly from artist's official website`,
        });
      } else if (fromMb) {
        await addCandidate(field, fromMb, {
          source: "musicbrainz",
          source_url: `https://musicbrainz.org/artist/${mb!.mbid}`,
          confidence: mb!.confidence,
          match_reason: `Verified ${label} relation on MusicBrainz`,
        });
      } else if (fromWd && wd) {
        await addCandidate(field, fromWd, {
          source: `wikidata:${wd.qid}`,
          source_url: `https://www.wikidata.org/wiki/${wd.qid}`,
          confidence: wd.confidence,
          match_reason: `Official ${label} claim on Wikidata (${wd.qid})`,
        });
      }
    }
  }

  // Dry-run preview mode: return discovered candidates without mutating Supabase
  if (options.previewOnly) {
    const previewStatus: ArtistDetectionOutcome["status"] =
      providerErrors.length > 0 && candidates.length === 0 && succeededProviders === 0
        ? "failed"
        : candidates.length === 0
          ? "no_new_data"
          : candidates.some((c) => c.status === "needs_review") && !candidates.some((c) => c.status === "found")
            ? "needs_review"
            : "found";

    return {
      artistId,
      artistName: artist.name,
      status: previewStatus,
      missingFields,
      candidates,
      providerErrors,
      discoveredExternalIds,
      error:
        previewStatus === "failed"
          ? providerErrors.map((e) => `${e.provider}: ${e.error}`).join("; ")
          : undefined,
    };
  }

  // Persist staged results into public.artist_detection_results
  const now = new Date().toISOString();
  const candidateFieldSet = new Set(candidates.map((c) => c.field_name));

  for (const cand of candidates) {
    const { data: existingActive } = await supabaseAdmin
      .from("artist_detection_results")
      .select("id")
      .eq("artist_id", artistId)
      .eq("field_name", cand.field_name)
      .in("status", ["pending", "detecting", "found", "needs_review", "failed"])
      .maybeSingle();

    if (existingActive) {
      const { error: updErr } = await supabaseAdmin
        .from("artist_detection_results")
        .update({
          job_id: options.jobId || null,
          status: cand.status,
          current_value: null,
          detected_value: cand.detected_value,
          detected_payload: cand.detected_payload,
          source: cand.source,
          source_url: cand.source_url,
          confidence: cand.confidence,
          match_reason: cand.match_reason,
          error_message: null,
          detected_at: now,
          updated_at: now,
        })
        .eq("id", existingActive.id);
      if (updErr) throw new Error(`Failed to update staged result: ${updErr.message}`);
    } else {
      const { error: insErr } = await supabaseAdmin
        .from("artist_detection_results")
        .insert({
          job_id: options.jobId || null,
          artist_id: artistId,
          field_name: cand.field_name,
          status: cand.status,
          current_value: null,
          detected_value: cand.detected_value,
          detected_payload: cand.detected_payload,
          source: cand.source,
          source_url: cand.source_url,
          confidence: cand.confidence,
          match_reason: cand.match_reason,
          detected_at: now,
          updated_at: now,
        });
      if (insErr) throw new Error(`Failed to insert staged result: ${insErr.message}`);
    }
  }

  // Only mark failed if ALL enabled providers failed transiently AND 0 candidates were found
  if (providerErrors.length > 0 && candidates.length === 0 && succeededProviders === 0) {
    const summaryError = providerErrors.map((e) => `${e.provider}: ${e.error}`).join("; ");
    const primaryMissingField = missingFields[0];
    const { data: existingFailed } = await supabaseAdmin
      .from("artist_detection_results")
      .select("id, retry_count")
      .eq("artist_id", artistId)
      .eq("field_name", primaryMissingField)
      .in("status", ["pending", "detecting", "found", "needs_review", "failed"])
      .maybeSingle();

    if (existingFailed) {
      await supabaseAdmin
        .from("artist_detection_results")
        .update({
          job_id: options.jobId || null,
          status: "failed",
          error_message: summaryError,
          retry_count: (existingFailed.retry_count || 0) + 1,
          detected_at: now,
          updated_at: now,
        })
        .eq("id", existingFailed.id);
    } else {
      await supabaseAdmin
        .from("artist_detection_results")
        .insert({
          job_id: options.jobId || null,
          artist_id: artistId,
          field_name: primaryMissingField,
          status: "failed",
          source: providerErrors[0].provider,
          confidence: 0,
          error_message: summaryError,
          retry_count: 1,
          detected_at: now,
          updated_at: now,
        });
    }

    await supabaseAdmin.from("artist_detection_logs").insert({
      artist_id: artistId,
      raw_name: artist.name,
      normalized_name: artist.normalized_name || normalizeArtistName(artist.name),
      role: "primary",
      action: "detection_failed",
      source: options.jobId ? `job:${options.jobId}` : "auto_detection",
      details: {
        provider_errors: providerErrors,
        missing_fields: missingFields,
      },
      created_by: options.adminId || null,
    });

    return {
      artistId,
      artistName: artist.name,
      status: "failed",
      missingFields,
      candidates: [],
      providerErrors,
      discoveredExternalIds,
      error: summaryError,
    };
  }

  // Clear any previously stale 'failed' rows for fields we just resolved cleanly
  for (const field of candidateFieldSet) {
    await supabaseAdmin
      .from("artist_detection_results")
      .delete()
      .eq("artist_id", artistId)
      .eq("field_name", field)
      .eq("status", "failed");
  }

  const outcomeStatus: ArtistDetectionOutcome["status"] =
    candidates.length === 0
      ? "no_new_data"
      : candidates.some((c) => c.status === "needs_review") && !candidates.some((c) => c.status === "found")
        ? "needs_review"
        : "found";

  await Promise.allSettled([
    supabaseAdmin
      .from("artists")
      .update({ last_enriched_at: now })
      .eq("id", artistId),
    supabaseAdmin.from("social_enrichment_log_v2").upsert(
      {
        artist_id: artistId,
        status: candidates.length > 0 ? "updated" : "not_found",
        source: Array.from(new Set(candidates.map((c) => c.source))).join(",") || "none",
        checked_at: now,
      },
      { onConflict: "artist_id" },
    ),
    supabaseAdmin.from("artist_detection_logs").insert({
      artist_id: artistId,
      raw_name: artist.name,
      normalized_name: artist.normalized_name || normalizeArtistName(artist.name),
      role: "primary",
      action: "detection_completed",
      source: options.jobId ? `job:${options.jobId}` : "auto_detection",
      details: {
        status: outcomeStatus,
        missing_fields: missingFields,
        staged_fields: candidates.map((c) => ({
          field: c.field_name,
          source: c.source,
          confidence: c.confidence,
          status: c.status,
        })),
      },
      created_by: options.adminId || null,
    }),
  ]);

  return {
    artistId,
    artistName: artist.name,
    status: outcomeStatus,
    missingFields,
    candidates,
    providerErrors,
    discoveredExternalIds,
  };
}

// -----------------------------------------------------------------------------
// Approval & Safe Application (Only saves approved changes; never overwrites)
// -----------------------------------------------------------------------------

export interface ReviewDecisionResult {
  approvedAppliedCount: number;
  rejectedCount: number;
  skippedAlreadyPopulatedCount: number;
  updatedArtistIds: string[];
  errors: Array<{ resultId: string; error: string }>;
}

export async function applyDetectionApprovals(
  resultIds: string[],
  adminId: string | null,
): Promise<ReviewDecisionResult> {
  const uniqueIds = Array.from(new Set(resultIds)).filter(Boolean);
  if (uniqueIds.length === 0) {
    return {
      approvedAppliedCount: 0,
      rejectedCount: 0,
      skippedAlreadyPopulatedCount: 0,
      updatedArtistIds: [],
      errors: [],
    };
  }

  const { data: rows, error: fetchErr } = await supabaseAdmin
    .from("artist_detection_results")
    .select("*")
    .in("id", uniqueIds);

  if (fetchErr || !rows) {
    throw new Error(fetchErr?.message || "Failed to load detection results");
  }

  const byArtist = new Map<string, typeof rows>();
  for (const r of rows) {
    if (!["pending", "found", "needs_review"].includes(r.status)) continue;
    const list = byArtist.get(r.artist_id) || [];
    list.push(r);
    byArtist.set(r.artist_id, list);
  }

  let approvedAppliedCount = 0;
  let skippedAlreadyPopulatedCount = 0;
  const updatedArtistIds: string[] = [];
  const errors: Array<{ resultId: string; error: string }> = [];
  const now = new Date().toISOString();

  for (const [artistId, artistResults] of byArtist.entries()) {
    const { data: artist, error: artistErr } = await supabaseAdmin
      .from("artists")
      .select("*")
      .eq("id", artistId)
      .is("deleted_at", null)
      .maybeSingle();

    if (artistErr || !artist) {
      for (const r of artistResults) {
        errors.push({ resultId: r.id, error: artistErr?.message || "Artist not found" });
      }
      continue;
    }

    const patch: Record<string, unknown> = {};
    const appliedResultIds: string[] = [];
    const skippedIds: string[] = [];
    const auditLogs: Array<Record<string, unknown>> = [];

    const existingMeta =
      artist.metadata && typeof artist.metadata === "object"
        ? ({ ...artist.metadata } as Record<string, unknown>)
        : {};
    const nextSv =
      existingMeta.social_verification && typeof existingMeta.social_verification === "object"
        ? ({ ...existingMeta.social_verification } as Record<string, unknown>)
        : {};
    const nextImgEnrich =
      existingMeta.image_enrichment && typeof existingMeta.image_enrichment === "object"
        ? ({ ...existingMeta.image_enrichment } as Record<string, unknown>)
        : {};
    const existingExt =
      artist.external_ids && typeof artist.external_ids === "object"
        ? ({ ...artist.external_ids } as Record<string, unknown>)
        : {};
    const mergedExt = { ...existingExt };

    // Track images to guarantee distinctness across photo_url / banner_url / cover_image_url
    const repairableFieldsSet = new Set<string>(getRepairableImageFields(artist));
    const pendingImages = {
      photo_url: !repairableFieldsSet.has("photo_url") ? (artist.photo_url as string | null) : null,
      banner_url: !repairableFieldsSet.has("banner_url") ? (artist.banner_url as string | null) : null,
      cover_image_url: !repairableFieldsSet.has("cover_image_url")
        ? (artist.cover_image_url as string | null)
        : null,
    };

    for (const res of artistResults) {
      const field = res.field_name as DetectableFieldName;
      if (!DETECTABLE_FIELD_NAMES.includes(field)) {
        errors.push({ resultId: res.id, error: `Invalid field_name: ${res.field_name}` });
        continue;
      }

      // CRITICAL SAFETY GUARD: Never overwrite existing valid information (only allow missing or broken/reused image slots)
      if (!isFieldValueMissing(field, artist[field]) && !repairableFieldsSet.has(field)) {
        skippedIds.push(res.id);
        skippedAlreadyPopulatedCount += 1;
        continue;
      }

      const payload =
        res.detected_payload && typeof res.detected_payload === "object"
          ? (res.detected_payload as Record<string, unknown>)
          : {};

      if (payload.external_ids && typeof payload.external_ids === "object") {
        for (const [ek, ev] of Object.entries(payload.external_ids as Record<string, unknown>)) {
          if (!mergedExt[ek] && typeof ev === "string" && ev.trim()) {
            mergedExt[ek] = ev.trim();
          }
        }
      }

      if (field === "genres") {
        const genresArr = Array.isArray(payload.genres)
          ? (payload.genres as unknown[]).map((g) => String(g).trim()).filter(Boolean)
          : String(res.detected_value || "")
              .split(",")
              .map((g) => g.trim())
              .filter(Boolean);
        if (genresArr.length === 0) {
          errors.push({ resultId: res.id, error: "Empty genres candidate" });
          continue;
        }
        patch.genres = Array.from(new Set(genresArr)).slice(0, 10);
      } else if (field === "photo_url" || field === "banner_url" || field === "cover_image_url") {
        let imgUrl = (res.detected_value || "").trim();
        if (!isValidImageCandidateUrl(imgUrl)) {
          errors.push({ resultId: res.id, error: "Invalid image URL candidate" });
          continue;
        }
        const testImages = { ...pendingImages, [field]: imgUrl };
        if (!areArtistImagesDistinct(testImages)) {
          errors.push({
            resultId: res.id,
            error: "Cannot reuse same image URL across profile, banner, and cover",
          });
          continue;
        }
        const usedElsewhere = await isAssetAlreadyUsedByAnotherArtist(artistId, field, imgUrl);
        if (usedElsewhere) {
          errors.push({
            resultId: res.id,
            error: "Image URL is already assigned to another artist",
          });
          continue;
        }

        // Upload external images to TuneX Cloudinary & verify HTTP 200 + 16:9 dimensions + perceptual distinctness
        if (!imgUrl.startsWith("https://res.cloudinary.com/")) {
          const slotFolder =
            field === "photo_url" ? "profile" : field === "banner_url" ? "banner" : "cover";
          const artistSlug = artist.slug || artist.id;
          const up = await uploadImageUrlToCloudinaryUnsigned({
            sourceUrl: imgUrl,
            folder: `tunex/artists/${artistSlug}/${slotFolder}`,
            slot: field as ImageSlot,
          });
          if (!up.success || !up.secureUrl || !up.publicId) {
            errors.push({
              resultId: res.id,
              error: `Cloudinary upload/validation failed: ${up.error || "unknown"}`,
            });
            continue;
          }
          // Check perceptual dHash distinctness against existing Cloudinary images on this artist
          if (up.dhash) {
            const existingDhashes = (
              await Promise.all(
                Object.values(pendingImages)
                  .filter((u): u is string => Boolean(u && u.includes("res.cloudinary.com")))
                  .map((u) => fetchCloudinaryDHash(u)),
              )
            ).filter((h): h is string => Boolean(h));
            if (existingDhashes.some((h) => dHashHammingDistance(h, up.dhash!) <= 5)) {
              errors.push({
                resultId: res.id,
                error: "Perceptual hash collision with existing image on this artist",
              });
              continue;
            }
          }
          imgUrl = up.secureUrl;
          const pidCol =
            field === "photo_url"
              ? "photo_public_id"
              : field === "banner_url"
                ? "banner_public_id"
                : "cover_image_public_id";
          patch[pidCol] = up.publicId;
          nextImgEnrich[field] = {
            source: res.source || "auto_detection",
            provenance_url: res.source_url || null,
            cloudinary_public_id: up.publicId,
            width: up.width ?? 1600,
            height: up.height ?? 900,
            aspect_ratio:
              up.width && up.height ? Number((up.width / up.height).toFixed(2)) : 1.78,
            sha256: up.sha256 || null,
            dhash: up.dhash || null,
            verified_at: now,
          };
        }

        pendingImages[field] = imgUrl;
        patch[field] = imgUrl;
      } else if (
        field === "instagram_url" ||
        field === "facebook_url" ||
        field === "twitter_url" ||
        field === "youtube_url" ||
        field === "website_url" ||
        field === "threads_url"
      ) {
        const validated = normalizeAndValidatePlatformUrl(field, res.detected_value);
        if (!validated) {
          errors.push({ resultId: res.id, error: `Invalid or unofficial ${field} URL` });
          continue;
        }
        const usedElsewhere = await isAssetAlreadyUsedByAnotherArtist(artistId, field, validated);
        if (usedElsewhere) {
          errors.push({
            resultId: res.id,
            error: `Social URL is already assigned to another artist`,
          });
          continue;
        }
        patch[field] = validated;
        const platformKey = field.replace("_url", "");
        nextSv[platformKey] = {
          url: validated,
          status: "verified",
          source: res.source || "auto_detection",
          checked_at: res.detected_at || now,
        };
      } else {
        const textVal = (res.detected_value || "").trim();
        if (!textVal) {
          errors.push({ resultId: res.id, error: `Empty ${field} value` });
          continue;
        }
        patch[field] = textVal;
      }

      appliedResultIds.push(res.id);
      auditLogs.push({
        artist_id: artistId,
        platform: field,
        previous_value: null,
        new_value: res.detected_value,
        verification_status: "verified",
        source: res.source || "auto_detection",
        checked_at: now,
        batch_id: res.job_id || null,
        details: {
          result_id: res.id,
          confidence: res.confidence,
          approved_by: adminId,
        },
      });
    }

    // Mark any results that were already populated in DB as rejected/skipped (without touching artist)
    if (skippedIds.length > 0) {
      await supabaseAdmin
        .from("artist_detection_results")
        .update({
          status: "rejected",
          rejection_reason: "Skipped automatically: artist field already has a valid value",
          reviewed_at: now,
          reviewed_by: adminId,
          updated_at: now,
        })
        .in("id", skippedIds);
    }

    if (appliedResultIds.length === 0) continue;

    // Update external_ids & enrichment status safely
    if (Object.keys(mergedExt).length > Object.keys(existingExt).length) {
      patch.external_ids = mergedExt;
    }

    const updatedArtistPreview = { ...artist, ...patch };
    const remainingMissing = getMissingArtistFields(updatedArtistPreview);
    patch.enrichment_status = remainingMissing.length === 0 ? "enriched" : "partial";
    patch.last_enriched_at = now;
    patch.updated_at = now;
    patch.metadata = {
      ...existingMeta,
      social_verification: nextSv,
      image_enrichment: nextImgEnrich,
      last_enriched_at: now,
      profile_completion:
        remainingMissing.length === 0 ? "enriched_approved" : "partial_approved",
    };

    // Apply update to public.artists FIRST; only mark results approved if DB update succeeds!
    const { error: updateErr } = await supabaseAdmin
      .from("artists")
      .update(patch)
      .eq("id", artistId);

    if (updateErr) {
      for (const id of appliedResultIds) {
        errors.push({ resultId: id, error: `Database update failed: ${updateErr.message}` });
      }
      continue;
    }

    const { error: markErr } = await supabaseAdmin
      .from("artist_detection_results")
      .update({
        status: "approved",
        reviewed_at: now,
        reviewed_by: adminId,
        applied_at: now,
        updated_at: now,
      })
      .in("id", appliedResultIds);

    if (markErr) {
      for (const id of appliedResultIds) {
        errors.push({ resultId: id, error: `Failed to mark result approved: ${markErr.message}` });
      }
      continue;
    }

    approvedAppliedCount += appliedResultIds.length;
    updatedArtistIds.push(artistId);

    await Promise.allSettled([
      supabaseAdmin.from("artist_enrichment_audit_log").insert(auditLogs),
      supabaseAdmin.from("artist_detection_logs").insert({
        artist_id: artistId,
        raw_name: artist.name,
        normalized_name: artist.normalized_name || normalizeArtistName(artist.name),
        role: "primary",
        action: "field_approved",
        source: "admin_review",
        details: {
          approved_fields: Object.keys(patch).filter((k) =>
            DETECTABLE_FIELD_NAMES.includes(k as DetectableFieldName),
          ),
          result_ids: appliedResultIds,
        },
        created_by: adminId,
      }),
    ]);
  }

  return {
    approvedAppliedCount,
    rejectedCount: 0,
    skippedAlreadyPopulatedCount,
    updatedArtistIds,
    errors,
  };
}

export async function rejectDetectionResults(
  resultIds: string[],
  adminId: string | null,
  reason?: string,
): Promise<{ rejectedCount: number }> {
  const uniqueIds = Array.from(new Set(resultIds)).filter(Boolean);
  if (uniqueIds.length === 0) return { rejectedCount: 0 };

  const now = new Date().toISOString();
  const { data: updated, error } = await supabaseAdmin
    .from("artist_detection_results")
    .update({
      status: "rejected",
      rejection_reason: reason?.trim() || "Rejected during admin review",
      reviewed_at: now,
      reviewed_by: adminId,
      updated_at: now,
    })
    .in("id", uniqueIds)
    .in("status", ["pending", "found", "needs_review", "failed"])
    .select("id, artist_id, field_name, detected_value");

  if (error) {
    throw new Error(`Failed to reject detection results: ${error.message}`);
  }

  if (updated && updated.length > 0) {
    const firstArtistIds = Array.from(new Set(updated.map((u) => u.artist_id)));
    const { data: artists } = await supabaseAdmin
      .from("artists")
      .select("id, name, normalized_name")
      .in("id", firstArtistIds);
    const artistMap = new Map((artists || []).map((a) => [a.id, a]));

    const logs = updated.map((u) => {
      const a = artistMap.get(u.artist_id);
      return {
        artist_id: u.artist_id,
        raw_name: a?.name || "Unknown",
        normalized_name: a?.normalized_name || "unknown",
        role: "primary",
        action: "field_rejected",
        source: "admin_review",
        details: {
          result_id: u.id,
          field_name: u.field_name,
          rejected_value: u.detected_value,
          reason: reason?.trim() || null,
        },
        created_by: adminId,
      };
    });
    await supabaseAdmin.from("artist_detection_logs").insert(logs);
  }

  return { rejectedCount: updated?.length || 0 };
}

// -----------------------------------------------------------------------------
// Backwards-compatible helpers for song_upload / bulk_import background hooks
// Stages candidates cleanly (never mutating existing artist data unapproved)
// -----------------------------------------------------------------------------

export async function enrichArtistProfile(
  artistId: string,
  options: { adminId?: string | null; source?: string } = {},
): Promise<EnrichmentResult> {
  try {
    const outcome = await detectArtistMissingFieldCandidates(artistId, {
      adminId: options.adminId || null,
    });

    if (outcome.status === "failed") {
      return {
        artistId,
        status: "failed",
        updatedFields: [],
        sources: [],
        error: outcome.error,
      };
    }

    if (outcome.status === "skipped_complete") {
      return {
        artistId,
        status: "skipped",
        updatedFields: [],
        sources: [],
      };
    }

    return {
      artistId,
      status: outcome.candidates.length > 0 ? "partial" : "skipped",
      updatedFields: outcome.candidates.map((c) => c.field_name),
      sources: Array.from(new Set(outcome.candidates.map((c) => c.source))),
    };
  } catch (err) {
    return {
      artistId,
      status: "failed",
      updatedFields: [],
      sources: [],
      error: err instanceof Error ? err.message : "Detection failed",
    };
  }
}

export async function enrichArtistsSafely(
  artistIds: string[],
  options: { adminId?: string | null; source?: string; maxCount?: number } = {},
): Promise<EnrichmentResult[]> {
  const uniqueIds = Array.from(new Set(artistIds)).slice(0, options.maxCount ?? 10);
  const results: EnrichmentResult[] = [];
  for (const id of uniqueIds) {
    const res = await enrichArtistProfile(id, options);
    results.push(res);
  }
  return results;
}
