"use client";

import { motion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Play, Music, Disc, ListMusic, Users, Film, Video, Sparkles, Globe2, Tags } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Song as PlayerSong } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import type {
  SongRow,
  ArtistRow,
  AlbumRow,
  PlaylistRow,
  MovieRow,
  VideoRow,
  TaxonomyMatch,
} from "@/lib/search/utils";

interface SearchResultsProps {
  results: {
    songs: SongRow[];
    artists: ArtistRow[];
    albums: AlbumRow[];
    playlists: PlaylistRow[];
    movies: MovieRow[];
    videos: VideoRow[];
    genres?: TaxonomyMatch[];
    languages?: TaxonomyMatch[];
    moods?: TaxonomyMatch[];
  };
  loading: boolean;
  total: number;
}

type CategoryKey = "songs" | "artists" | "albums" | "playlists" | "movies" | "videos";

const SECTION_META: {
  key: CategoryKey;
  title: string;
  icon: typeof Music;
  emptyHint: string;
}[] = [
  { key: "artists", title: "Artists", icon: Users, emptyHint: "Try a different artist name" },
  { key: "songs", title: "Songs", icon: Music, emptyHint: "Try a song title or artist" },
  { key: "albums", title: "Albums", icon: Disc, emptyHint: "Try an album name" },
  { key: "playlists", title: "Playlists", icon: ListMusic, emptyHint: "Try a playlist name" },
  { key: "movies", title: "Movies", icon: Film, emptyHint: "Try a movie title" },
  { key: "videos", title: "Videos", icon: Video, emptyHint: "Try a video title" },
];

function artistUrl(row: ArtistRow): string {
  if (!row.slug) return `/artists/${row.id}`;
  return row.slug.startsWith("/") ? row.slug : `/artists/${row.slug}`;
}
function albumUrl(row: AlbumRow): string {
  if (!row.slug) return `/albums/${row.id}`;
  return row.slug.startsWith("/") ? row.slug : `/albums/${row.slug}`;
}
function playlistUrl(row: PlaylistRow): string {
  if (!row.slug) return `/playlists/${row.id}`;
  return row.slug.startsWith("/") ? row.slug : `/playlists/${row.slug}`;
}
function movieUrl(row: MovieRow): string {
  if (!row.slug) return `/movies/${row.id}`;
  return row.slug.startsWith("/") ? row.slug : `/movies/${row.slug}`;
}
function videoUrl(row: VideoRow): string {
  return `/fusion/${row.id}`;
}

function toPlayerSong(row: SongRow): PlayerSong {
  return {
    id: row.id,
    title: row.title ?? "Untitled",
    artist: row.artist ?? "Unknown artist",
    image: row.cover_url ?? "/covers/default.png",
    audio: row.audio_url ?? "",
    album: row.album ?? undefined,
    genre: row.genre ?? undefined,
    duration: row.duration ?? undefined,
    videoUrl: row.video_url ?? undefined,
    videoThumbnail: row.video_thumbnail ?? row.cover_url ?? undefined,
    hasVideo: Boolean(row.has_video),
    lyrics: row.lyrics ?? undefined,
    lyricsType: (row.lyrics_type as "plain" | "lrc" | undefined) ?? undefined,
    hasLyrics: Boolean(row.has_lyrics ?? row.lyrics),
    cover_url: row.cover_url ?? undefined,
    audio_url: row.audio_url ?? undefined,
  };
}

