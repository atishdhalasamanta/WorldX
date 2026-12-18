export type ArtistRole =
  | "primary"
  | "featured"
  | "collaborator"
  | "composer"
  | "producer"
  | "lyricist";

export interface ExtractedArtistCredit {
  rawName: string;
  normalizedName: string;
  compactKey: string;
  role: ArtistRole;
  roles: ArtistRole[];
}

export const ROLE_PRIORITY: Record<ArtistRole, number> = {
  primary: 0,
  collaborator: 1,
  featured: 2,
  composer: 3,
  producer: 4,
  lyricist: 5,
};

/**
 * Well-known artist/band/duo names that naturally contain separators (&, and, ,)
 * and must NOT be split into separate artists.
 */
export const PROTECTED_COMPOSITE_ARTISTS = new Set<string>([
  "above & beyond",
  "ajay-atul",
  "ajay - atul",
  "alex & sierra",
  "alison wonderland &",
  "angus & julia stone",
  "brooks & dunn",
  "carter &",
  "chase & status",
  "crosby, stills & nash",
  "crosby, stills, nash & young",
  "dan + shay",
  "daryl hall & john oates",
  "earth, wind & fire",
  "emerson, lake & palmer",
  "florence + the machine",
  "florence and the machine",
  "florida georgia line",
  "hall & oates",
  "haim",
  "hudson mohawke",
  "iron & wine",
  "jatin-lalit",
  "kalyanji-anandji",
  "kc and the sunshine band",
  "kool & the gang",
  "laxmikant-pyarelal",
  "macklemore & ryan lewis",
  "martha and the vandellas",
  "meet bros",
  "mumford & sons",
  "nadeem-shravan",
  "nicholas &",
  "of monsters and men",
  "peter, paul and mary",
  "polo & pan",
  "rahat fateh ali khan",
  "run the jewels",
  "sachin-jigar",
  "sajid-wajid",
  "salim-sulaiman",
  "salt-n-pepa",
  "shankar-ehsaan-loy",
  "she & him",
  "simon & garfunkel",
  "sly & the family stone",
  "sonny & cher",
  "tegan and sara",
  "the chainsmokers",
  "the mamas & the papas",
  "tom petty and the heartbreakers",
  "vishal & shekhar",
  "vishal-shekhar",
  "yoyo honey singh",
]);

const PLACEHOLDER_ARTIST_NAMES = new Set<string>([
  "",
  "null",
  "undefined",
  "n/a",
  "na",
  "none",
  "-",
  "--",
]);

/**
 * Normalizes an artist name for deterministic matching:
 * - NFKD Unicode decomposition + strip combining diacritics
 * - Normalize smart quotes and dashes
 * - Lowercase, collapse whitespace, trim
 */
