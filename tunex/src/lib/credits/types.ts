export type CreditRoleCategory =
  | "singer"
  | "featured_artist"
  | "composer"
  | "producer"
  | "lyricist"
  | "songwriter"
  | "arranger"
  | "remixer";

export type CreditVerificationStatus =
  | "verified"
  | "unverified"
  | "pending_review"
  | "disputed";

export interface CreditRoleMeta {
  value: CreditRoleCategory;
  label: string;
  pluralLabel: string;
  shortLabel: string;
  isCore: boolean;
  description: string;
  badgeClass: string;
}

export const CREDIT_ROLE_CATEGORIES: readonly CreditRoleMeta[] = [
  {
    value: "singer",
    label: "Singer",
    pluralLabel: "Singers",
    shortLabel: "Vocal",
    isCore: true,
    description: "Lead vocalists, playback singers & primary performers",
    badgeClass: "border-cyan-500/35 bg-cyan-500/10 text-cyan-300",
  },
  {
    value: "featured_artist",
    label: "Featured Artist",
    pluralLabel: "Featured Artists",
    shortLabel: "Feat.",
    isCore: false,
    description: "Guest vocalists & featured appearances",
    badgeClass: "border-sky-500/35 bg-sky-500/10 text-sky-300",
  },
  {
    value: "composer",
    label: "Composer",
    pluralLabel: "Composers",
    shortLabel: "Comp.",
    isCore: true,
    description: "Music composition, score & musical direction",
    badgeClass: "border-amber-500/35 bg-amber-500/10 text-amber-300",
  },
  {
    value: "producer",
    label: "Producer",
    pluralLabel: "Producers",
    shortLabel: "Prod.",
    isCore: true,
    description: "Track production, sound design & executive production",
    badgeClass: "border-violet-500/35 bg-violet-500/10 text-violet-300",
  },
  {
    value: "lyricist",
    label: "Lyricist",
    pluralLabel: "Lyricists",
    shortLabel: "Lyrics",
    isCore: true,
    description: "Lyrics author & poetic credits",
    badgeClass: "border-indigo-500/35 bg-indigo-500/10 text-indigo-300",
  },
  {
    value: "songwriter",
    label: "Songwriter",
    pluralLabel: "Songwriters",
    shortLabel: "Writer",
    isCore: false,
    description: "Combined songwriting, melody & topline credits",
    badgeClass: "border-fuchsia-500/35 bg-fuchsia-500/10 text-fuchsia-300",
  },
  {
    value: "arranger",
    label: "Arranger",
    pluralLabel: "Arrangers",
    shortLabel: "Arr.",
    isCore: false,
    description: "Orchestral, vocal & instrumental arrangement",
    badgeClass: "border-teal-500/35 bg-teal-500/10 text-teal-300",
  },
  {
    value: "remixer",
    label: "Remixer",
    pluralLabel: "Remixers",
    shortLabel: "Remix",
    isCore: false,
    description: "Official remix & re-production credits",
    badgeClass: "border-rose-500/35 bg-rose-500/10 text-rose-300",
  },
] as const;

export const CORE_CREDIT_ROLES: readonly CreditRoleCategory[] = [
  "singer",
  "composer",
  "producer",
  "lyricist",
] as const;

export const ALL_CREDIT_ROLES: readonly CreditRoleCategory[] =
  CREDIT_ROLE_CATEGORIES.map((r) => r.value);

export function getCreditRoleMeta(role: string): CreditRoleMeta {
  const found = CREDIT_ROLE_CATEGORIES.find((r) => r.value === role);
  return (
    found || {
      value: "singer",
      label: role,
      pluralLabel: role,
      shortLabel: role,
      isCore: false,
      description: "",
      badgeClass: "border-slate-600/40 bg-slate-800/60 text-slate-300",
    }
  );
}

