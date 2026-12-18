import type {
  ReleaseRadarItem,
  ReleaseRadarFilters,
  ReleaseRadarStats,
  ReleaseType,
  ReminderTiming,
} from "@/types/release-radar";

/**
 * Format a Date object or date-like string to YYYY-MM-DD
 */
export function formatIsoDateOnly(dateInput: string | Date | null | undefined): string {
  if (!dateInput) {
    const d = new Date();
    return d.toISOString().split("T")[0];
  }
  if (typeof dateInput === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      return dateInput;
    }
  }
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) {
    return new Date().toISOString().split("T")[0];
  }
  return d.toISOString().split("T")[0];
}

/**
 * Calculate days until release (positive = upcoming, 0 = today, negative = past)
 */
export function calculateDaysUntil(targetDateStr: string, referenceDateStr?: string): number {
  const ref = referenceDateStr ? new Date(referenceDateStr) : new Date();
  ref.setHours(0, 0, 0, 0);

  const target = new Date(targetDateStr);
  target.setHours(0, 0, 0, 0);

  const diffMs = target.getTime() - ref.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Determine release type from song metadata
 * Strictly adheres to requirement: do not label a track as an album release unless available metadata supports that classification.
 */
export function classifySongReleaseType(song: {
  album?: string | null;
  album_id?: string | null;
  tags?: string[] | null;
  title?: string;
}): ReleaseType {
  const title = (song.title || "").toLowerCase();
  const tags = (song.tags || []).map((t) => t.toLowerCase());

  if (tags.includes("ep") || title.includes(" - ep") || title.includes(" (ep)")) {
    return "ep";
  }

  // Only classified as album if it's explicitly tied to an album
  if (song.album_id || (song.album && song.album.trim().length > 0)) {
    return "album";
  }

  return "single";
}

/**
 * Validate release reminder input payload
 */
export function validateReminderInput(input: {
  releaseId?: unknown;
  releaseType?: unknown;
  title?: unknown;
  artistName?: unknown;
  releaseDate?: unknown;
  timing?: unknown;
}): {
  isValid: boolean;
  error?: string;
  data?: {
    releaseId: string;
    releaseType: ReleaseType;
    title: string;
    artistName: string;
    releaseDate: string;
    timing: ReminderTiming;
  };
} {
  if (!input || typeof input !== "object") {
    return { isValid: false, error: "Invalid payload: object expected" };
  }

  if (typeof input.releaseId !== "string" || !input.releaseId.trim()) {
    return { isValid: false, error: "releaseId is required" };
  }

  if (typeof input.title !== "string" || !input.title.trim()) {
    return { isValid: false, error: "title is required" };
  }

  if (typeof input.artistName !== "string" || !input.artistName.trim()) {
    return { isValid: false, error: "artistName is required" };
  }

  if (typeof input.releaseDate !== "string" || !input.releaseDate.trim()) {
    return { isValid: false, error: "releaseDate is required" };
  }

  const dateIso = formatIsoDateOnly(input.releaseDate);
  const daysUntil = calculateDaysUntil(dateIso);
  if (daysUntil < 0) {
    return { isValid: false, error: "Cannot set reminders for past releases" };
  }

  const validTypes: ReleaseType[] = ["single", "album", "ep"];
  const releaseType: ReleaseType =
    typeof input.releaseType === "string" && validTypes.includes(input.releaseType as ReleaseType)
      ? (input.releaseType as ReleaseType)
      : "single";

  const timing: ReminderTiming =
    input.timing === "one_day_before" ? "one_day_before" : "on_release";

  return {
    isValid: true,
    data: {
      releaseId: input.releaseId.trim(),
      releaseType,
      title: input.title.trim().slice(0, 150),
      artistName: input.artistName.trim().slice(0, 150),
      releaseDate: dateIso,
      timing,
    },
  };
}

/**
 * Filter and sort release radar items
 */
export function filterAndSortReleaseItems(
  items: ReleaseRadarItem[],
  filters: ReleaseRadarFilters
): ReleaseRadarItem[] {
  let filtered = [...items];

  // Tab filter
  if (filters.tab === "new") {
    filtered = filtered.filter((i) => i.status === "released");
  } else if (filters.tab === "upcoming") {
    filtered = filtered.filter((i) => i.status === "upcoming");
  } else if (filters.tab === "my-artists") {
    filtered = filtered.filter((i) => i.isFollowedArtist);
  }
  // "calendar" tab includes all releases for full chronological overview

  // Release type filter
  if (filters.type && filters.type !== "all") {
    filtered = filtered.filter((i) => i.type === filters.type);
  }

  // Artist ID filter
  if (filters.artistId) {
    filtered = filtered.filter(
      (i) => i.artistId === filters.artistId || (i.artistIds && i.artistIds.includes(filters.artistId!))
    );
  }

  // Search filter
  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    filtered = filtered.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.artist.toLowerCase().includes(q) ||
        (i.albumName && i.albumName.toLowerCase().includes(q))
    );
  }

  // Date range filter
  if (filters.startDate) {
    const start = formatIsoDateOnly(filters.startDate);
    filtered = filtered.filter((i) => i.releaseDate >= start);
  }

  if (filters.endDate) {
    const end = formatIsoDateOnly(filters.endDate);
    filtered = filtered.filter((i) => i.releaseDate <= end);
  }

  // Sorting
  const sort = filters.sort || (filters.tab === "upcoming" ? "release_date_asc" : "release_date_desc");

  filtered.sort((a, b) => {
    switch (sort) {
      case "release_date_asc":
        return a.releaseDate.localeCompare(b.releaseDate) || a.title.localeCompare(b.title);
      case "release_date_desc":
        return b.releaseDate.localeCompare(a.releaseDate) || a.title.localeCompare(b.title);
      case "title_asc":
        return a.title.localeCompare(b.title);
      case "artist_asc":
        return a.artist.localeCompare(b.artist);
      default:
        return b.releaseDate.localeCompare(a.releaseDate);
    }
  });

  return filtered;
}

/**
 * Calculate release stats
 */
export function calculateReleaseStats(
  items: ReleaseRadarItem[],
  followedArtistsCount: number,
  activeRemindersCount: number
): ReleaseRadarStats {
  const totalReleases = items.length;
  const newReleasesCount = items.filter((i) => i.status === "released").length;
  const upcomingReleasesCount = items.filter((i) => i.status === "upcoming").length;

  return {
    totalReleases,
    newReleasesCount,
    upcomingReleasesCount,
    followedArtistsCount,
    activeRemindersCount,
  };
}