export function normalizeArtistName(input: string): string {
  if (!input || typeof input !== "string") return "";
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Generates an alphanumeric-only skeleton for safe punctuation/initials matching
 * (e.g. "A.R. Rahman" -> "arrahman", "A R Rahman" -> "arrahman").
 */
export function compactArtistKey(input: string): string {
  return normalizeArtistName(input).replace(/[^a-z0-9]/g, "");
}

/**
 * Generates a clean SEO-friendly kebab-case slug from an artist display name.
 */
export function generateArtistSlug(name: string): string {
  const normalized = normalizeArtistName(name);
  const slug = normalized
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "artist";
}

/**
 * Standard Levenshtein edit distance for duplicate-warning similarity checks.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

/**
 * Similarity ratio between 0 and 1 using normalized names.
 */
export function artistNameSimilarity(a: string, b: string): number {
  const na = normalizeArtistName(a);
  const nb = normalizeArtistName(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const maxLen = Math.max(na.length, nb.length);
  const dist = levenshteinDistance(na, nb);
  return Math.max(0, 1 - dist / maxLen);
}

function isProtectedCompositeName(
  candidate: string,
  knownNamesSet?: Set<string>,
): boolean {
  const norm = normalizeArtistName(candidate);
  if (!norm) return false;
  if (PROTECTED_COMPOSITE_ARTISTS.has(norm)) return true;
  if (knownNamesSet && knownNamesSet.has(norm)) return true;
  return false;
}

/**
 * Splits a single artist segment on collaboration delimiters while respecting
 * known composite band/duo names in the database or protected set.
 */
export function splitArtistSegment(
  segment: string,
  knownNamesSet?: Set<string>,
): string[] {
  const trimmed = segment.replace(/\s+/g, " ").trim();
  if (!trimmed || PLACEHOLDER_ARTIST_NAMES.has(trimmed.toLowerCase())) {
    return [];
  }

  if (isProtectedCompositeName(trimmed, knownNamesSet)) {
    return [trimmed];
  }

  // First split on explicit collaboration punctuation: comma, semicolon, slash (with spaces), " x " / " × "
  const primaryParts = trimmed
    .split(/\s*[,;]\s*|\s+[x×]\s+|\s+\/\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);

  const results: string[] = [];
  for (const part of primaryParts) {
    if (isProtectedCompositeName(part, knownNamesSet)) {
      results.push(part);
      continue;
    }

    // Split on " & " or " and " only if it isn't a known composite name
    const andParts = part
      .split(/\s+&\s+|\s+and\s+/i)
      .map((s) => s.trim())
      .filter(Boolean);

    if (andParts.length > 1) {
      results.push(...andParts);
    } else {
      results.push(part);
    }
  }

  return results.filter(
    (name) => name.length > 0 && !PLACEHOLDER_ARTIST_NAMES.has(name.toLowerCase()),
  );
}

/**
 * Splits a main artist credit string into primary/collaborators and featured artists,
 * handling patterns such as:
 *   "Arijit Singh, Shilpa Rao feat. Badshah"
 *   "Alan Walker ft. Sabrina Carpenter & Farruko"
 *   "Pritam (feat. KK)"
 *   "Diljit Dosanjh x Sia"
 */
export function parseMainArtistCreditString(
  artistString: string,
  knownNamesSet?: Set<string>,
): Array<{ name: string; role: ArtistRole }> {
  if (!artistString || typeof artistString !== "string") return [];
  const trimmed = artistString.replace(/\s+/g, " ").trim();
  if (!trimmed || PLACEHOLDER_ARTIST_NAMES.has(trimmed.toLowerCase())) {
    return [];
  }

  if (isProtectedCompositeName(trimmed, knownNamesSet)) {
    return [{ name: trimmed, role: "primary" }];
  }

  const parsed: Array<{ name: string; role: ArtistRole }> = [];

  // Extract parenthetical/bracketed feat blocks like "(feat. X, Y)" or "[ft. X]"
  const parenFeatRegex = /[\(\[]\s*(?:feat\.?|ft\.?|featuring|with)\s+([^\)\]]+)[\)\]]/gi;
  const featuredParts: string[] = [];
  const mainWithoutParenFeat = trimmed
    .replace(parenFeatRegex, (_full, inner: string) => {
      featuredParts.push(inner);
      return " ";
    })
    .replace(/\s+/g, " ")
    .trim();

  // Split remaining string on inline "feat." / "ft." / "featuring" / "with"
  const inlineFeatSplit = mainWithoutParenFeat.split(
    /\s+(?:feat\.?|ft\.?|featuring)\s+/i,
  );
  const mainPart = inlineFeatSplit[0] ?? "";
  for (let i = 1; i < inlineFeatSplit.length; i++) {
    if (inlineFeatSplit[i]) featuredParts.push(inlineFeatSplit[i]);
  }

  const mainNames = splitArtistSegment(mainPart, knownNamesSet);
  mainNames.forEach((name, idx) => {
    parsed.push({
      name,
      role: idx === 0 ? "primary" : "collaborator",
    });
  });

  for (const featStr of featuredParts) {
    const featNames = splitArtistSegment(featStr, knownNamesSet);
    for (const name of featNames) {
      parsed.push({ name, role: "featured" });
    }
  }

  return parsed;
}

