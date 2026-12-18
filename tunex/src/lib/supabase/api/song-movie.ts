export type SongWithMovie = {
  id: string;
  title: string;
  artist: string;
  artist_id?: string | null;
  album?: string | null;
  album_id?: string | null;
  movie_id?: string | null;
  genre: string;
  language?: string | null;
  mood?: string | null;
  tags?: string[];
  duration?: number | null;
  audio_url?: string | null;
  audio_storage_path?: string | null;
  video_url?: string | null;
  video_storage_path?: string | null;
  has_video?: boolean;
  video_thumbnail?: string | null;
  video_duration?: number | null;
  thumbnail?: string | null;
  thumbnail_storage_path?: string | null;
  cover_url?: string | null;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  status: "active" | "inactive" | "draft" | "pending" | "approved" | "rejected";
  featured: boolean;
  is_featured: boolean;
  is_trending: boolean;
  is_recommended: boolean;
  published: boolean;
  visibility: "public" | "private" | "unlisted";
  display_order: number;
  published_at?: string | null;
  deleted_at?: string | null;
  plays: number;
  likes: number;
  release_date?: string | null;
  metadata?: Record<string, unknown>;
  explicit?: boolean;
  created_at: string;
  updated_at: string;
  movies?: {
    id: string;
    name: string;
    poster_url?: string | null;
    release_year?: number | null;
    language?: string | null;
  } | null;
};

export type FilterOptions = {
  sortBy?: "newest" | "oldest" | "a-z" | "z-a";
  language?: string;
  genre?: string;
  status?: string;
};

export function sortSongBy(songs: SongWithMovie[], sortBy: string): SongWithMovie[] {
  const sorted = [...songs];
  switch (sortBy) {
    case "newest":
      return sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    case "oldest":
      return sorted.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    case "a-z":
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
    case "z-a":
      return sorted.sort((a, b) => b.title.localeCompare(a.title));
    default:
      return sorted;
  }
}

export function filterSongs({
  songs,
  filterOptions,
  searchQuery,
}: {
  songs: SongWithMovie[];
  filterOptions: FilterOptions;
  searchQuery: string;
  musicMode?: boolean;
}): SongWithMovie[] {
  let result = [...songs];

  if (searchQuery.trim()) {
    const query = searchQuery.toLowerCase();
    result = result.filter(
      (song) =>
        song.title?.toLowerCase().includes(query) ||
        song.artist?.toLowerCase().includes(query) ||
        song.genre?.toLowerCase().includes(query) ||
        song.language?.toLowerCase().includes(query)
    );
  }

  if (filterOptions.language) {
    result = result.filter((song) => song.language === filterOptions.language);
  }

  if (filterOptions.genre) {
    result = result.filter((song) => song.genre === filterOptions.genre);
  }

  if (filterOptions.status) {
    result = result.filter((song) => song.status === filterOptions.status);
  }

  if (filterOptions.sortBy) {
    result = sortSongBy(result, filterOptions.sortBy);
  }

  return result;
}
