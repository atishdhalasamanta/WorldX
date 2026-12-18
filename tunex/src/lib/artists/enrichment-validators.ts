import { normalizeArtistName } from "./normalization";

export type SocialPlatform =
  | "instagram_url"
  | "facebook_url"
  | "youtube_url"
  | "twitter_url"
  | "threads_url"
  | "website_url";

export const DETECTABLE_FIELD_NAMES = [
  "photo_url",
  "banner_url",
  "cover_image_url",
  "bio",
  "country",
  "genres",
  "instagram_url",
  "facebook_url",
  "twitter_url",
  "youtube_url",
  "website_url",
  "threads_url",
] as const;

export type DetectableFieldName = (typeof DETECTABLE_FIELD_NAMES)[number];

export const DETECTABLE_FIELD_LABELS: Record<DetectableFieldName, string> = {
  photo_url: "Profile Image",
  banner_url: "Banner Image",
  cover_image_url: "Cover Image",
  bio: "Biography",
  country: "Country",
  genres: "Genres",
  instagram_url: "Instagram",
  facebook_url: "Facebook",
  twitter_url: "X / Twitter",
  youtube_url: "YouTube",
  website_url: "Official Website",
  threads_url: "Threads",
};

const PLACEHOLDER_STRINGS = new Set(["", "null", "undefined", "none", "n/a", "na", "-", "--"]);

export function isMissingFieldText(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value !== "string") return true;
  return PLACEHOLDER_STRINGS.has(value.trim().toLowerCase());
}

export function isFieldValueMissing(fieldName: DetectableFieldName, value: unknown): boolean {
  if (fieldName === "genres") {
    if (!Array.isArray(value)) return true;
    return value.filter((g) => typeof g === "string" && !isMissingFieldText(g)).length === 0;
  }
  return isMissingFieldText(value);
}

export function getMissingArtistFields(artist: {
  photo_url?: string | null;
  banner_url?: string | null;
  cover_image_url?: string | null;
  bio?: string | null;
  country?: string | null;
  genres?: string[] | null;
  instagram_url?: string | null;
  facebook_url?: string | null;
  twitter_url?: string | null;
  youtube_url?: string | null;
  website_url?: string | null;
  threads_url?: string | null;
}): DetectableFieldName[] {
  const missing: DetectableFieldName[] = [];
  for (const field of DETECTABLE_FIELD_NAMES) {
    if (isFieldValueMissing(field, artist[field])) {
      missing.push(field);
    }
  }
  return missing;
}

/**
 * Identifies image fields that are missing, invalid, OR invalidly reusing
 * the exact same underlying image asset as another slot on the same artist.
 */
export function getRepairableImageFields(artist: {
  photo_url?: string | null;
  banner_url?: string | null;
  cover_image_url?: string | null;
}): Array<"photo_url" | "banner_url" | "cover_image_url"> {
  const repairable: Array<"photo_url" | "banner_url" | "cover_image_url"> = [];
  const photo = artist.photo_url?.trim() || null;
  const banner = artist.banner_url?.trim() || null;
  const cover = artist.cover_image_url?.trim() || null;

  if (isFieldValueMissing("photo_url", photo) || !isValidImageCandidateUrl(photo)) {
    repairable.push("photo_url");
  }
  if (
    isFieldValueMissing("banner_url", banner) ||
    !isValidImageCandidateUrl(banner) ||
    hasSameUnderlyingImageAsset(photo, banner)
  ) {
    repairable.push("banner_url");
  }
  if (
    isFieldValueMissing("cover_image_url", cover) ||
    !isValidImageCandidateUrl(cover) ||
    hasSameUnderlyingImageAsset(photo, cover) ||
    hasSameUnderlyingImageAsset(banner, cover)
  ) {
    repairable.push("cover_image_url");
  }
  return repairable;
}

const BAD_IMAGE_FILENAME_PATTERNS = [
  /\.svg(?:$|\?)/i,
  /flag_of_/i,
  /commons-logo/i,
  /wikidata-logo/i,
  /wikipedia-logo/i,
  /signature/i,
  /autograph/i,
  /coat_of_arms/i,
  /no_image/i,
  /placeholder/i,
  /default-avatar/i,
  /000000-80-0-0\.jpg/i,
];

