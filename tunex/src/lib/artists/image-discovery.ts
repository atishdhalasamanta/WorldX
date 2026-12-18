import { normalizeArtistName } from "./normalization";
import {
  isLikelyFanOrUnofficialUrl,
  isSafePublicWebsiteUrl,
  isVerifiedMusicWikipediaExtract,
  normalizeAndValidatePlatformUrl,
} from "./enrichment-validators";
import {
  type ImageSlot,
  dHashHammingDistance,
  doesImageFitSlot,
  fetchAndProbeImage,
  isBlockedImageSourceUrl,
  uploadImageUrlToCloudinaryUnsigned,
} from "./image-audit";

const USER_AGENT = "TuneXMusicPlatform/2.0 (https://tunex.app; admin@tunex.app)";

export interface ArtistForImageDiscovery {
  id: string;
  name: string;
  slug: string | null;
  country: string | null;
  genres: string[] | null;
  aliases: string[] | null;
  youtube_url: string | null;
  website_url: string | null;
  instagram_url: string | null;
  external_ids: Record<string, unknown> | null;
  photo_url: string | null;
  banner_url: string | null;
  cover_image_url: string | null;
}

export interface DiscoveredImageCandidate {
  slot: ImageSlot;
  sourceUrl: string;
  fallbackUrl?: string;
  sourceName: string;
  provenanceUrl: string;
  confidence: number;
  width: number | null;
  height: number | null;
  matchReason: string;
  license?: string;
  licenseUrl?: string;
  author?: string;
}

export interface UploadedVerifiedImage {
  slot: ImageSlot;
  sourceUrl: string;
  sourceName: string;
  provenanceUrl: string;
  cloudinaryUrl: string;
  cloudinaryPublicId: string;
  width: number;
  height: number;
  bytes: number;
  format: string;
  sha256: string;
  dhash: string | null;
  confidence: number;
  matchReason: string;
  license?: string;
  licenseUrl?: string;
  author?: string;
}

export interface GlobalImageUniquenessIndex {
  usedUrls: Set<string>;
  usedSha256: Set<string>;
  usedDHashes: string[];
}

const BAD_TITLE_KEYWORDS = [
  "album cover",
  "single cover",
  "cd cover",
  "vinyl",
  "logo",
  "wordmark",
  "signature",
  "autograph",
  "flyer",
  "screenshot",
  "flag of",
  "coat of arms",
  "map of",
  "grave",
  "tomb",
  "memorial",
  "cemetery",
  "plaque",
  "statue",
  "billboard",
  "racing",
  "motorsport",
  "race car",
  "graffiti",
  "street art",
  "mural",
  "newspaper",
  "merch",
  "sneaker",
  "wax figure",
  "bust of",
  "abandoned house",
  "birthplace",
  "residence",
  "headstone",
  "monument",
  "collage",
  "exhibit",
  "depression",
  "mental illness",
  "sheet music",
  "ticket",
  "microsoft",
  "certified professional",
  "software engineer",
  "politician",
  "cricketer",
  "footballer",
];

const MUSIC_CONTEXT_WORDS = [
  "singer",
  "musician",
  "concert",
  "live",
  "stage",
  "performing",
  "performed",
  "festival",
  "tour",
  "vocalist",
  "rapper",
  "dj",
  "band",
  "music",
  "composer",
  "songwriter",
  "grammy",
  "awards",
  "premiere",
  "performance",
  "glastonbury",
  "coachella",
  "lollapalooza",
  "sxsw",
  "reading",
  "bonnaroo",
  "primavera",
  "wembley",
  "arena",
  "amphitheater",
  "auditorium",
  "filmfare",
  "iifa",
  "acoustic",
  "tiny desk",
  "gig",
  "portrait",
  "red carpet",
];

const LINK_AGGREGATOR_HOSTS = new Set([
  "linktr.ee",
  "www.linktr.ee",
  "lnk.to",
  "ffm.to",
  "bio.link",
  "beacons.ai",
  "fanlink.to",
  "smarturl.it",
  "songwhip.com",
  "odesli.co",
  "komi.io",
  "www.komi.io",
  "hoo.be",
  "www.hoo.be",
  "solo.to",
  "campsite.bio",
  "ffm.bio",
  "www.ffm.bio",
  "taplink.cc",
  "lnk.bio",
]);

const hostLastCall = new Map<string, number>();
const HOST_GAP_MS: Record<string, number> = {
  "musicbrainz.org": 1150,
  "api.openverse.org": 1100,
  "en.wikipedia.org": 650,
  "commons.wikimedia.org": 650,
  "www.wikidata.org": 650,
  "api.deezer.com": 250,
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ");
}

function normalizeMatchText(input: string): string {
  const nfkc = decodeHtmlEntities(input).normalize("NFKC");
  return normalizeArtistName(nfkc);
}

async function politeFetchJson<T>(url: string, timeoutMs = 9000): Promise<T | null> {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const gap = HOST_GAP_MS[host] ?? 150;
    const wait = (hostLastCall.get(host) ?? 0) + gap - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    hostLastCall.set(host, Date.now());

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timer);
      if (res.ok) {
        try {
          return (await res.json()) as T;
        } catch {
          if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
            continue;
          }
          return null;
        }
      }
      if ((res.status === 429 || res.status >= 500) && attempt < 2) {
        const ra = Number(res.headers.get("retry-after") || "0");
        const delay = Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 6000) : 1500 * (attempt + 1);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      return null;
    } catch {
      clearTimeout(timer);
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      return null;
    }
  }
  return null;
}