export interface ExtractSongArtistsInput {
  artist?: string | null;
  featured_artists?: string | null;
  composer?: string | null;
  producer?: string | null;
  lyricist?: string | null;
  manual_artists?: string[] | null;
  credits?: Array<{ role?: string; name?: string }> | null;
}

/**
 * Extracts and deduplicates all artist credits and their roles from song metadata.
 */
export function extractSongArtistCredits(
  input: ExtractSongArtistsInput,
  knownNamesSet?: Set<string>,
): ExtractedArtistCredit[] {
  const byKey = new Map<string, ExtractedArtistCredit>();

  const addCredit = (rawName: string, role: ArtistRole) => {
    const cleaned = rawName.replace(/\s+/g, " ").trim();
    if (!cleaned || PLACEHOLDER_ARTIST_NAMES.has(cleaned.toLowerCase())) return;
    const normalizedName = normalizeArtistName(cleaned);
    const compactKey = compactArtistKey(cleaned);
    if (!normalizedName) return;

    const dedupeKey = compactKey.length >= 4 ? compactKey : normalizedName;
    const existing = byKey.get(dedupeKey);
    if (existing) {
      if (!existing.roles.includes(role)) {
        existing.roles.push(role);
        existing.roles.sort((a, b) => ROLE_PRIORITY[a] - ROLE_PRIORITY[b]);
        existing.role = existing.roles[0];
      }
      return;
    }

    byKey.set(dedupeKey, {
      rawName: cleaned,
      normalizedName,
      compactKey,
      role,
      roles: [role],
    });
  };

  if (input.artist) {
    const mainParsed = parseMainArtistCreditString(input.artist, knownNamesSet);
    for (const item of mainParsed) {
      addCredit(item.name, item.role);
    }
  }

  if (Array.isArray(input.manual_artists)) {
    for (const raw of input.manual_artists) {
      if (typeof raw !== "string") continue;
      const parsed = parseMainArtistCreditString(raw, knownNamesSet);
      for (const item of parsed) {
        addCredit(
          item.name,
          byKey.size === 0 ? "primary" : item.role === "primary" ? "collaborator" : item.role,
        );
      }
    }
  }

  if (input.featured_artists) {
    const cleanedFeatured = input.featured_artists
      .replace(/^(?:feat\.?|ft\.?|featuring)\s+/i, "")
      .trim();
    for (const name of splitArtistSegment(cleanedFeatured, knownNamesSet)) {
      addCredit(name, "featured");
    }
  }

  if (input.composer) {
    for (const name of splitArtistSegment(input.composer, knownNamesSet)) {
      addCredit(name, "composer");
    }
  }

  if (input.producer) {
    for (const name of splitArtistSegment(input.producer, knownNamesSet)) {
      addCredit(name, "producer");
    }
  }

  if (input.lyricist) {
    for (const name of splitArtistSegment(input.lyricist, knownNamesSet)) {
      addCredit(name, "lyricist");
    }
  }

  if (Array.isArray(input.credits)) {
    for (const credit of input.credits) {
      if (!credit?.name) continue;
      const roleLower = (credit.role || "").toLowerCase();
      let mappedRole: ArtistRole | null = null;
      if (roleLower.includes("featured")) mappedRole = "featured";
      else if (roleLower.includes("producer")) mappedRole = "producer";
      else if (roleLower.includes("composer")) mappedRole = "composer";
      else if (roleLower.includes("lyric") || roleLower.includes("writer")) mappedRole = "lyricist";
      else if (roleLower.includes("performer") || roleLower.includes("vocal")) mappedRole = "primary";
      else if (roleLower.includes("collab")) mappedRole = "collaborator";

      if (mappedRole) {
        for (const name of splitArtistSegment(credit.name, knownNamesSet)) {
          addCredit(name, mappedRole);
        }
      }
    }
  }

  return Array.from(byKey.values()).sort(
    (a, b) => ROLE_PRIORITY[a.role] - ROLE_PRIORITY[b.role],
  );
}