export function isValidImageCandidateUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return false;
  const pathWithQuery = `${parsed.pathname}${parsed.search}`;
  return !BAD_IMAGE_FILENAME_PATTERNS.some((p) => p.test(pathWithQuery));
}

export function isSafePublicWebsiteUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  const host = parsed.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    return false;
  }
  // Reject IP literals / private ranges
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":")) {
    return false;
  }
  return true;
}

const FAN_PAGE_PATTERNS = [
  /\bfan\b/i,
  /fanpage/i,
  /fanclub/i,
  /fan_club/i,
  /fansite/i,
  /unofficial/i,
  /tribute/i,
  /parody/i,
  /stanaccount/i,
  /(?:^|[._-])fc(?:$|[._-])/i,
  /(?:^|[._-])fp(?:$|[._-])/i,
  /(?:^|[._-])fans(?:$|[._-])/i,
  /(?:^|[._-])updates(?:$|[._-])/i,
  /(?:^|[._-])daily(?:$|[._-])/i,
  /(?:^|[._-])archive(?:$|[._-])/i,
];

const PLATFORM_DOMAINS: Record<Exclude<SocialPlatform, "website_url">, string[]> = {
  instagram_url: ["instagram.com", "www.instagram.com"],
  facebook_url: ["facebook.com", "www.facebook.com", "fb.com", "www.fb.com"],
  youtube_url: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
  twitter_url: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"],
  threads_url: ["threads.net", "www.threads.net", "threads.com", "www.threads.com"],
};

const BLOCKED_WEBSITE_HOSTS = new Set([
  "wikipedia.org",
  "en.wikipedia.org",
  "wikidata.org",
  "www.wikidata.org",
  "musicbrainz.org",
  "discogs.com",
  "www.discogs.com",
  "allmusic.com",
  "www.allmusic.com",
  "genius.com",
  "fandom.com",
  "wikia.com",
  "imdb.com",
  "www.imdb.com",
  "open.spotify.com",
  "music.apple.com",
  "soundcloud.com",
  "instagram.com",
  "www.instagram.com",
  "facebook.com",
  "www.facebook.com",
  "twitter.com",
  "x.com",
  "youtube.com",
  "www.youtube.com",
  "threads.net",
  "www.threads.net",
  "threads.com",
  "www.threads.com",
]);

export function isLikelyFanOrUnofficialUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return true;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return true;
  }

  const target = `${parsed.hostname}${parsed.pathname}`.toLowerCase();
  return FAN_PAGE_PATTERNS.some((pattern) => pattern.test(target));
}

export function normalizeAndValidatePlatformUrl(
  platform: SocialPlatform,
  rawUrl: string | null | undefined,
): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }
  parsed.protocol = "https:";

  if (isLikelyFanOrUnofficialUrl(parsed.toString())) {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (platform === "website_url") {
    if (BLOCKED_WEBSITE_HOSTS.has(host) || host.endsWith(".fandom.com") || host.endsWith(".wikipedia.org")) {
      return null;
    }
    if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
      return null;
    }
    return parsed.toString();
  }

  const allowedHosts = PLATFORM_DOMAINS[platform];
  if (!allowedHosts.includes(host)) {
    return null;
  }

  // Must have a non-root path for social profiles
  const pathClean = parsed.pathname.replace(/\/+$/, "");
  if (!pathClean || pathClean === "/") {
    return null;
  }

  // Reject generic search/explore/watch/playlist URLs on social networks
  if (/^\/(search|explore|watch|playlist|hashtag|intent|share|sharer\.php)/i.test(pathClean)) {
    return null;
  }

  if (platform === "twitter_url" && host.includes("twitter.com")) {
    parsed.hostname = "x.com";
  }

  if (platform === "threads_url") {
    parsed.hostname = "www.threads.com";
    const segments = pathClean.split("/").filter(Boolean);
    if (segments.length >= 1 && !segments[0].startsWith("@")) {
      parsed.pathname = `/@${segments[0]}`;
    } else if (segments.length >= 1) {
      parsed.pathname = `/${segments[0]}`;
    }
  }

  return parsed.toString();
}

const MUSIC_ENTITY_KEYWORDS = [
  "singer",
  "musician",
  "musical artist",
  "band",
  "rapper",
  "composer",
  "songwriter",
  "record producer",
  "music producer",
  "dj",
  "vocalist",
  "playback singer",
  "recording artist",
  "hip hop",
  "rock group",
  "pop group",
  "duo",
  "trio",
  "orchestra",
];

