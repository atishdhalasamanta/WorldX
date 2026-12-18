export type ReleaseType = "single" | "album" | "ep";
export type ReleaseStatus = "released" | "upcoming";
export type ReminderTiming = "on_release" | "one_day_before";

export interface ReleaseRadarItem {
  id: string; // song ID or album ID
  type: ReleaseType;
  title: string;
  artist: string;
  artistId?: string | null;
  artistIds?: string[];
  artistSlug?: string | null;
  artistPhotoUrl?: string | null;
  coverUrl?: string | null;
  releaseDate: string; // YYYY-MM-DD
  status: ReleaseStatus;
  isPlayable: boolean; // only true if released AND valid audio_url exists
  audioUrl?: string | null;
  duration?: number;
  genre?: string;
  albumName?: string | null;
  albumId?: string | null;
  isFollowedArtist?: boolean;
  hasReminder?: boolean;
  reminderId?: string;
  reminderTiming?: ReminderTiming;
  daysUntilRelease?: number; // >0 for upcoming, <=0 for past
  createdAt: string;
}

export interface ReleaseReminder {
  id: string;
  userId: string;
  releaseId: string;
  releaseType: ReleaseType;
  title: string;
  artistName: string;
  releaseDate: string;
  coverUrl?: string | null;
  timing: ReminderTiming;
  isDismissed: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ReleaseRadarTab = "new" | "upcoming" | "my-artists" | "calendar";
export type ReleaseRadarSort =
  | "release_date_desc"
  | "release_date_asc"
  | "title_asc"
  | "artist_asc";

export interface ReleaseRadarFilters {
  tab: ReleaseRadarTab;
  type?: "all" | "single" | "album";
  search?: string;
  sort?: ReleaseRadarSort;
  artistId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface ReleaseRadarStats {
  totalReleases: number;
  newReleasesCount: number;
  upcomingReleasesCount: number;
  followedArtistsCount: number;
  activeRemindersCount: number;
}

export interface ReleaseRadarDataResult {
  items: ReleaseRadarItem[];
  stats: ReleaseRadarStats;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