async function politeFetchHtml(url: string, timeoutMs = 8000): Promise<string | null> {
  if (!isSafePublicWebsiteUrl(url)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const isYt = url.toLowerCase().includes("youtube.com");
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        ...(isYt ? { Cookie: "CONSENT=YES+cb.20210328-17-p0.en+FX+999; SOCS=CAI" } : {}),
      },
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (!ct.includes("text/html") && !ct.includes("application/xhtml")) return null;
    return (await res.text()).slice(0, isYt ? 4_000_000 : 900_000);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function getArtistTokens(artist: ArtistForImageDiscovery): string[] {
  const norm = normalizeMatchText(artist.name);
  const tokens = norm.split(/\s+/).filter((t) => t.length >= 2);
  return tokens.length > 0 ? tokens : [norm];
}

function hasBadSubjectKeywords(text: string): boolean {
  const spaced = decodeHtmlEntities(text).replace(/[_-]+/g, " ");
  if (
    /\b(car|truck|van|bus|sig|signature|postcard|ansichtkaart|flyer|logo|vinyl|badge|map|flag|ticket|merch|billboard|motorsport|racing|grave|tomb|memorial|cemetery|plaque|statue|mural|wax|couch|kouch|residence|birthplace|hotel|restaurant|museum|church|stamp|collage|monument|headstone|exhibit|street|avenue|boulevard)\b/i.test(
      spaced,
    )
  ) {
    return true;
  }
  // Reject artist-house / childhood-home / building exterior photos unless clearly a live concert venue (e.g. Opera House / House of Blues)
  if (
    /\b(house|home|building|theatre|theater|marquee)\b/i.test(spaced) &&
    !/\b(opera house|house of blues|concert|live|stage|performing|festival|tour)\b/i.test(spaced)
  ) {
    return true;
  }
  // Catch camelCase / compound filenames like KurtCobainHouse, KurtKouchPRM
  if (/(?:kurtcobainhouse|kouch|memorial|grave|tomb|statue|plaque|collage|mural|monument|headstone|birthplace|cemetery)/i.test(spaced)) {
    return true;
  }
  const normText = normalizeMatchText(text);
  return BAD_TITLE_KEYWORDS.some((kw) => normText.includes(kw));
}

function textMatchesArtistIdentity(text: string, artist: ArtistForImageDiscovery): boolean {
  if (hasBadSubjectKeywords(text)) return false;
  const normText = normalizeMatchText(text);
  if (!normText) return false;

  const primaryTokens = getArtistTokens(artist);
  if (primaryTokens.every((t) => normText.includes(t))) return true;

  for (const alias of artist.aliases || []) {
    const alTokens = normalizeMatchText(alias)
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    if (alTokens.length > 0 && alTokens.every((t) => normText.includes(t))) {
      return true;
    }
  }
  return false;
}

// -----------------------------------------------------------------------------
// MusicBrainz Lightweight Lookup for Missing Identifiers & Links
// -----------------------------------------------------------------------------

async function lookupMusicBrainzHints(artist: ArtistForImageDiscovery): Promise<{
  wikidataId?: string;
  wikipediaTitle?: string;
  commonsCategory?: string;
  websiteUrl?: string | null;
  youtubeUrl?: string | null;
  bandcampUrl?: string | null;
  soundcloudUrl?: string | null;
}> {
  const ext = (artist.external_ids || {}) as Record<string, string>;
  let mbid = ext.musicbrainz_id?.trim() || "";

  if (!mbid) {
    const searchUrl = `https://musicbrainz.org/ws/2/artist/?query=${encodeURIComponent(`artist:"${artist.name}"`)}&limit=5&fmt=json`;
    const searchJson = await politeFetchJson<{
      artists?: Array<{
        id: string;
        name: string;
        score?: number;
        country?: string;
        area?: { name?: string };
        aliases?: Array<{ name?: string }>;
      }>;
    }>(searchUrl);

    const targetNorm = normalizeMatchText(artist.name);
    const highConf = (searchJson?.artists || []).filter((c) => {
      if (Number(c.score ?? 0) < 90) return false;
      const nMatch = normalizeMatchText(c.name) === targetNorm;
      const aMatch = (c.aliases || []).some((a) => a.name && normalizeMatchText(a.name) === targetNorm);
      return nMatch || aMatch;
    });

    if (highConf.length === 1) {
      mbid = highConf[0].id;
    } else if (highConf.length > 1 && artist.country) {
      const targetC = artist.country.trim().toLowerCase();
      const byC = highConf.filter(
        (c) => c.area?.name?.toLowerCase() === targetC || c.country?.toLowerCase() === targetC,
      );
      if (byC.length === 1) mbid = byC[0].id;
    }
  }

  if (!mbid) return {};

  const detail = await politeFetchJson<{
    relations?: Array<{ type?: string; url?: { resource?: string } }>;
  }>(`https://musicbrainz.org/ws/2/artist/${encodeURIComponent(mbid)}?inc=url-rels&fmt=json`);

  let wikidataId: string | undefined;
  let wikipediaTitle: string | undefined;
  let commonsCategory: string | undefined;
  let websiteUrl: string | null = null;
  let youtubeUrl: string | null = null;
  let bandcampUrl: string | null = null;
  let soundcloudUrl: string | null = null;

  for (const rel of detail?.relations || []) {
    const resource = rel.url?.resource;
    if (!resource) continue;
    const t = (rel.type || "").toLowerCase();
    const resLow = resource.toLowerCase();
    if (t === "official homepage" && !websiteUrl) {
      websiteUrl = normalizeAndValidatePlatformUrl("website_url", resource);
    } else if (t === "wikidata") {
      const m = resource.match(/\/wiki\/(Q\d+)/i);
      if (m) wikidataId = m[1];
    } else if (t === "wikipedia") {
      const m = resource.match(/en\.wikipedia\.org\/wiki\/(.+)$/i);
      if (m) wikipediaTitle = decodeURIComponent(m[1].replace(/_/g, " "));
    } else if (t === "wikimedia commons" || t === "image") {
      const m = resource.match(/commons\.wikimedia\.org\/wiki\/Category:(.+)$/i);
      if (m) commonsCategory = decodeURIComponent(m[1].replace(/_/g, " "));
    } else if ((t === "youtube" || t === "video channel" || t === "social network") && !youtubeUrl) {
      const yt = normalizeAndValidatePlatformUrl("youtube_url", resource);
      if (yt) youtubeUrl = yt;
    } else if (!bandcampUrl && resLow.includes("bandcamp.com") && isSafePublicWebsiteUrl(resource)) {
      bandcampUrl = resource;
    } else if (!soundcloudUrl && resLow.includes("soundcloud.com/") && !isLikelyFanOrUnofficialUrl(resource)) {
      soundcloudUrl = resource;
    }
  }

  return {
    wikidataId,
    wikipediaTitle,
    commonsCategory,
    websiteUrl,
    youtubeUrl,
    bandcampUrl,
    soundcloudUrl,
  };
}

// -----------------------------------------------------------------------------
// Source 1: Wikipedia (extracts + pageimages + prop=images) + Wikidata + Commons
// -----------------------------------------------------------------------------

interface WikiAssetPool {
  portraitUrl: string | null;
  portraitProvenance: string | null;
  commonsImages: Array<{
    url: string;
    fallbackUrl?: string;
    provenanceUrl: string;
    width: number;
    height: number;
    title: string;
    license?: string;
    licenseUrl?: string;
    author?: string;
  }>;
  wikidataId?: string;
  commonsCategory?: string;
  websiteUrl?: string | null;
  labelWebsiteUrl?: string | null;
  youtubeUrl?: string | null;
  bandcampUrl?: string | null;
  soundcloudUrl?: string | null;
}

interface WikiQueryPage {
  missing?: string;
  title?: string;
  extract?: string;
  original?: { source?: string; width?: number; height?: number };
  thumbnail?: { source?: string; width?: number; height?: number };
  pageprops?: { wikibase_item?: string };
  images?: Array<{ title?: string }>;
  extlinks?: Array<{ "*"?: string }>;
}

interface CommonsPage {
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    width?: number;
    height?: number;
    size?: number;
    mime?: string;
    extmetadata?: {
      ImageDescription?: { value?: string };
      ObjectName?: { value?: string };
      Categories?: { value?: string };
      Artist?: { value?: string };
      Credit?: { value?: string };
      LicenseShortName?: { value?: string };
      LicenseUrl?: { value?: string };
      UsageTerms?: { value?: string };
    };
  }>;
}