export function isVerifiedMusicWikipediaExtract(
  artistName: string,
  pageTitle: string,
  descriptionOrExtract: string,
): boolean {
  const normArtist = normalizeArtistName(artistName);
  const normTitle = normalizeArtistName(pageTitle.replace(/\s*\([^)]*\)\s*$/g, ""));

  // Page title (minus disambiguation parens) must match the artist name closely
  if (!normTitle || (normTitle !== normArtist && !normTitle.includes(normArtist) && !normArtist.includes(normTitle))) {
    return false;
  }

  const textLower = (descriptionOrExtract || "").toLowerCase();
  return MUSIC_ENTITY_KEYWORDS.some((kw) => textLower.includes(kw));
}

/**
 * Extracts a canonical underlying asset key so CDN/Cloudinary resize transforms
 * (e.g. w_600,h_600 vs w_1600,h_600 on the same Cloudinary source.jpg) are
 * recognized as the SAME underlying image asset.
 */
export function getCanonicalImageAssetKey(rawUrl: string | null | undefined): string {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname;

    // Cloudinary URLs: /<cloud>/image/upload/<optional_transforms>/<optional_version>/<public_id>.<ext>
    if (host.includes("res.cloudinary.com") && pathname.includes("/image/upload/")) {
      const afterUpload = pathname.split("/image/upload/")[1] || "";
      const segments = afterUpload.split("/").filter(Boolean);
      // Drop transformation segments (contain commas or key_val like c_fill, w_600, f_auto) and version v12345
      const assetSegments: string[] = [];
      let foundAsset = false;
      for (const seg of segments) {
        if (!foundAsset) {
          const isTransform =
            seg.includes(",") ||
            /^(?:c|w|h|g|q|f|ar|dpr|e|b|bo|co|fl|l|o|r|t|u|x|y|z)_[^/]+$/i.test(seg);
          const isVersion = /^v\d+$/.test(seg);
          if (isTransform || isVersion) continue;
          foundAsset = true;
        }
        assetSegments.push(seg);
      }
      if (assetSegments.length > 0) {
        const joined = assetSegments.join("/").replace(/\.(?:jpg|jpeg|png|webp|avif|gif)$/i, "");
        return `cloudinary:${joined.toLowerCase()}`;
      }
    }

    // Generic URL canonicalization (strip sizing query params)
    const strippedParams = new URLSearchParams(parsed.search);
    for (const k of ["w", "h", "width", "height", "size", "fit", "crop", "q", "quality", "auto"]) {
      strippedParams.delete(k);
    }
    const qs = strippedParams.toString();
    return `${host}${pathname.toLowerCase()}${qs ? `?${qs}` : ""}`;
  } catch {
    return trimmed.toLowerCase();
  }
}

/**
 * Checks whether two image URLs resolve to the exact same URL or underlying CDN asset.
 */
export function hasSameUnderlyingImageAsset(
  urlA: string | null | undefined,
  urlB: string | null | undefined,
): boolean {
  const a = (urlA || "").trim().toLowerCase();
  const b = (urlB || "").trim().toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;
  const keyA = getCanonicalImageAssetKey(urlA);
  const keyB = getCanonicalImageAssetKey(urlB);
  return Boolean(keyA && keyB && keyA === keyB);
}

/**
 * Ensures profile, banner, and cover image URLs are strictly distinct
 * (both exact URL and underlying Cloudinary/CDN source asset).
 */
export function areArtistImagesDistinct(images: {
  photo_url?: string | null;
  banner_url?: string | null;
  cover_image_url?: string | null;
}): boolean {
  const seenExact = new Set<string>();
  const seenCanonical = new Set<string>();
  for (const val of [images.photo_url, images.banner_url, images.cover_image_url]) {
    const clean = (val || "").trim().toLowerCase();
    if (!clean) continue;
    if (seenExact.has(clean)) return false;
    seenExact.add(clean);

    const canonical = getCanonicalImageAssetKey(val);
    if (canonical) {
      if (seenCanonical.has(canonical)) return false;
      seenCanonical.add(canonical);
    }
  }
  return true;
}