export const CREDIT_SOURCES: ReadonlyArray<{ value: string; label: string }> = [
  { value: "official_label", label: "Official Label / Liner Notes" },
  { value: "spotify", label: "Spotify Credits" },
  { value: "apple_music", label: "Apple Music" },
  { value: "tidal", label: "Tidal Credits" },
  { value: "musicbrainz", label: "MusicBrainz" },
  { value: "discogs", label: "Discogs" },
  { value: "youtube_music", label: "YouTube Music" },
  { value: "film_credits", label: "Film / Soundtrack Credits" },
  { value: "song_metadata", label: "Song Metadata" },
  { value: "legacy_song_artists", label: "Legacy song_artists" },
  { value: "manual_admin", label: "Manual Admin Entry" },
];

export function getCreditSourceLabel(source: string | null | undefined): string {
  if (!source) return "Manual Admin Entry";
  const found = CREDIT_SOURCES.find((s) => s.value === source);
  return found ? found.label : source.replace(/_/g, " ");
}

export const VERIFICATION_STATUS_META: Record<
  CreditVerificationStatus,
  { label: string; badgeClass: string }
> = {
  verified: {
    label: "Verified",
    badgeClass: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
  },
  unverified: {
    label: "Unverified",
    badgeClass: "border-amber-500/35 bg-amber-500/15 text-amber-300",
  },
  pending_review: {
    label: "Pending Review",
    badgeClass: "border-cyan-500/35 bg-cyan-500/15 text-cyan-300",
  },
  disputed: {
    label: "Disputed",
    badgeClass: "border-rose-500/35 bg-rose-500/15 text-rose-300",
  },
};

export interface SongCreditRecord {
  id: string;
  song_id: string;
  artist_id: string | null;
  contributor_name: string;
  normalized_name: string;
  role_category: CreditRoleCategory;
  official_role: string;
  source: string;
  source_url: string | null;
  verification_status: CreditVerificationStatus;
  verified_by: string | null;
  verified_at: string | null;
  position: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  artist?: {
    id: string;
    name: string;
    display_name: string | null;
    slug: string | null;
    photo_url: string | null;
    is_verified: boolean;
    verification_status: string | null;
  } | null;
}

export interface SongCreditInput {
  id?: string | null;
  artist_id?: string | null;
  contributor_name: string;
  role_category: CreditRoleCategory;
  official_role: string;
  source: string;
  source_url?: string | null;
  verification_status: CreditVerificationStatus;
  position: number;
  notes?: string | null;
}

export function normalizeCreditContributorName(input: string): string {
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

export function findDuplicateCreditConflicts(
  credits: Array<{
    artist_id?: string | null;
    contributor_name: string;
    role_category: CreditRoleCategory;
  }>,
): string[] {
  const seenArtistRole = new Set<string>();
  const seenNameRole = new Set<string>();
  const errors: string[] = [];

  for (const c of credits) {
    const cleanName = c.contributor_name.replace(/\s+/g, " ").trim();
    const norm = normalizeCreditContributorName(cleanName);
    if (!cleanName || !norm) {
      errors.push("Contributor name cannot be empty.");
      continue;
    }

    let hasArtistConflict = false;
    if (c.artist_id) {
      const artistKey = `${c.role_category}::artist::${c.artist_id}`;
      if (seenArtistRole.has(artistKey)) {
        errors.push(
          `Duplicate linked artist "${cleanName}" in role ${getCreditRoleMeta(c.role_category).label}.`,
        );
        hasArtistConflict = true;
      }
      seenArtistRole.add(artistKey);
    }

    const nameKey = `${c.role_category}::name::${norm}`;
    if (!hasArtistConflict && seenNameRole.has(nameKey)) {
      errors.push(
        `Duplicate contributor "${cleanName}" in role ${getCreditRoleMeta(c.role_category).label}.`,
      );
    }
    seenNameRole.add(nameKey);
  }

  return Array.from(new Set(errors));
}