async function fetchWikipediaAndCommonsPool(
  artist: ArtistForImageDiscovery,
): Promise<WikiAssetPool> {
  const ext = (artist.external_ids || {}) as Record<string, string>;
  const explicitTitle = ext.wikipedia_title?.trim();

  const tryWikiTitles = async (titles: string[]) => {
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages|pageprops|images|extlinks&exintro=1&explaintext=1&piprop=original|thumbnail&pithumbsize=1280&imlimit=30&ellimit=20&redirects=1&titles=${encodeURIComponent(titles.join("|"))}&format=json`;
    const wikiJson = await politeFetchJson<{ query?: { pages?: Record<string, WikiQueryPage> } }>(
      wikiUrl,
    );
    const pages = Object.values(wikiJson?.query?.pages || {}).filter(
      (p) => !("missing" in p && p.missing !== undefined) && p.title && p.extract,
    );
    return pages.find((p) => isVerifiedMusicWikipediaExtract(artist.name, p.title!, p.extract!));
  };

  const nameVariants = new Set<string>([artist.name]);
  // Collapse spaced initials like "A. R. Ameen" -> "A.R. Ameen"
  const collapsedDots = artist.name.replace(/([A-Za-z])\.\s+([A-Za-z]\.)/g, "$1.$2");
  if (collapsedDots !== artist.name) nameVariants.add(collapsedDots);
  // Handle slash-separated names like "Yusuf / Cat Stevens"
  if (artist.name.includes("/")) {
    for (const part of artist.name.split("/")) {
      const p = part.trim();
      if (p.length >= 3) nameVariants.add(p);
    }
  }
  for (const al of artist.aliases || []) {
    if (al && al.trim().length >= 3) nameVariants.add(al.trim());
  }

  const initialTitles = explicitTitle
    ? [explicitTitle]
    : Array.from(nameVariants).flatMap((n) => [
        n,
        `${n} (singer)`,
        `${n} (musician)`,
        `${n} (band)`,
        `${n} (group)`,
        `${n} (duo)`,
        `${n} (rapper)`,
        `${n} (composer)`,
        `${n} (Canadian band)`,
        `${n} (English group)`,
        `${n} (American band)`,
        `${n} (British singer)`,
        `${n} (American singer)`,
        `${n} (Indian singer)`,
      ]).slice(0, 30);

  let matched = await tryWikiTitles(initialTitles);

  if (!matched && !explicitTitle) {
    const searchName = Array.from(nameVariants).find((n) => n !== artist.name) || artist.name;
    const searchJson = await politeFetchJson<{
      query?: { search?: Array<{ title: string }> };
    }>(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(`"${searchName}" singer OR band OR musician OR composer`)}&srlimit=6&format=json`,
    );
    const variantNorms = new Set(Array.from(nameVariants).map((n) => normalizeMatchText(n)));
    const hits = (searchJson?.query?.search || [])
      .filter((h) => {
        const clean = normalizeMatchText(h.title.replace(/\s*\([^)]*\)\s*$/g, ""));
        return variantNorms.has(clean);
      })
      .map((h) => h.title);
    if (hits.length > 0) {
      matched = await tryWikiTitles(hits);
    }
  }

  let mbHints: Awaited<ReturnType<typeof lookupMusicBrainzHints>> = {};
  if (!matched || !ext.wikidata_id) {
    mbHints = await lookupMusicBrainzHints(artist);
    if (!matched && mbHints.wikipediaTitle) {
      matched = await tryWikiTitles([mbHints.wikipediaTitle]);
    }
  }

  let portraitUrl: string | null = null;
  let portraitProvenance: string | null = null;
  if (matched?.title) {
    const raw = matched.original?.source || matched.thumbnail?.source || null;
    const clean = raw ? raw.replace(/^http:\/\//, "https://") : null;
    if (clean && !isBlockedImageSourceUrl(clean)) {
      portraitUrl = clean;
      portraitProvenance = `https://en.wikipedia.org/wiki/${encodeURIComponent(matched.title.replace(/ /g, "_"))}`;
    }
  }

  const wikidataId = ext.wikidata_id?.trim() || matched?.pageprops?.wikibase_item || mbHints.wikidataId;
  let commonsCategory: string | undefined = mbHints.commonsCategory;
  let websiteUrl: string | null = mbHints.websiteUrl ?? null;
  let labelWebsiteUrl: string | null = null;
  let youtubeUrl: string | null = mbHints.youtubeUrl ?? null;
  const bandcampUrl: string | null = mbHints.bandcampUrl ?? null;
  const soundcloudUrl: string | null = mbHints.soundcloudUrl ?? null;
  let wikidataP18File: string | null = null;

  if (wikidataId) {
    const wdJson = await politeFetchJson<{
      entities?: Record<
        string,
        {
          claims?: Record<
            string,
            Array<{ mainsnak?: { datavalue?: { value?: string | { id?: string } } } }>
          >;
        }
      >;
    }>(`https://www.wikidata.org/wiki/Special:EntityData/${encodeURIComponent(wikidataId)}.json`);
    const claims = wdJson?.entities?.[wikidataId]?.claims;
    if (claims) {
      const getStr = (p: string) => {
        const v = claims[p]?.[0]?.mainsnak?.datavalue?.value;
        return typeof v === "string" ? v : undefined;
      };
      if (!commonsCategory && getStr("P373")) {
        commonsCategory = getStr("P373");
      }
      if (getStr("P18")) {
        wikidataP18File = `File:${getStr("P18")}`;
      }
      const web = getStr("P856");
      if (!websiteUrl && web && isSafePublicWebsiteUrl(web)) {
        websiteUrl = web;
      }
      if (!youtubeUrl) {
        const ytHandle = getStr("P11245");
        const ytChan = getStr("P2397");
        if (ytHandle) {
          youtubeUrl = `https://www.youtube.com/@${ytHandle.replace(/^@/, "")}`;
        } else if (ytChan) {
          youtubeUrl = `https://www.youtube.com/channel/${ytChan}`;
        }
      }
      // Record label (P264) -> fetch label's official website (P856)
      const labelEntityVal = claims["P264"]?.[0]?.mainsnak?.datavalue?.value;
      const labelQid =
        labelEntityVal && typeof labelEntityVal === "object" && "id" in labelEntityVal
          ? labelEntityVal.id
          : undefined;
      if (labelQid && /^Q\d+$/i.test(labelQid)) {
        const labelWd = await politeFetchJson<{
          entities?: Record<
            string,
            { claims?: Record<string, Array<{ mainsnak?: { datavalue?: { value?: string } } }>> }
          >;
        }>(`https://www.wikidata.org/wiki/Special:EntityData/${encodeURIComponent(labelQid)}.json`);
        const labelSite = labelWd?.entities?.[labelQid]?.claims?.["P856"]?.[0]?.mainsnak?.datavalue?.value;
        if (typeof labelSite === "string" && isSafePublicWebsiteUrl(labelSite)) {
          labelWebsiteUrl = labelSite;
        }
      }
    }
  }

  const commonsImages: WikiAssetPool["commonsImages"] = [];
  const seenTitles = new Set<string>();

  const stripTags = (s: string | undefined) =>
    decodeHtmlEntities((s || "").replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();

  const collectCommonsPages = (
    pagesObj: Record<string, CommonsPage> | undefined,
    mode: "verified_category" | "wiki_article" | "search",
  ) => {
    for (const page of Object.values(pagesObj || {})) {
      const title = page.title || "";
      if (!title || seenTitles.has(title)) continue;
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = (info.mime || "").toLowerCase();
      if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) continue;
      const w = Number(info.width ?? 0);
      const h = Number(info.height ?? 0);
      if (w < 400 || h < 300) continue;

      // Verify Wikimedia Commons license before considering the file
      const licShort = stripTags(info.extmetadata?.LicenseShortName?.value);
      const licTerms = stripTags(info.extmetadata?.UsageTerms?.value);
      const licUrl = (info.extmetadata?.LicenseUrl?.value || "").trim();
      const author =
        stripTags(info.extmetadata?.Artist?.value) ||
        stripTags(info.extmetadata?.Credit?.value) ||
        "Wikimedia Commons contributor";
      const licCombined = `${licShort} ${licTerms}`.toLowerCase();
      if (!licShort || /(fair use|non-free|all rights reserved|copyrighted|no license|restricted)/i.test(licCombined)) {
        continue;
      }

      const cleanTitle = title.replace(/^File:/i, "");
      const desc = stripTags(info.extmetadata?.ImageDescription?.value);
      const objName = stripTags(info.extmetadata?.ObjectName?.value);
      const cats = info.extmetadata?.Categories?.value?.replace(/\|/g, " ") || "";
      const metaText = `${cleanTitle} ${desc} ${objName}`;

      if (hasBadSubjectKeywords(cleanTitle) || hasBadSubjectKeywords(objName)) continue;
      if (mime === "image/png") {
        const tlPng = metaText.toLowerCase();
        if (!/(live|concert|stage|tour|festival|performing|on stage)/.test(tlPng)) continue;
      }

      if (mode === "search") {
        if (!textMatchesArtistIdentity(cleanTitle, artist)) continue;
        const tl = `${metaText} ${cats}`.toLowerCase();
        if (!MUSIC_CONTEXT_WORDS.some((kw) => tl.includes(kw))) continue;
      } else if (mode === "wiki_article") {
        // Article images: reject generic icons/maps/flags, accept if filename/description references artist or music performance
        if (hasBadSubjectKeywords(metaText)) continue;
        const normAll = normalizeMatchText(`${metaText} ${cats}`);
        const tokens = getArtistTokens(artist);
        const lastTok = tokens[tokens.length - 1];
        const hasMention =
          textMatchesArtistIdentity(metaText, artist) ||
          (lastTok.length >= 4 && normAll.includes(lastTok)) ||
          (artist.aliases || []).some((al) => {
            const at = normalizeMatchText(al);
            return at.length >= 4 && normAll.includes(at);
          });
        if (!hasMention) continue;
      } else {
        // verified_category (Wikidata P373): still require title/description/objectName to reference the artist (or category name) and reject objects/other acts
        const normAll = normalizeMatchText(metaText);
        const catTokens = normalizeMatchText((commonsCategory || "").replace(/\([^)]*\)/g, ""))
          .split(/\s+/)
          .filter((t) => t.length >= 2);
        const matchesCatTokens = catTokens.length > 0 && catTokens.every((t) => normAll.includes(t));
        if (!textMatchesArtistIdentity(metaText, artist) && !matchesCatTokens) {
          continue;
        }
        if (hasBadSubjectKeywords(desc)) {
          continue;
        }
      }

      const rawOrig = (info.url || "").replace(/^http:\/\//, "https://").split("?")[0];
      const rawThumb = (info.thumburl || "").replace(/^http:\/\//, "https://");
      const sizeBytes = Number(info.size ?? 0);
      // Prefer direct original when <= 9MB to avoid Wikimedia thumb 404s; otherwise use 1920px thumb with fallback
      const primary = sizeBytes > 0 && sizeBytes <= 9_000_000 && rawOrig ? rawOrig : rawThumb || rawOrig;
      const fallback = primary === rawThumb ? rawOrig : rawThumb || undefined;
      if (!primary || isBlockedImageSourceUrl(primary)) continue;

      seenTitles.add(title);
      commonsImages.push({
        url: primary,
        fallbackUrl: fallback && !isBlockedImageSourceUrl(fallback) ? fallback : undefined,
        provenanceUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
        width: w,
        height: h,
        title: cleanTitle,
        license: licShort,
        licenseUrl: licUrl || undefined,
        author: author.slice(0, 180),
      });
    }
  };

  if (commonsCategory) {
    const catTitle = commonsCategory.startsWith("Category:")
      ? commonsCategory
      : `Category:${commonsCategory}`;
    const catJson = await politeFetchJson<{ query?: { pages?: Record<string, CommonsPage> } }>(
      `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(catTitle)}&gcmtype=file&gcmlimit=50&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1920&format=json`,
    );
    collectCommonsPages(catJson?.query?.pages, "verified_category");

    // Check depth-1 concert/year/festival subcategories if direct category has < 4 landscape candidates
    const landscapeCount = commonsImages.filter((i) => i.width >= 1280 && i.height >= 720 && i.width / i.height >= 1.3).length;
    if (landscapeCount < 4) {
      const subJson = await politeFetchJson<{
        query?: { categorymembers?: Array<{ title: string }> };
      }>(
        `https://commons.wikimedia.org/w/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent(catTitle)}&cmtype=subcat&cmlimit=30&format=json`,
      );
      const goodSubcats = (subJson?.query?.categorymembers || [])
        .map((s) => s.title)
        .filter((t) => {
          const low = t.toLowerCase();
          if (
            /(memorial|grave|tomb|plaque|statue|house|bridge|guitar|film|discography|album|single|song|in art|street art|about a son|by country)/.test(
              low,
            )
          ) {
            return false;
          }
          return /(concert|live|festival|tour|stage|performing|by year|20\d\d|19\d\d|portrait|press|photo)/.test(low);
        })
        .slice(0, 8);

      for (const subTitle of goodSubcats) {
        const subFiles = await politeFetchJson<{ query?: { pages?: Record<string, CommonsPage> } }>(
          `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(subTitle)}&gcmtype=file&gcmlimit=35&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1920&format=json`,
        );
        collectCommonsPages(subFiles?.query?.pages, "verified_category");
      }
    }
  }

  // Wikipedia article embedded images + Wikidata P18
  const wikiFileTitles = new Set<string>(
    (matched?.images || [])
      .map((img) => img.title || "")
      .filter((t) => /\.(?:jpe?g|png|webp)$/i.test(t) && !hasBadSubjectKeywords(t)),
  );
  if (wikidataP18File) wikiFileTitles.add(wikidataP18File);
  if (wikiFileTitles.size > 0) {
    const batchTitles = Array.from(wikiFileTitles).slice(0, 25);
    const wpImgsJson = await politeFetchJson<{ query?: { pages?: Record<string, CommonsPage> } }>(
      `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(batchTitles.join("|"))}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1920&format=json`,
    );
    collectCommonsPages(wpImgsJson?.query?.pages, "wiki_article");
  }

  // Fallback Wikimedia Commons file search if < 4 landscape candidates
  const landscapeNow = commonsImages.filter((i) => i.width >= 1280 && i.height >= 720 && i.width / i.height >= 1.3).length;
  if (landscapeNow < 4) {
    for (const qName of Array.from(nameVariants).slice(0, 2)) {
      const srUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(`"${qName}"`)}&gsrlimit=30&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1920&format=json`;
      const srJson = await politeFetchJson<{ query?: { pages?: Record<string, CommonsPage> } }>(srUrl);
      collectCommonsPages(srJson?.query?.pages, "search");
    }
  }

  return {
    portraitUrl,
    portraitProvenance,
    commonsImages,
    wikidataId,
    commonsCategory,
    websiteUrl,
    labelWebsiteUrl,
    youtubeUrl,
    bandcampUrl,
    soundcloudUrl,
  };
}

// -----------------------------------------------------------------------------
// Source 2: Official YouTube Artist Channel (exact ytInitialData banner + avatar)
// -----------------------------------------------------------------------------

async function fetchYouTubeChannelImages(
  youtubeUrl: string,
  artist: ArtistForImageDiscovery,
): Promise<{
  avatarUrl: string | null;
  bannerUrl: string | null;
  provenanceUrl: string;
}> {
  if (isLikelyFanOrUnofficialUrl(youtubeUrl)) {
    return { avatarUrl: null, bannerUrl: null, provenanceUrl: youtubeUrl };
  }
  let normalizedYtUrl = youtubeUrl.trim();
  try {
    const u = new URL(normalizedYtUrl);
    if (u.hostname.toLowerCase() === "music.youtube.com" || u.hostname.toLowerCase() === "m.youtube.com") {
      u.hostname = "www.youtube.com";
      normalizedYtUrl = u.toString();
    }
  } catch {
    return { avatarUrl: null, bannerUrl: null, provenanceUrl: youtubeUrl };
  }

  const html = await politeFetchHtml(normalizedYtUrl);
  if (!html) return { avatarUrl: null, bannerUrl: null, provenanceUrl: normalizedYtUrl };

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const rawTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]).replace(/\s*-\s*YouTube\s*$/i, "").trim() : "";
  const titleLow = rawTitle.toLowerCase();

  // Reject fan/army/tribute YouTube channels even if stored previously
  if (/\b(army|fan\s?club|fan\s?page|fans|tribute|unofficial|parody|updates|archive)\b/i.test(titleLow)) {
    return { avatarUrl: null, bannerUrl: null, provenanceUrl: normalizedYtUrl };
  }

  // Verify channel matches artist name (with NFKC normalization) OR is the artist's explicitly stored official YouTube URL
  const normTitle = normalizeMatchText(rawTitle);
  const tokens = getArtistTokens(artist);
  const isStoredOfficialYt = Boolean(
    artist.youtube_url &&
      artist.youtube_url.trim().toLowerCase() === youtubeUrl.trim().toLowerCase(),
  );
  const isNameVerified =
    isStoredOfficialYt ||
    !rawTitle ||
    textMatchesArtistIdentity(rawTitle, artist) ||
    tokens.every((t) => normTitle.includes(t)) ||
    titleLow.includes("vevo") ||
    titleLow.includes("topic") ||
    normalizedYtUrl.toLowerCase().includes(artist.name.toLowerCase().replace(/[^a-z0-9]/g, ""));

  if (!isNameVerified) {
    return { avatarUrl: null, bannerUrl: null, provenanceUrl: normalizedYtUrl };
  }

  // Extract avatar
  const allYtImg =
    html.match(/https:\/\/yt3\.(?:googleusercontent|ggpht)\.com\/[a-zA-Z0-9_\-=/]+/g) || [];
  let avatarUrl: string | null = null;
  const avatarCand =
    allYtImg.find((u) => u.includes("=s900") || u.includes("=s800")) ||
    allYtImg.find((u) => u.includes("=s176"));
  if (avatarCand) {
    avatarUrl = `${avatarCand.split("=")[0]}=s900-c-k-c0x00ffffff-no-rj`;
  }

  // Extract channel's OWN banner from ytInitialData JSON blocks (never grab unrelated recommended banners)
  let bannerUrl: string | null = null;
  const bannerBlock =
    html.match(/"banner":\{"thumbnails":\[(.*?)\]\}/) ||
    html.match(/"imageBannerViewModel":\{"image":\{"sources":\[(.*?)\]\}/);

  if (bannerBlock) {
    const urls = [...bannerBlock[1].matchAll(/"url":"(https:[^"]+)"/g)].map((m) =>
      m[1].replace(/\\u0026/g, "&").replace(/\\\//g, "/"),
    );
    const base = urls[0]?.split("=")[0];
    if (base && /yt3\.(?:googleusercontent|ggpht)\.com/i.test(base)) {
      bannerUrl = `${base}=w2120-fcrop64=1,00000000ffffffff-k-c0xffffffff-no-nd-rj`;
    }
  }

  return { avatarUrl, bannerUrl, provenanceUrl: normalizedYtUrl };
}

// -----------------------------------------------------------------------------
// Source 3: Openverse CC Image API (strict name + music context + >=1280x720)
// -----------------------------------------------------------------------------

async function fetchOpenverseImages(
  artist: ArtistForImageDiscovery,
): Promise<
  Array<{
    url: string;
    provenanceUrl: string;
    width: number;
    height: number;
    title: string;
    license?: string;
    licenseUrl?: string;
    author?: string;
  }>
> {
  const out: Array<{
    url: string;
    provenanceUrl: string;
    width: number;
    height: number;
    title: string;
    license?: string;
    licenseUrl?: string;
    author?: string;
  }> = [];
  const seenUrls = new Set<string>();

  const queries = [artist.name, `${artist.name} concert`];
  if (getArtistTokens(artist).length === 1) {
    queries.push(`${artist.name} live`);
  }

  for (const qText of queries) {
    const apiUrl = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(qText)}&page_size=25&format=json`;
    const json = await politeFetchJson<{
      results?: Array<{
        id: string;
        title?: string;
        url?: string;
        foreign_landing_url?: string;
        width?: number;
        height?: number;
        license?: string;
        license_version?: string;
        license_url?: string;
        creator?: string;
        tags?: Array<{ name?: string }>;
      }>;
    }>(apiUrl);

    for (const item of json?.results || []) {
      if (!item.url || isBlockedImageSourceUrl(item.url)) continue;
      const cleanUrl = item.url.replace(/^http:\/\//, "https://");
      if (seenUrls.has(cleanUrl)) continue;
      const w = Number(item.width ?? 0);
      const h = Number(item.height ?? 0);
      if (w < 1150 || h < 600) continue;
      const ratio = w / h;
      if (ratio < 1.3 || ratio > 2.6) continue;

      const tagText = (item.tags || []).map((t) => t.name || "").join(" ");
      const combined = `${item.title || ""} ${tagText}`;
      if (!textMatchesArtistIdentity(combined, artist)) continue;

      const lower = combined.toLowerCase();
      const hasMusicContext =
        MUSIC_CONTEXT_WORDS.some((kw) => lower.includes(kw)) ||
        (cleanUrl.includes("wikimedia.org") && getArtistTokens(artist).length >= 2);
      if (!hasMusicContext) continue;

      const licLabel = item.license
        ? `${item.license.toUpperCase()}${item.license_version ? ` ${item.license_version}` : ""}`
        : undefined;

      seenUrls.add(cleanUrl);
      out.push({
        url: cleanUrl,
        provenanceUrl: item.foreign_landing_url || cleanUrl,
        width: w,
        height: h,
        title: item.title || artist.name,
        license: licLabel,
        licenseUrl: item.license_url,
        author: item.creator,
      });
    }
    if (out.length >= 4) break;
  }

  return out;
}

// -----------------------------------------------------------------------------
// Source 4: Official Artist Website Hero / Press / OG Images (+ Linktree resolver)
// -----------------------------------------------------------------------------

function extractImageUrlsFromWebsiteHtml(html: string, baseUrl: string): string[] {
  const urls = new Set<string>();
  const baseOrigin = (() => {
    try {
      return new URL(baseUrl).origin;
    } catch {
      return "";
    }
  })();

  const addUrl = (raw: string, allowSameHostFallback = false) => {
    try {
      let resolved = new URL(decodeHtmlEntities(raw.trim()), baseUrl).toString();
      // Unwrap Next.js image proxy URLs to get the original high-res asset
      const parsed = new URL(resolved);
      if (parsed.pathname.includes("/_next/image") && parsed.searchParams.get("url")) {
        resolved = new URL(parsed.searchParams.get("url")!, baseUrl).toString();
      }
      // Upgrade http:// -> https:// when extracted from an https:// official site
      if (resolved.startsWith("http://") && baseOrigin.startsWith("https://")) {
        resolved = resolved.replace(/^http:\/\//, "https://");
      }
      if (!isBlockedImageSourceUrl(resolved)) {
        if (
          !/(?:logo|icon|favicon|avatar|sprite|badge|1x1|pixel|blank|placeholder|social-icon|share-icon)/i.test(
            resolved,
          ) &&
          !/\/(?:spotify|apple-music|youtube|instagram|facebook|twitter)\.(?:png|webp|jpg|svg)/i.test(
            resolved,
          )
        ) {
          urls.add(resolved);
        }
      }
      if (allowSameHostFallback && baseOrigin) {
        const p2 = new URL(resolved);
        if (p2.origin !== baseOrigin && p2.pathname && p2.pathname !== "/") {
          const sameHost = `${baseOrigin}${p2.pathname}${p2.search}`;
          if (!isBlockedImageSourceUrl(sameHost)) urls.add(sameHost);
        }
      }
    } catch {
      // ignore invalid
    }
  };

  // 1. OpenGraph / Twitter meta (attribute order agnostic)
  const metaTagRegex = /<meta\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = metaTagRegex.exec(html)) !== null) {
    const tag = m[0];
    if (/(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image|twitter:image:src)["']/i.test(tag)) {
      const contentMatch = tag.match(/content=["']([^"']+)["']/i);
      if (contentMatch) addUrl(contentMatch[1], true);
    }
  }

  // 2. JSON-LD "image"
  const ldRegex = /"image"\s*:\s*(?:"(https?:[^"]+)"|\{\s*"[^"]*"\s*:\s*"(https?:[^"]+)")/gi;
  while ((m = ldRegex.exec(html)) !== null) addUrl(m[1] || m[2]);

  // 3. Large hero/banner <img> / <source> / <video poster>
  const imgRegex = /<(?:img|source|video)[^>]+(?:src|data-src|srcset|data-srcset|data-lazy-src|poster)=["']([^"']+)["']/gi;
  while ((m = imgRegex.exec(html)) !== null) {
    const rawAttr = m[1];
    const parts = rawAttr.split(",").map((p) => p.trim().split(/\s+/)[0]).filter(Boolean);
    const best = parts[parts.length - 1];
    if (best && (/\.(?:jpe?g|png|webp|avif)(?:\?|$)/i.test(best) || best.includes("/_next/image?"))) {
      addUrl(best);
    }
  }

  // 4. CSS background-image: url(...) and data-bg / data-background-image
  const bgRegex = /background-image\s*:\s*url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/gi;
  while ((m = bgRegex.exec(html)) !== null) {
    if (/\.(?:jpe?g|png|webp|avif)(?:\?|$)/i.test(m[1])) addUrl(m[1]);
  }
  const dataBgRegex = /data-(?:bg|background|background-image)=["']([^"']+)["']/gi;
  while ((m = dataBgRegex.exec(html)) !== null) {
    if (/\.(?:jpe?g|png|webp|avif)(?:\?|$)/i.test(m[1])) addUrl(m[1]);
  }

  return Array.from(urls).slice(0, 14);
}