function formatDuration(seconds?: number | null): string | null {
  if (!seconds || isNaN(seconds) || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function artistSubtitle(row: ArtistRow): string {
  if (typeof row.followers === "number" && row.followers > 0) {
    return `${row.followers.toLocaleString()} followers`;
  }
  return row.bio?.slice(0, 80) || "Artist";
}

function playlistSubtitle(row: PlaylistRow): string {
  if (typeof row.followers === "number" && row.followers > 0) {
    return `${row.followers.toLocaleString()} followers`;
  }
  return row.description?.slice(0, 80) || "Playlist";
}

function movieSubtitle(row: MovieRow): string {
  const meta = [row.release_year, row.language].filter(Boolean).join(" • ");
  if (row.has_soundtrack && typeof row.song_count === "number" && row.song_count > 0) {
    return `${meta ? `${meta} • ` : ""}${row.song_count} track${row.song_count === 1 ? "" : "s"}`;
  }
  return meta || row.director || "Movie";
}

export function SearchResults({ results, loading, total }: SearchResultsProps) {
  const router = useRouter();
  const { playSong: requestPlaySong } = usePlaybackAccess();

  // -------- Loading skeleton (only for the first paint, no query yet)
  if (loading && total === 0) {
    return (
      <div className="container mx-auto px-4 md:px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square w-full rounded-xl bg-violet-950/40" />
          ))}
        </div>
      </div>
    );
  }

  // -------- Empty state
  if (!loading && total === 0) {
    return (
      <div className="container mx-auto px-4 md:px-8 py-12">
        <div className="text-center py-16">
          <p className="text-violet-200/90 text-lg font-medium">No results found</p>
          <p className="text-violet-300/50 text-sm mt-2">
            Try searching for a different song, artist, album, or playlist.
          </p>
        </div>
      </div>
    );
  }

  // -------- Categorized sections
  const sections = SECTION_META.map((meta) => ({
    meta,
    items: results[meta.key],
  })).filter((s) => s.items.length > 0);

  const taxonomyItems: TaxonomyMatch[] = [
    ...(results.moods ?? []),
    ...(results.genres ?? []),
    ...(results.languages ?? []),
  ];

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 space-y-8">
      {taxonomyItems.length > 0 && (
        <section className="rounded-2xl border border-cyan-500/20 bg-[#0d1224]/70 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            <Tags className="h-3.5 w-3.5" />
            <span>Matched Moods, Genres &amp; Languages</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {taxonomyItems.map((item) => (
              <Link
                key={`${item.kind}-${item.label}`}
                href={item.href}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-cyan-100 transition hover:border-cyan-400/60 hover:bg-cyan-500/15"
              >
                {item.kind === "mood" ? (
                  <Sparkles className="h-3 w-3 text-cyan-300" />
                ) : item.kind === "language" ? (
                  <Globe2 className="h-3 w-3 text-indigo-300" />
                ) : (
                  <Tags className="h-3 w-3 text-cyan-300" />
                )}
                <span>{item.label}</span>
                <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-cyan-200/80">
                  {item.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {sections.map(({ meta, items }) => (
        <ResultSection key={meta.key} title={meta.title} icon={<meta.icon className="w-5 h-5" />}>
          {items.map((item, index) => {
            const id = String((item as { id?: unknown }).id ?? "");
            if (meta.key === "songs") {
              const song = item as SongRow;
              return (
                <SongCard
                  key={`song-${id}`}
                  row={song}
                  index={index}
                   onPlay={() => requestPlaySong(toPlayerSong(song), { openFullScreen: false })}
                />
              );
            }
            if (meta.key === "artists") {
              const artist = item as ArtistRow;
              return (
                <CategoryCard
                  key={`artist-${id}`}
                  index={index}
                  cover_url={artist.photo_url ?? null}
                  title={artist.name ?? "Unknown artist"}
                  subtitle={artistSubtitle(artist)}
                  badge="Artist"
                  hasVideo={false}
                  onActivate={() => router.push(artistUrl(artist))}
                />
              );
            }
            if (meta.key === "albums") {
              const album = item as AlbumRow;
              return (
                <CategoryCard
                  key={`album-${id}`}
                  index={index}
                  cover_url={album.cover_url ?? null}
                  title={album.name ?? "Untitled"}
                  subtitle={album.artist_name ?? "Album"}
                  badge="Album"
                  hasVideo={false}
                  onActivate={() => router.push(albumUrl(album))}
                />
              );
            }
            if (meta.key === "playlists") {
              const playlist = item as PlaylistRow;
              return (
                <CategoryCard
                  key={`playlist-${id}`}
                  index={index}
                  cover_url={playlist.cover_url ?? null}
                  title={playlist.title ?? "Untitled"}
                  subtitle={playlistSubtitle(playlist)}
                  badge="Playlist"
                  hasVideo={false}
                  onActivate={() => router.push(playlistUrl(playlist))}
                />
              );
            }
            if (meta.key === "movies") {
              const movie = item as MovieRow;
              return (
                <CategoryCard
                  key={`movie-${id}`}
                  index={index}
                  cover_url={movie.poster_url ?? null}
                  title={movie.name ?? "Untitled"}
                  subtitle={movieSubtitle(movie)}
                  badge={movie.has_soundtrack ? "Soundtrack" : "Movie"}
                  hasVideo={false}
                  onActivate={() => router.push(movieUrl(movie))}
                />
              );
            }
            // videos
            const video = item as VideoRow;
            return (
              <CategoryCard
                key={`video-${id}`}
                index={index}
                cover_url={video.thumbnail_url ?? null}
                title={video.title ?? "Untitled"}
                subtitle={video.artist ?? "Video"}
                badge="Video"
                hasVideo={true}
                onActivate={() => router.push(videoUrl(video))}
              />
            );
          })}
        </ResultSection>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ResultSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex items-center gap-3 mb-6">
        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-violet-600/20 to-cyan-500/20 border border-violet-500/30 text-cyan-300">
          {icon}
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-tx-heading">{title}</h2>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {children}
      </div>
    </motion.section>
  );
}

function CategoryCard({
  index,
  cover_url,
  title,
  subtitle,
  badge,
  hasVideo,
  onActivate,
}: {
  index: number;
  cover_url: string | null;
  title: string;
  subtitle: string;
  badge: string;
  hasVideo: boolean;
  onActivate: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onActivate}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      whileHover={{ scale: 1.03 }}
      className="group block text-left"
    >
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#070517] border border-violet-500/20 group-hover:border-cyan-500/40 transition-all mb-3">
        {cover_url ? (
          <SafeImage
            src={cover_url}
            alt={title}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-violet-600/20 to-cyan-800/20 flex items-center justify-center">
            <Music className="w-12 h-12 text-cyan-300/40" />
          </div>
        )}
        <div className="absolute top-2 left-2">
          <div className="px-2 py-0.5 bg-black/60 backdrop-blur-md rounded-full font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-cyan-300 border border-cyan-500/20">
            {badge}
          </div>
        </div>
        {hasVideo && (
          <div className="absolute top-2 right-2">
            <div className="px-1.5 py-0.5 bg-cyan-500/90 rounded-md font-mono text-numeric text-[9px] text-black font-bold flex items-center gap-1">
              <Video className="size-2.5" />
              HD
            </div>
          </div>
        )}
      </div>
      <h3 className="font-display font-semibold text-sm sm:text-base text-tx-heading truncate transition-colors group-hover:text-tx-hover">{title}</h3>
      <p className="font-sans text-xs sm:text-sm text-tx-secondary/80 truncate mt-0.5">{subtitle}</p>
    </motion.button>
  );
}

function SongCard({
  row,
  index,
  onPlay,
}: {
  row: SongRow;
  index: number;
  onPlay: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      whileHover={{ scale: 1.03 }}
      className="group"
    >
      <button
        type="button"
        onClick={onPlay}
        className="block w-full text-left"
        aria-label={`Play ${row.title ?? "song"}`}
      >
        <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#070517] border border-violet-500/20 group-hover:border-cyan-500/40 transition-all mb-3">
          {row.cover_url ? (
            <SafeImage
              src={row.cover_url}
              alt={row.title ?? "Song cover"}
              fill
              sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 20vw"
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-violet-600/20 to-cyan-800/20 flex items-center justify-center">
              <Music className="w-12 h-12 text-cyan-300/40" />
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="grid size-12 place-items-center rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 text-tx-primary shadow-[0_0_20px_rgba(6,182,212,0.6)]">
              <Play className="size-5 fill-current ml-0.5" />
            </div>
          </div>
          <div className="absolute top-2 left-2">
            <div className="px-2 py-0.5 bg-black/60 backdrop-blur-md rounded-full font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-cyan-300 border border-cyan-500/20">
              Song
            </div>
          </div>
          {row.has_video && (
            <div className="absolute top-2 right-2">
              <div className="px-1.5 py-0.5 bg-cyan-500/90 rounded-md font-mono text-numeric text-[9px] text-black font-bold flex items-center gap-1">
                <Video className="size-2.5" />
                HD
              </div>
            </div>
          )}
        </div>
        <h3 className="font-display font-semibold text-sm sm:text-base text-tx-heading truncate transition-colors group-hover:text-tx-hover">{row.title ?? "Untitled"}</h3>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <p className="font-sans text-xs sm:text-sm text-tx-secondary/80 truncate">
            {[row.artist, row.album, row.movie_name].filter(Boolean).join(" • ")}
          </p>
          {row.duration ? (
            <span className="font-mono text-[11px] text-cyan-300/70 shrink-0">
              {formatDuration(row.duration)}
            </span>
          ) : null}
        </div>
      </button>
    </motion.div>
  );
}
