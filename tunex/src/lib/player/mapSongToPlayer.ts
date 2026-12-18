import type { Song as PlayerSong, LyricsType } from "@/lib/playerStore";
import { detectLyricsType } from "@/lib/lyrics/parseLrc";
import { resolveVideoDeliveryUrl } from "@/lib/video/resolver";
import { getYouTubeId, isYouTubeUrl } from "@/lib/video/youtube";

export type DbSong = {
  id: string | number;
  title: string;
  artist: string;
  cover_url?: string | null;
  thumbnail?: string | null;
  audio_url?: string | null;
  video_url?: string | null;
  video_thumbnail?: string | null;
  has_video?: boolean | null;
  video_duration?: number | null;
  video_source_type?: "upload" | "youtube" | null;
  youtube_video_id?: string | null;
  video_storage_path?: string | null;
  has_lyrics?: boolean | null;
  lyrics?: string | null;
  lyrics_type?: LyricsType | null;
  romanized_lyrics?: string | null;
  album?: string | null;
  genre?: string | null;
  duration?: number | null;
  is_verified?: boolean | null;
  is_featured?: boolean | null;
  play_count?: number | null;
  plays?: number | null;
  audio_public_id?: string | null;
  video_public_id?: string | null;
  cover_public_id?: string | null;
  theme_color?: string | null;
  custom_theme?: Record<string, unknown> | null;
  artist_id?: string | null;
  artist_slug?: string | null;
  album_id?: string | null;
  album_slug?: string | null;
  movie_id?: string | null;
  movie_slug?: string | null;
  artists?: Array<{ id: string; name: string; slug: string; photo_url?: string }>;
  artist_ids?: string[];
};

export function mapDbSongToPlayer(song: DbSong): PlayerSong {
  const resolvedVideoUrl =
    resolveVideoDeliveryUrl(song.video_url) ||
    resolveVideoDeliveryUrl(song.video_public_id, { isPublicId: true }) ||
    resolveVideoDeliveryUrl(song.video_storage_path) ||
    (song.youtube_video_id?.trim()
      ? `https://www.youtube.com/watch?v=${song.youtube_video_id.trim()}`
      : null);

  const youtubeVideoId =
    song.youtube_video_id?.trim() ||
    (resolvedVideoUrl && isYouTubeUrl(resolvedVideoUrl)
      ? getYouTubeId(resolvedVideoUrl) || undefined
      : undefined);

  const hasVideo = Boolean(
    resolvedVideoUrl ||
    youtubeVideoId ||
    (song.has_video && song.video_url && song.video_url.trim() !== "")
  );
  const lyrics = song.lyrics?.trim() || undefined;
  const lyricsType =
    song.lyrics_type || (lyrics ? detectLyricsType(lyrics) : "plain");
  const hasLyrics = song.has_lyrics ?? Boolean(lyrics);

  return {
    id: String(song.id),
    title: song.title,
    artist: song.artist,
    image:
      song.cover_url ||
      song.video_thumbnail ||
      song.thumbnail ||
      "/covers/default.png",
    audio: song.audio_url || "",
    album: song.album || undefined,
    genre: song.genre || undefined,
    duration: song.duration ?? undefined,
    videoUrl: resolvedVideoUrl || undefined,
    videoThumbnail: song.video_thumbnail || song.cover_url || undefined,
    hasVideo,
    videoDuration: song.video_duration ?? undefined,
    video_source_type:
      song.video_source_type || (youtubeVideoId ? "youtube" : "upload"),
    youtube_video_id: youtubeVideoId,
    videoUrlStoragePath: song.video_storage_path ?? undefined,
     lyrics,
    lyricsType: lyrics ? lyricsType : undefined,
    hasLyrics,
    romanizedLyrics: song.romanized_lyrics?.trim() || undefined,
     isVerified: song.is_verified ?? false,
     isFeatured: song.is_featured ?? false,
     plays: song.play_count ?? song.plays ?? 0,
     artists: song.artists?.map((a) => ({
       id: a.id,
       name: a.name,
       slug: a.slug,
       photo_url: a.photo_url,
     })) ?? [],
     artist_ids: song.artist_ids ?? (song.artist_id ? [song.artist_id] : []),
    audioPublicId: song.audio_public_id ?? undefined,
    videoPublicId: song.video_public_id ?? undefined,
    coverPublicId: song.cover_public_id ?? undefined,
     themeColor: song.theme_color ?? undefined,
     artist_id: song.artist_id ?? undefined,
     artist_slug: song.artist_slug ?? undefined,
     album_id: song.album_id ?? undefined,
     album_slug: song.album_slug ?? undefined,
     movie_id: song.movie_id ?? undefined,
     movie_slug: song.movie_slug ?? undefined,
   };
}

export function mapDbSongsToPlayer(songs: DbSong[]): PlayerSong[] {
  return songs.map(mapDbSongToPlayer);
}