function isParkedOrErrorPage(html: string, pageTitle: string): boolean {
  const combined = `${pageTitle} ${html.slice(0, 4000)}`.toLowerCase();
  return /(domain is for sale|buy this domain|this domain may be for sale|sedo domain|hugedomains|godaddy\.com|404 not found|page not found|just a moment\.\.\.|attention required!\s*\|\s*cloudflare)/i.test(
    combined,
  );
}

async function fetchOfficialWebsiteImages(
  websiteUrl: string,
  artist: ArtistForImageDiscovery,
): Promise<{
  images: Array<{ url: string; provenanceUrl: string }>;
  discoveredYoutubeUrl?: string | null;
  discoveredLabelUrls: string[];
  discoveredBandcampUrl?: string | null;
  discoveredSoundcloudUrl?: string | null;
}> {
  let targetUrl = websiteUrl;
  let host = "";
  try {
    host = new URL(websiteUrl).hostname.toLowerCase();
  } catch {
    return { images: [], discoveredLabelUrls: [] };
  }

  const html = await politeFetchHtml(websiteUrl);
  if (!html) return { images: [], discoveredLabelUrls: [] };

  let discoveredYoutubeUrl: string | null = null;
  let discoveredBandcampUrl: string | null = null;
  let discoveredSoundcloudUrl: string | null = null;
  const discoveredLabelUrls: string[] = [];

  const scanLinksForHints = (pageHtml: string, base: string) => {
    const hrefs = [...pageHtml.matchAll(/href=["'](https?:\/\/[^"']+)["']/gi)].map((x) =>
      decodeHtmlEntities(x[1]),
    );
    for (const link of hrefs) {
      if (!discoveredYoutubeUrl) {
        const yt = normalizeAndValidatePlatformUrl("youtube_url", link);
        if (yt && !isLikelyFanOrUnofficialUrl(yt)) discoveredYoutubeUrl = yt;
      }
      const low = link.toLowerCase();
      if (!discoveredBandcampUrl && low.includes("bandcamp.com") && isSafePublicWebsiteUrl(link)) {
        discoveredBandcampUrl = link;
      }
      if (!discoveredSoundcloudUrl && low.includes("soundcloud.com/") && !isLikelyFanOrUnofficialUrl(link)) {
        discoveredSoundcloudUrl = link;
      }
      try {
        const lHost = new URL(link).hostname.toLowerCase();
        const baseHost = new URL(base).hostname.toLowerCase();
        if (
          lHost !== baseHost &&
          !LINK_AGGREGATOR_HOSTS.has(lHost) &&
          isSafePublicWebsiteUrl(link) &&
          /(records|music|management|mgmt|agency|booking|label|epk|press)/i.test(link) &&
          !/(spotify|apple|amazon|deezer|tidal|youtube|instagram|facebook|twitter|tiktok|x\.com)/i.test(lHost)
        ) {
          if (!discoveredLabelUrls.includes(link)) discoveredLabelUrls.push(link);
        }
      } catch {
        // ignore
      }
    }
  };

  scanLinksForHints(html, websiteUrl);

  // If stored website_url is a link aggregator (linktr.ee, lnk.to, etc.), extract official YouTube & official website links
  if (LINK_AGGREGATOR_HOSTS.has(host)) {
    const hrefs = [...html.matchAll(/href=["'](https?:\/\/[^"']+)["']/gi)].map((x) =>
      decodeHtmlEntities(x[1]),
    );
    for (const link of hrefs) {
      try {
        const lHost = new URL(link).hostname.toLowerCase();
        const artistCompact = artist.name.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (
          !LINK_AGGREGATOR_HOSTS.has(lHost) &&
          artistCompact.length >= 4 &&
          lHost.replace(/[^a-z0-9]/g, "").includes(artistCompact)
        ) {
          targetUrl = link;
          break;
        }
      } catch {
        // ignore
      }
    }
    if (targetUrl === websiteUrl) {
      return {
        images: [],
        discoveredYoutubeUrl,
        discoveredLabelUrls: discoveredLabelUrls.slice(0, 3),
        discoveredBandcampUrl,
        discoveredSoundcloudUrl,
      };
    }
  }

  const siteHtml = targetUrl === websiteUrl ? html : await politeFetchHtml(targetUrl);
  if (!siteHtml) {
    return {
      images: [],
      discoveredYoutubeUrl,
      discoveredLabelUrls: discoveredLabelUrls.slice(0, 3),
      discoveredBandcampUrl,
      discoveredSoundcloudUrl,
    };
  }

  if (targetUrl !== websiteUrl) {
    scanLinksForHints(siteHtml, targetUrl);
  }

  const titleMatch = siteHtml.match(/<title>([^<]+)<\/title>/i);
  const pageTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]) : "";
  if (isParkedOrErrorPage(siteHtml, pageTitle)) {
    return {
      images: [],
      discoveredYoutubeUrl,
      discoveredLabelUrls: discoveredLabelUrls.slice(0, 3),
      discoveredBandcampUrl,
      discoveredSoundcloudUrl,
    };
  }

  const isStoredOfficialSite = Boolean(
    artist.website_url &&
      artist.website_url.trim().toLowerCase() === websiteUrl.trim().toLowerCase(),
  );
  if (!isStoredOfficialSite && pageTitle && !textMatchesArtistIdentity(pageTitle, artist)) {
    const siteHost = new URL(targetUrl).hostname.toLowerCase().replace(/[^a-z0-9]/g, "");
    const tokens = getArtistTokens(artist);
    if (!tokens.every((t) => siteHost.includes(t))) {
      return {
        images: [],
        discoveredYoutubeUrl,
        discoveredLabelUrls: discoveredLabelUrls.slice(0, 3),
        discoveredBandcampUrl,
        discoveredSoundcloudUrl,
      };
    }
  }

  const candidateUrls = extractImageUrlsFromWebsiteHtml(siteHtml, targetUrl);

  // Also check /press, /about, /bio, /media, /photos, /gallery, /epk, /tour, /live if linked on homepage
  if (candidateUrls.length < 4) {
    const subLinks = [
      ...siteHtml.matchAll(
        /href=["']([^"']*(?:\/press|\/about|\/bio|\/media|\/photos|\/gallery|\/epk|\/tour|\/live)[^"']*)["']/gi,
      ),
    ]
      .map((m) => m[1])
      .slice(0, 3);
    for (const rel of subLinks) {
      try {
        const subUrl = new URL(rel, targetUrl).toString();
        if (new URL(subUrl).hostname !== new URL(targetUrl).hostname) continue;
        const subHtml = await politeFetchHtml(subUrl, 6000);
        if (subHtml) {
          for (const u of extractImageUrlsFromWebsiteHtml(subHtml, subUrl)) {
            if (!candidateUrls.includes(u)) candidateUrls.push(u);
          }
        }
      } catch {
        // ignore
      }
    }
  }

  return {
    images: candidateUrls.slice(0, 10).map((url) => ({ url, provenanceUrl: targetUrl })),
    discoveredYoutubeUrl,
    discoveredLabelUrls: discoveredLabelUrls.slice(0, 3),
    discoveredBandcampUrl,
    discoveredSoundcloudUrl,
  };
}