export type ImageIssueType =
  | "missing_photo"
  | "missing_banner"
  | "missing_cover"
  | "invalid_url"
  | "self_reused_asset"
  | "cross_artist_duplicate";

export interface ArtistImageIntegrityReport {
  artist_id: string;
  artist_name: string;
  artist_slug: string | null;
  photo_url: string | null;
  banner_url: string | null;
  cover_image_url: string | null;
  issues: ImageIssueType[];
  details: string[];
  shared_with_artists: Array<{
    artist_id: string;
    artist_name: string;
    field: "photo_url" | "banner_url" | "cover_image_url";
    shared_url: string;
  }>;
}

export function analyzeArtistImageIntegrity(
  artists: Array<{
    id: string;
    name: string;
    slug?: string | null;
    photo_url?: string | null;
    banner_url?: string | null;
    cover_image_url?: string | null;
  }>,
): {
  reports: ArtistImageIntegrityReport[];
  summary: {
    totalChecked: number;
    artistsWithIssues: number;
    missingPhoto: number;
    missingBanner: number;
    missingCover: number;
    invalidUrl: number;
    selfReusedAsset: number;
    crossArtistDuplicate: number;
  };
} {
  const assetOwners = new Map<
    string,
    Array<{
      artist_id: string;
      artist_name: string;
      field: "photo_url" | "banner_url" | "cover_image_url";
      url: string;
    }>
  >();

  for (const a of artists) {
    for (const field of ["photo_url", "banner_url", "cover_image_url"] as const) {
      if (isFieldValueMissing(field, a[field])) continue;
      const url = a[field]!.trim();
      const key = getCanonicalImageAssetKey(url) || url.toLowerCase();
      const list = assetOwners.get(key) || [];
      list.push({ artist_id: a.id, artist_name: a.name, field, url });
      assetOwners.set(key, list);
    }
  }

  const reports: ArtistImageIntegrityReport[] = [];
  const summary = {
    totalChecked: artists.length,
    artistsWithIssues: 0,
    missingPhoto: 0,
    missingBanner: 0,
    missingCover: 0,
    invalidUrl: 0,
    selfReusedAsset: 0,
    crossArtistDuplicate: 0,
  };

  for (const a of artists) {
    const issues = new Set<ImageIssueType>();
    const details: string[] = [];
    const sharedWith: ArtistImageIntegrityReport["shared_with_artists"] = [];

    const photo = isFieldValueMissing("photo_url", a.photo_url) ? null : a.photo_url!.trim();
    const banner = isFieldValueMissing("banner_url", a.banner_url) ? null : a.banner_url!.trim();
    const cover = isFieldValueMissing("cover_image_url", a.cover_image_url) ? null : a.cover_image_url!.trim();

    if (!photo) {
      issues.add("missing_photo");
      details.push("Missing profile image");
      summary.missingPhoto += 1;
    } else if (!isValidImageCandidateUrl(photo)) {
      issues.add("invalid_url");
      details.push("Profile image URL failed HTTPS/format safety check");
    }

    if (!banner) {
      issues.add("missing_banner");
      details.push("Missing banner image");
      summary.missingBanner += 1;
    } else if (!isValidImageCandidateUrl(banner)) {
      issues.add("invalid_url");
      details.push("Banner image URL failed HTTPS/format safety check");
    }

    if (!cover) {
      issues.add("missing_cover");
      details.push("Missing cover image");
      summary.missingCover += 1;
    } else if (!isValidImageCandidateUrl(cover)) {
      issues.add("invalid_url");
      details.push("Cover image URL failed HTTPS/format safety check");
    }

    if (issues.has("invalid_url")) {
      summary.invalidUrl += 1;
    }

    const samePhotoBanner = hasSameUnderlyingImageAsset(photo, banner);
    const samePhotoCover = hasSameUnderlyingImageAsset(photo, cover);
    const sameBannerCover = hasSameUnderlyingImageAsset(banner, cover);

    if (samePhotoBanner || samePhotoCover || sameBannerCover) {
      issues.add("self_reused_asset");
      summary.selfReusedAsset += 1;
      const pairs: string[] = [];
      if (samePhotoBanner) pairs.push("Profile & Banner");
      if (samePhotoCover) pairs.push("Profile & Cover");
      if (sameBannerCover) pairs.push("Banner & Cover");
      details.push(`Same underlying image reused across: ${pairs.join(", ")}`);
    }

    for (const field of ["photo_url", "banner_url", "cover_image_url"] as const) {
      const url = a[field]?.trim();
      if (!url) continue;
      const key = getCanonicalImageAssetKey(url) || url.toLowerCase();
      const others = (assetOwners.get(key) || []).filter((o) => o.artist_id !== a.id);
      if (others.length > 0) {
        issues.add("cross_artist_duplicate");
        for (const o of others) {
          if (!sharedWith.some((s) => s.artist_id === o.artist_id && s.field === o.field)) {
            sharedWith.push({
              artist_id: o.artist_id,
              artist_name: o.artist_name,
              field: o.field,
              shared_url: o.url,
            });
          }
        }
      }
    }

    if (issues.has("cross_artist_duplicate")) {
      summary.crossArtistDuplicate += 1;
      details.push(
        `Image shared with ${sharedWith.map((s) => s.artist_name).slice(0, 3).join(", ")}`,
      );
    }

    if (issues.size > 0) {
      summary.artistsWithIssues += 1;
      reports.push({
        artist_id: a.id,
        artist_name: a.name,
        artist_slug: a.slug ?? null,
        photo_url: photo,
        banner_url: banner,
        cover_image_url: cover,
        issues: Array.from(issues),
        details,
        shared_with_artists: sharedWith,
      });
    }
  }

  return { reports, summary };
}