// -----------------------------------------------------------------------------
// Source 4b: Official Record Label / Management Website + Bandcamp / SoundCloud
// -----------------------------------------------------------------------------

async function fetchLabelOrManagementImages(
  siteUrls: string[],
  artist: ArtistForImageDiscovery,
): Promise<Array<{ url: string; provenanceUrl: string }>> {
  const out: Array<{ url: string; provenanceUrl: string }> = [];
  const seenSites = new Set<string>();
  const slugHint = (artist.slug || "").toLowerCase();
  const tokens = getArtistTokens(artist);

  for (const rawSite of siteUrls.slice(0, 3)) {
    const cleanSite = rawSite.trim();
    if (!cleanSite || seenSites.has(cleanSite) || !isSafePublicWebsiteUrl(cleanSite)) continue;
    seenSites.add(cleanSite);

    const html = await politeFetchHtml(cleanSite, 7000);
    if (!html) continue;

    // If this is a multi-artist label/management site, try navigating to the artist's dedicated page
    let artistPageUrl = cleanSite;
    let artistHtml = html;
    const pageTitle0 = (html.match(/<title>([^<]+)<\/title>/i)?.[1] || "").trim();
    if (!textMatchesArtistIdentity(pageTitle0, artist)) {
      const hrefs = [...html.matchAll(/href=["']([^"']+)["']/gi)].map((m) => m[1]);
      const matchedHref = hrefs.find((h) => {
        const low = h.toLowerCase();
        return (
          (slugHint && slugHint.length >= 4 && low.includes(slugHint)) ||
          (tokens.length > 0 && tokens.every((t) => low.includes(t)))
        );
      });
      if (!matchedHref) continue;
      try {
        const resolved = new URL(matchedHref, cleanSite).toString();
        if (!isSafePublicWebsiteUrl(resolved)) continue;
        const sub = await politeFetchHtml(resolved, 7000);
        if (!sub) continue;
        artistPageUrl = resolved;
        artistHtml = sub;
      } catch {
        continue;
      }
    }

    const title = decodeHtmlEntities(artistHtml.match(/<title>([^<]+)<\/title>/i)?.[1] || "");
    const pageMatchesArtist = textMatchesArtistIdentity(title, artist) || textMatchesArtistIdentity(artistPageUrl, artist);

    for (const imgUrl of extractImageUrlsFromWebsiteHtml(artistHtml, artistPageUrl)) {
      if (pageMatchesArtist || textMatchesArtistIdentity(imgUrl, artist)) {
        out.push({ url: imgUrl, provenanceUrl: artistPageUrl });
      }
    }
  }
  return out.slice(0, 6);
}

async function fetchBandcampOrSoundcloudImages(
  profileUrls: Array<{ url: string; source: "bandcamp" | "soundcloud" }>,
  artist: ArtistForImageDiscovery,
): Promise<Array<{ url: string; provenanceUrl: string; sourceName: "bandcamp" | "soundcloud" }>> {
  const out: Array<{ url: string; provenanceUrl: string; sourceName: "bandcamp" | "soundcloud" }> = [];
  for (const item of profileUrls) {
    if (!item.url || !isSafePublicWebsiteUrl(item.url) || isLikelyFanOrUnofficialUrl(item.url)) continue;
    const html = await politeFetchHtml(item.url, 7000);
    if (!html) continue;
    const title = decodeHtmlEntities(html.match(/<title>([^<]+)<\/title>/i)?.[1] || "");
    if (title && !textMatchesArtistIdentity(title, artist)) continue;
    for (const imgUrl of extractImageUrlsFromWebsiteHtml(html, item.url)) {
      out.push({ url: imgUrl, provenanceUrl: item.url, sourceName: item.source });
    }
  }
  return out.slice(0, 6);
}

// -----------------------------------------------------------------------------
// Source 5: Deezer Exact-Match Artist Portrait
// -----------------------------------------------------------------------------

async function fetchDeezerPortrait(
  artist: ArtistForImageDiscovery,
): Promise<{ url: string; provenanceUrl: string } | null> {
  const json = await politeFetchJson<{
    data?: Array<{ id: number; name: string; link?: string; picture_xl?: string }>;
  }>(`https://api.deezer.com/search/artist?q=${encodeURIComponent(artist.name)}&limit=5`);

  const targetNorm = normalizeMatchText(artist.name);
  const exact = (json?.data || []).filter(
    (d) =>
      normalizeMatchText(d.name) === targetNorm &&
      d.picture_xl &&
      !isBlockedImageSourceUrl(d.picture_xl),
  );
  if (exact.length !== 1 || !exact[0].picture_xl) return null;

  return {
    url: exact[0].picture_xl,
    provenanceUrl: exact[0].link || `https://www.deezer.com/artist/${exact[0].id}`,
  };
}

// -----------------------------------------------------------------------------
// Coordinator: Discover, Validate, Upload to Cloudinary, and Verify Uniqueness
// -----------------------------------------------------------------------------