export interface SocialPlatformVerificationEntry {
  url?: string | null;
  status?: string | null;
  source?: string | null;
  checked_at?: string | null;
}

const SOCIAL_PLATFORM_MAP: Array<{
  column: SocialPlatform;
  key: "instagram" | "facebook" | "youtube" | "twitter" | "threads" | "website";
}> = [
  { column: "instagram_url", key: "instagram" },
  { column: "facebook_url", key: "facebook" },
  { column: "youtube_url", key: "youtube" },
  { column: "twitter_url", key: "twitter" },
  { column: "threads_url", key: "threads" },
  { column: "website_url", key: "website" },
];

function normalizeComparableUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "").toLowerCase();
}

/**
 * Evaluates whether an artist has any social links and whether any populated
 * link lacks verified provenance. Merely having a URL does NOT count as verified.
 */
export function evaluateArtistSocialVerification(artist: {
  instagram_url?: string | null;
  facebook_url?: string | null;
  twitter_url?: string | null;
  youtube_url?: string | null;
  threads_url?: string | null;
  website_url?: string | null;
  metadata?: Record<string, unknown> | null;
}): {
  hasAnySocialUrl: boolean;
  hasUnverifiedSocials: boolean;
  verifiedPlatforms: string[];
  unverifiedPlatforms: string[];
} {
  const meta =
    artist.metadata && typeof artist.metadata === "object"
      ? (artist.metadata as Record<string, unknown>)
      : {};
  const sv =
    meta.social_verification && typeof meta.social_verification === "object"
      ? (meta.social_verification as Record<string, SocialPlatformVerificationEntry>)
      : {};

  const verifiedPlatforms: string[] = [];
  const unverifiedPlatforms: string[] = [];

  for (const { column, key } of SOCIAL_PLATFORM_MAP) {
    const raw = artist[column]?.trim();
    if (!raw) continue;

    if (isLikelyFanOrUnofficialUrl(raw) || !normalizeAndValidatePlatformUrl(column, raw)) {
      unverifiedPlatforms.push(key);
      continue;
    }

    const entry = sv[key];
    const entryUrl = typeof entry?.url === "string" ? entry.url.trim() : "";
    const isVerifiedEntry =
      entry?.status === "verified" &&
      Boolean(entry?.source?.trim()) &&
      Boolean(entryUrl) &&
      normalizeComparableUrl(entryUrl) === normalizeComparableUrl(raw);

    if (isVerifiedEntry) {
      verifiedPlatforms.push(key);
    } else {
      unverifiedPlatforms.push(key);
    }
  }

  const hasAnySocialUrl = verifiedPlatforms.length + unverifiedPlatforms.length > 0;
  return {
    hasAnySocialUrl,
    hasUnverifiedSocials: unverifiedPlatforms.length > 0,
    verifiedPlatforms,
    unverifiedPlatforms,
  };
}