export async function discoverImageCandidatesForArtist(
  artist: ArtistForImageDiscovery,
  missingSlots: ImageSlot[],
): Promise<Record<ImageSlot, DiscoveredImageCandidate[]>> {
  const candidatesBySlot: Record<ImageSlot, DiscoveredImageCandidate[]> = {
    photo_url: [],
    banner_url: [],
    cover_image_url: [],
  };
  if (missingSlots.length === 0) return candidatesBySlot;

  const slotNeeds = new Set<ImageSlot>(missingSlots);

  // 1. Wikipedia / Wikidata / Wikimedia Commons / MusicBrainz
  const wikiPool = await fetchWikipediaAndCommonsPool(artist);

  if (slotNeeds.has("photo_url") && wikiPool.portraitUrl) {
    candidatesBySlot.photo_url.push({
      slot: "photo_url",
      sourceUrl: wikiPool.portraitUrl,
      sourceName: "wikipedia",
      provenanceUrl: wikiPool.portraitProvenance || "https://en.wikipedia.org",
      confidence: 0.94,
      width: null,
      height: null,
      matchReason: "Verified music artist portrait from Wikipedia",
    });
  }

  for (const img of wikiPool.commonsImages) {
    const ratio = img.width / img.height;
    if (slotNeeds.has("photo_url") && ratio >= 0.6 && ratio <= 1.5 && img.width >= 350) {
      candidatesBySlot.photo_url.push({
        slot: "photo_url",
        sourceUrl: img.url,
        fallbackUrl: img.fallbackUrl,
        sourceName: "wikimedia_commons",
        provenanceUrl: img.provenanceUrl,
        confidence: 0.9,
        width: img.width,
        height: img.height,
        matchReason: `Wikimedia Commons verified portrait (${img.width}x${img.height})`,
      });
    }
    if (doesImageFitSlot("banner_url", img.width, img.height).valid) {
      const hdBonus = img.width >= 1280 && img.height >= 720 ? 0.015 : 0;
      if (slotNeeds.has("banner_url")) {
        candidatesBySlot.banner_url.push({
          slot: "banner_url",
          sourceUrl: img.url,
          fallbackUrl: img.fallbackUrl,
          sourceName: "wikimedia_commons",
          provenanceUrl: img.provenanceUrl,
          confidence: 0.9 + hdBonus,
          width: img.width,
          height: img.height,
          matchReason: `Wikimedia Commons verified landscape photograph (${img.width}x${img.height})`,
          license: img.license,
          licenseUrl: img.licenseUrl,
          author: img.author,
        });
      }
      if (slotNeeds.has("cover_image_url")) {
        candidatesBySlot.cover_image_url.push({
          slot: "cover_image_url",
          sourceUrl: img.url,
          fallbackUrl: img.fallbackUrl,
          sourceName: "wikimedia_commons",
          provenanceUrl: img.provenanceUrl,
          confidence: 0.89 + hdBonus,
          width: img.width,
          height: img.height,
          matchReason: `Wikimedia Commons verified wide photograph (${img.width}x${img.height})`,
          license: img.license,
          licenseUrl: img.licenseUrl,
          author: img.author,
        });
      }
    }
  }

  // 2. Official Website Hero / Press / OG Images (and Linktree -> YouTube/Website/Label discovery)
  const webUrl = artist.website_url?.trim() || wikiPool.websiteUrl || null;
  let linktreeYtUrl: string | null = null;
  const labelSites: string[] = [];
  if (wikiPool.labelWebsiteUrl) labelSites.push(wikiPool.labelWebsiteUrl);
  let bandcampUrl = wikiPool.bandcampUrl || null;
  let soundcloudUrl = wikiPool.soundcloudUrl || null;

  if (webUrl) {
    const webData = await fetchOfficialWebsiteImages(webUrl, artist);
    linktreeYtUrl = webData.discoveredYoutubeUrl || null;
    for (const lu of webData.discoveredLabelUrls) {
      if (!labelSites.includes(lu)) labelSites.push(lu);
    }
    if (!bandcampUrl && webData.discoveredBandcampUrl) bandcampUrl = webData.discoveredBandcampUrl;
    if (!soundcloudUrl && webData.discoveredSoundcloudUrl) soundcloudUrl = webData.discoveredSoundcloudUrl;

    const probedWeb = await Promise.all(
      webData.images.map(async (wi) => ({
        wi,
        probe: await fetchAndProbeImage(wi.url, { timeoutMs: 7000 }),
      })),
    );
    for (const { wi, probe } of probedWeb) {
      if (!probe.ok || !probe.width || !probe.height) continue;
      const hdBonus = probe.width >= 1280 && probe.height >= 720 ? 0.015 : 0;
      if (slotNeeds.has("photo_url") && doesImageFitSlot("photo_url", probe.width, probe.height).valid) {
        candidatesBySlot.photo_url.push({
          slot: "photo_url",
          sourceUrl: wi.url,
          sourceName: "official_website",
          provenanceUrl: wi.provenanceUrl,
          confidence: 0.95,
          width: probe.width,
          height: probe.height,
          matchReason: `Official artist website photo (${probe.width}x${probe.height})`,
          license: "Official artist website",
          author: artist.name,
        });
      }
      if (doesImageFitSlot("banner_url", probe.width, probe.height).valid) {
        if (slotNeeds.has("banner_url")) {
          candidatesBySlot.banner_url.push({
            slot: "banner_url",
            sourceUrl: wi.url,
            sourceName: "official_website",
            provenanceUrl: wi.provenanceUrl,
            confidence: 0.96 + hdBonus,
            width: probe.width,
            height: probe.height,
            matchReason: `Official artist website landscape photo (${probe.width}x${probe.height})`,
            license: "Official artist website",
            author: artist.name,
          });
        }
        if (slotNeeds.has("cover_image_url")) {
          candidatesBySlot.cover_image_url.push({
            slot: "cover_image_url",
            sourceUrl: wi.url,
            sourceName: "official_website",
            provenanceUrl: wi.provenanceUrl,
            confidence: 0.95 + hdBonus,
            width: probe.width,
            height: probe.height,
            matchReason: `Official artist website cover photo (${probe.width}x${probe.height})`,
            license: "Official artist website",
            author: artist.name,
          });
        }
      }
    }
  }

  // 2b. Official Record Label / Management Website (Priority 2)
  const needsMoreBanner = slotNeeds.has("banner_url") && candidatesBySlot.banner_url.length < 2;
  const needsMoreCover = slotNeeds.has("cover_image_url") && candidatesBySlot.cover_image_url.length < 2;
  if (labelSites.length > 0 && (needsMoreBanner || needsMoreCover)) {
    const labelImgs = await fetchLabelOrManagementImages(labelSites, artist);
    const probedLabel = await Promise.all(
      labelImgs.map(async (li) => ({
        li,
        probe: await fetchAndProbeImage(li.url, { timeoutMs: 7000 }),
      })),
    );
    for (const { li, probe } of probedLabel) {
      if (!probe.ok || !probe.width || !probe.height) continue;
      const hdBonus = probe.width >= 1280 && probe.height >= 720 ? 0.015 : 0;
      if (doesImageFitSlot("banner_url", probe.width, probe.height).valid) {
        if (slotNeeds.has("banner_url")) {
          candidatesBySlot.banner_url.push({
            slot: "banner_url",
            sourceUrl: li.url,
            sourceName: "record_label_management",
            provenanceUrl: li.provenanceUrl,
            confidence: 0.94 + hdBonus,
            width: probe.width,
            height: probe.height,
            matchReason: `Official record label/management landscape photo (${probe.width}x${probe.height})`,
            license: "Official record label / management",
            author: artist.name,
          });
        }
        if (slotNeeds.has("cover_image_url")) {
          candidatesBySlot.cover_image_url.push({
            slot: "cover_image_url",
            sourceUrl: li.url,
            sourceName: "record_label_management",
            provenanceUrl: li.provenanceUrl,
            confidence: 0.93 + hdBonus,
            width: probe.width,
            height: probe.height,
            matchReason: `Official record label/management cover photo (${probe.width}x${probe.height})`,
            license: "Official record label / management",
            author: artist.name,
          });
        }
      }
    }
  }

  // 3. Verified Artist Social Profiles (YouTube Official Channel, Bandcamp, SoundCloud)
  const ytUrl = artist.youtube_url?.trim() || wikiPool.youtubeUrl || linktreeYtUrl || null;
  if (ytUrl && (slotNeeds.has("photo_url") || slotNeeds.has("banner_url") || slotNeeds.has("cover_image_url"))) {
    const yt = await fetchYouTubeChannelImages(ytUrl, artist);
    if (slotNeeds.has("photo_url") && yt.avatarUrl) {
      candidatesBySlot.photo_url.push({
        slot: "photo_url",
        sourceUrl: yt.avatarUrl,
        sourceName: "youtube_official",
        provenanceUrl: yt.provenanceUrl,
        confidence: 0.91,
        width: 900,
        height: 900,
        matchReason: "Official YouTube artist channel avatar",
      });
    }
      if (slotNeeds.has("banner_url") && yt.bannerUrl) {
        candidatesBySlot.banner_url.push({
          slot: "banner_url",
          sourceUrl: yt.bannerUrl,
          sourceName: "youtube_official",
          provenanceUrl: yt.provenanceUrl,
          confidence: 0.935,
          width: 2120,
          height: 1192,
          matchReason: "Official YouTube artist channel wide banner",
          license: "Official YouTube artist channel",
          author: artist.name,
        });
      }
      if (slotNeeds.has("cover_image_url") && yt.bannerUrl) {
        candidatesBySlot.cover_image_url.push({
          slot: "cover_image_url",
          sourceUrl: yt.bannerUrl,
          sourceName: "youtube_official",
          provenanceUrl: yt.provenanceUrl,
          confidence: 0.925,
          width: 2120,
          height: 1192,
          matchReason: "Official YouTube artist channel wide artwork",
          license: "Official YouTube artist channel",
          author: artist.name,
        });
      }
  }

  const extraSocialProfiles: Array<{ url: string; source: "bandcamp" | "soundcloud" }> = [];
  if (bandcampUrl) extraSocialProfiles.push({ url: bandcampUrl, source: "bandcamp" });
  if (soundcloudUrl) extraSocialProfiles.push({ url: soundcloudUrl, source: "soundcloud" });
  if (
    extraSocialProfiles.length > 0 &&
    ((slotNeeds.has("banner_url") && candidatesBySlot.banner_url.length < 2) ||
      (slotNeeds.has("cover_image_url") && candidatesBySlot.cover_image_url.length < 2))
  ) {
    const profileImgs = await fetchBandcampOrSoundcloudImages(extraSocialProfiles, artist);
    for (const pi of profileImgs) {
      const probe = await fetchAndProbeImage(pi.url, { timeoutMs: 7000 });
      if (!probe.ok || !probe.width || !probe.height) continue;
      if (doesImageFitSlot("banner_url", probe.width, probe.height).valid) {
        if (slotNeeds.has("banner_url")) {
          candidatesBySlot.banner_url.push({
            slot: "banner_url",
            sourceUrl: pi.url,
            sourceName: pi.sourceName,
            provenanceUrl: pi.provenanceUrl,
            confidence: 0.92,
            width: probe.width,
            height: probe.height,
            matchReason: `Verified ${pi.sourceName} artist header photo (${probe.width}x${probe.height})`,
          });
        }
        if (slotNeeds.has("cover_image_url")) {
          candidatesBySlot.cover_image_url.push({
            slot: "cover_image_url",
            sourceUrl: pi.url,
            sourceName: pi.sourceName,
            provenanceUrl: pi.provenanceUrl,
            confidence: 0.91,
            width: probe.width,
            height: probe.height,
            matchReason: `Verified ${pi.sourceName} artist cover photo (${probe.width}x${probe.height})`,
          });
        }
      }
    }
  }

  // 4. Openverse CC Photography (when landscape banner or cover still needs candidates)
  if (
    (slotNeeds.has("banner_url") && candidatesBySlot.banner_url.length < 2) ||
    (slotNeeds.has("cover_image_url") && candidatesBySlot.cover_image_url.length < 3)
  ) {
    const ovImages = await fetchOpenverseImages(artist);
    for (const ov of ovImages) {
      if (doesImageFitSlot("banner_url", ov.width, ov.height).valid) {
        const hdBonus = ov.width >= 1280 && ov.height >= 720 ? 0.015 : 0;
        if (slotNeeds.has("banner_url")) {
          candidatesBySlot.banner_url.push({
            slot: "banner_url",
            sourceUrl: ov.url,
            sourceName: "openverse",
            provenanceUrl: ov.provenanceUrl,
            confidence: 0.86 + hdBonus,
            width: ov.width,
            height: ov.height,
            matchReason: `Openverse verified artist concert/press photo (${ov.width}x${ov.height})`,
            license: ov.license,
            licenseUrl: ov.licenseUrl,
            author: ov.author,
          });
        }
        if (slotNeeds.has("cover_image_url")) {
          candidatesBySlot.cover_image_url.push({
            slot: "cover_image_url",
            sourceUrl: ov.url,
            sourceName: "openverse",
            provenanceUrl: ov.provenanceUrl,
            confidence: 0.85 + hdBonus,
            width: ov.width,
            height: ov.height,
            matchReason: `Openverse verified wide artist photo (${ov.width}x${ov.height})`,
            license: ov.license,
            licenseUrl: ov.licenseUrl,
            author: ov.author,
          });
        }
      }
    }
  }

  // 5. Deezer Portrait fallback ONLY for photo_url
  if (slotNeeds.has("photo_url") && candidatesBySlot.photo_url.length === 0) {
    const dz = await fetchDeezerPortrait(artist);
    if (dz) {
      candidatesBySlot.photo_url.push({
        slot: "photo_url",
        sourceUrl: dz.url,
        sourceName: "deezer",
        provenanceUrl: dz.provenanceUrl,
        confidence: 0.85,
        width: 1000,
        height: 1000,
        matchReason: "Exact-name single match on Deezer artist catalog",
      });
    }
  }

  return candidatesBySlot;
}

export async function discoverAndUploadMissingImagesForArtist(
  artist: ArtistForImageDiscovery,
  missingSlots: ImageSlot[],
  uniqueness: GlobalImageUniquenessIndex,
  options: {
    localExistingDHashes?: string[];
    localExistingSha256?: string[];
  } = {},
): Promise<{
  uploaded: Partial<Record<ImageSlot, UploadedVerifiedImage>>;
  leftBlank: ImageSlot[];
  failedUploads: Array<{ slot: ImageSlot; url: string; error: string }>;
  duplicatePreventedCount: number;
}> {
  const uploaded: Partial<Record<ImageSlot, UploadedVerifiedImage>> = {};
  const leftBlank: ImageSlot[] = [];
  const failedUploads: Array<{ slot: ImageSlot; url: string; error: string }> = [];
  let duplicatePreventedCount = 0;

  if (missingSlots.length === 0) {
    return { uploaded, leftBlank, failedUploads, duplicatePreventedCount };
  }

  const slotNeeds = new Set<ImageSlot>(missingSlots);
  const candidatesBySlot = await discoverImageCandidatesForArtist(artist, missingSlots);

  const localUsedUrls = new Set<string>(
    [artist.photo_url, artist.banner_url, artist.cover_image_url]
      .filter((u): u is string => Boolean(u && u.trim()))
      .map((u) => u.trim().toLowerCase()),
  );
  const localUsedSha256 = new Set<string>(options.localExistingSha256 || []);
  const localUsedDHashes: string[] = [...(options.localExistingDHashes || [])];

  const isVisuallyDuplicate = (
    sourceUrl: string,
    sha256: string | undefined,
    dhash: string | null | undefined,
  ): boolean => {
    const urlLow = sourceUrl.trim().toLowerCase();
    if (localUsedUrls.has(urlLow) || uniqueness.usedUrls.has(urlLow)) return true;
    if (sha256 && (localUsedSha256.has(sha256) || uniqueness.usedSha256.has(sha256))) {
      return true;
    }
    if (dhash) {
      for (const existing of localUsedDHashes) {
        if (dHashHammingDistance(dhash, existing) <= 5) return true;
      }
      for (const existing of uniqueness.usedDHashes) {
        if (dHashHammingDistance(dhash, existing) <= 5) return true;
      }
    }
    return false;
  };

  const slug = artist.slug || artist.id;

  for (const slot of ["photo_url", "banner_url", "cover_image_url"] as ImageSlot[]) {
    if (!slotNeeds.has(slot)) continue;
    const folderSuffix =
      slot === "photo_url" ? "profile" : slot === "banner_url" ? "banner" : "cover";
    const folder = `tunex/artists/${slug}/${folderSuffix}`;
    const cands = candidatesBySlot[slot].sort((a, b) => b.confidence - a.confidence);

    let satisfied = false;
    for (const cand of cands) {
      const urlsToTry = [cand.sourceUrl, ...(cand.fallbackUrl ? [cand.fallbackUrl] : [])];
      for (const tryUrl of urlsToTry) {
        if (
          localUsedUrls.has(tryUrl.trim().toLowerCase()) ||
          uniqueness.usedUrls.has(tryUrl.trim().toLowerCase())
        ) {
          duplicatePreventedCount += 1;
          continue;
        }

        const up = await uploadImageUrlToCloudinaryUnsigned({
          sourceUrl: tryUrl,
          folder,
          slot,
        });

        if (!up.success || !up.secureUrl || !up.publicId) {
          failedUploads.push({
            slot,
            url: tryUrl,
            error: up.error || "Upload failed",
          });
          continue;
        }

        if (isVisuallyDuplicate(tryUrl, up.sha256, up.dhash)) {
          duplicatePreventedCount += 1;
          continue;
        }

        localUsedUrls.add(tryUrl.trim().toLowerCase());
        localUsedUrls.add(up.secureUrl.trim().toLowerCase());
        uniqueness.usedUrls.add(tryUrl.trim().toLowerCase());
        uniqueness.usedUrls.add(up.secureUrl.trim().toLowerCase());
        if (up.sha256) {
          localUsedSha256.add(up.sha256);
          uniqueness.usedSha256.add(up.sha256);
        }
        if (up.dhash) {
          localUsedDHashes.push(up.dhash);
          uniqueness.usedDHashes.push(up.dhash);
        }

        uploaded[slot] = {
          slot,
          sourceUrl: tryUrl,
          sourceName: cand.sourceName,
          provenanceUrl: cand.provenanceUrl,
          cloudinaryUrl: up.secureUrl,
          cloudinaryPublicId: up.publicId,
          width: up.width || cand.width || 1600,
          height: up.height || cand.height || 900,
          bytes: up.bytes || 0,
          format: up.format || "jpg",
          sha256: up.sha256 || "",
          dhash: up.dhash ?? null,
          confidence: cand.confidence,
          matchReason: cand.matchReason,
          license: cand.license,
          licenseUrl: cand.licenseUrl,
          author: cand.author,
        };
        satisfied = true;
        break;
      }
      if (satisfied) break;
    }

    if (!satisfied) {
      leftBlank.push(slot);
    }
  }

  return { uploaded, leftBlank, failedUploads, duplicatePreventedCount };
}
