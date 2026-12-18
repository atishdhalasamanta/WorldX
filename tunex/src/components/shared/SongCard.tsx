"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Play,
  Heart,
  Video,
  Mic2,
  Loader2,
  ListMusic,
  SkipForward,
  Radio,
  Sparkles,
  Share2,
  Flag,
  Flame,
  Download,
  GitFork,
  Disc3,
} from "lucide-react";
import { useState, useCallback, useMemo } from "react";
import { usePlayerStore } from "@/lib/playerStore";
import { formatDuration } from "@/lib/utils";
import { useLongPress } from "@/lib/hooks/useLongPress";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import type { Song } from "@/types";
import { useSongTheme, themeToCssVariables } from "@/lib/theme/hooks";
import { CardBadge } from "./CardBadge";
import { FavoriteButton } from "./FavoriteButton";
import { PlayButton } from "./PlayButton";
import { CardMenu } from "./CardMenu";
import { AddToPlaylistDialog } from "./AddToPlaylistDialog";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { HoverCard, HoverCardTrigger, HoverCardContent } from "@/components/ui/hover-card";
import { MediaImage } from "@/components/media";
import Link from "next/link";
import { getGenuineAudioQuality } from "@/lib/audio-quality";
import { ShareModal } from "@/components/shared/ShareModal";
import { TuneXFlowButton } from "@/components/player/TuneXFlow";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export type MusicCardSong = Song;
export type { Song };

interface MusicCardProps {
  song: MusicCardSong;
  index?: number;
  onPlay?: (song: MusicCardSong) => void;
  onToggleLike?: (songId: string) => void;
  isLiked?: boolean;
  isLoading?: boolean;
  onAddToQueue?: (song: MusicCardSong) => void;
  onAddToQueueNext?: (song: MusicCardSong) => void;
  onAddToPlaylist?: (song: MusicCardSong) => void;
  onShare?: (song: MusicCardSong) => void;
  onReport?: (song: MusicCardSong) => void;
  onStartRadio?: (song: MusicCardSong) => void;
  onStartSmartDJ?: (song: MusicCardSong) => void;
  onCreateFusion?: (song: MusicCardSong) => void;
  onViewLyrics?: (song: MusicCardSong) => void;
  onWatchVideo?: (song: MusicCardSong) => void;
  onOpenArtist?: (artistId: string) => void;
  onOpenAlbum?: (albumId: string) => void;
  onOpenMovie?: (movieId: string) => void;
  onDownload?: (song: MusicCardSong) => void;
  onStartTuneXFlow?: (song: MusicCardSong) => void;
  userId?: string;
  showQuickActions?: boolean;
}

interface SongWithArtists extends Song {
  artists: Array<{ id: string; name: string; slug: string; photo_url?: string }>;
}

export function MusicCard({
  song,
  index = 0,
  onPlay,
  onToggleLike,
  isLoading = false,
  showQuickActions = true,
  onAddToQueue,
  onAddToQueueNext,
  onAddToPlaylist,
  onShare,
  onReport,
  onStartRadio,
  onStartSmartDJ,
  onCreateFusion,
  onViewLyrics,
  onWatchVideo,
  onOpenArtist,
  onOpenAlbum,
  onOpenMovie,
  onDownload,
  onStartTuneXFlow,
  userId,
  isLiked: isLikedProp = false,
}: MusicCardProps) {
  const router = useRouter();
  const [, setImageLoaded] = useState(false);
  const [isAddToPlaylistOpen, setIsAddToPlaylistOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const songAudioUrl = song.audio_url;
  const songMetadata = (song as unknown as Record<string, unknown>).metadata as Record<string, unknown> | undefined;

  const audioQuality = useMemo(
    () => getGenuineAudioQuality(songAudioUrl, songMetadata),
    [songAudioUrl, songMetadata]
  );

  const {
    playSong: requestPlaySong,
    addToQueue: requestAddToQueue,
    addToQueueNext: requestAddToQueueNext,
    startRadio: requestStartRadio,
    startTuneXFlow: requestStartTuneXFlow,
  } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration);

  const theme = useSongTheme(song);
  const themeCss = themeToCssVariables(theme);

  const { isLiked: globalIsLiked, toggleLike: globalToggleLike } = useLikedSongs();

  const effectiveIsLiked = useMemo(
    () => (onToggleLike ? isLikedProp : globalIsLiked(song.id)),
    [onToggleLike, isLikedProp, globalIsLiked, song.id]
  );

  const effectiveToggleLike = useCallback(
    (songId: string | number) => {
      const id: string = String(songId);
      if (onToggleLike) {
        return onToggleLike(id);
      }
      return globalToggleLike(id);
    },
    [onToggleLike, globalToggleLike]
  );

  const isPlayingNow = !!(currentSong && isPlaying && String(currentSong.id) === String(song.id));

  const formatPlays = (plays?: number) => {
    if (!plays) return "0";
    if (plays >= 1000000) return `${(plays / 1000000).toFixed(1)}M`;
    if (plays >= 1000) return `${(plays / 1000).toFixed(1)}K`;
    return plays.toString();
  };

  const handlePlay = useCallback(() => {
    if (onPlay) {
      onPlay(song);
    } else {
      requestPlaySong({
        id: song.id,
        title: song.title,
        artist: song.artist,
        image: song.cover_url || "/covers/default.png",
        audio: song.audio_url || "",
        album: song.album,
        genre: song.genre,
        duration: song.duration,
        videoUrl: song.video_url || undefined,
        videoThumbnail: song.video_thumbnail || song.cover_url,
        hasVideo: song.has_video,
        videoDuration: song.duration,
        lyrics: song.lyrics,
        lyricsType: song.lyrics_type,
        hasLyrics: song.has_lyrics,
        isVerified: song.is_verified,
        plays: song.plays,
      }, { openFullScreen: false });
    }
  }, [song, onPlay, requestPlaySong]);

  const handleLikeToggle = useCallback(() => {
    effectiveToggleLike(song.id);
  }, [song.id, effectiveToggleLike]);

  const { touchProps: longPressTouchProps } = useLongPress({
    onLongPress: handlePlay,
    onClick: handlePlay,
    delay: 500,
  });

  const handleDownloadClick = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onDownload || !song.audio_url) return;
    setIsDownloading(true);
    try {
      await onDownload(song);
    } finally {
      setIsDownloading(false);
    }
  }, [onDownload, song]);

  const handleAddToQueue = useCallback(() => {
    if (onAddToQueue) {
      onAddToQueue(song);
    } else {
      const playerSong = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
      if (requestAddToQueue(playerSong)) {
        toast.success(`Added "${song.title}" to queue`);
      }
    }
  }, [onAddToQueue, song, requestAddToQueue]);

  const handleAddToQueueNext = useCallback(() => {
    if (onAddToQueueNext) {
      onAddToQueueNext(song);
    } else {
      const playerSong = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
      if (requestAddToQueueNext(playerSong)) {
        toast.success(`"${song.title}" will play next`);
      }
    }
  }, [onAddToQueueNext, song, requestAddToQueueNext]);

  const handleAddToPlaylistAction = useCallback(() => {
    if (onAddToPlaylist) {
      onAddToPlaylist(song);
    } else {
      setIsAddToPlaylistOpen(true);
    }
  }, [onAddToPlaylist, song]);

  const progress = isPlayingNow && duration > 0 ? (currentTime / duration) * 100 : 0;

  const menuItems = useMemo(() => {
    const items: {
      icon?: React.ReactNode;
      label: string;
      onClick?: () => void;
      disabled?: boolean;
      destructive?: boolean;
      separatorBefore?: boolean;
    }[] = [
      { icon: <Play className="size-3.5" />, label: "Play Now", onClick: handlePlay },
      { icon: <SkipForward className="size-3.5" />, label: "Play Next", onClick: handleAddToQueueNext },
      { icon: <ListMusic className="size-3.5" />, label: "Add to Queue", onClick: handleAddToQueue },
      { icon: <ListMusic className="size-3.5" />, label: "Add to Playlist", onClick: handleAddToPlaylistAction },
    ];
    
    // Always provide Start Song Radio
    items.push({
      icon: <Radio className="size-3.5 text-cyan-400" />,
      label: "Start Song Radio",
      onClick: () => {
        if (onStartRadio) {
          onStartRadio(song);
        } else {
          void requestStartRadio({
            type: "song",
            id: String(song.id),
            name: song.title,
          }).then((started) => {
            if (started) {
              toast.success(`Starting ${song.title} Radio`, {
                description: "Curating tracks from related artists, genre, and moods.",
              });
            }
          });
        }
      },
    });

    if (song.artist_id) {
      items.push({
        icon: <Radio className="size-3.5 text-violet-400" />,
        label: "Start Artist Radio",
        onClick: () => {
          void requestStartRadio({
            type: "artist",
            id: String(song.artist_id),
            name: song.artist,
          }).then((started) => {
            if (started) {
              toast.success(`Starting ${song.artist} Radio`, {
                description: "Playing hits and related music from this artist.",
              });
            }
          });
        },
      });
    }

    if (onStartSmartDJ) {
      items.push({ icon: <Sparkles className="size-3.5" />, label: "Start Smart DJ", onClick: () => { onStartSmartDJ(song); } });
    }
    if (onCreateFusion) {
      items.push({ icon: <Flame className="size-3.5" />, label: "Create Fusion", onClick: () => { onCreateFusion(song); } });
    }

    if (onViewLyrics && song.has_lyrics || onWatchVideo && song.has_video || onOpenArtist || onOpenAlbum || onOpenMovie) {
      items.push({ label: "", separatorBefore: true });
    }

    if (onViewLyrics && song.has_lyrics) {
      items.push({ icon: <Mic2 className="size-3.5" />, label: "View Lyrics", onClick: () => { onViewLyrics(song); } });
    }
    if (onWatchVideo && song.has_video) {
      items.push({ icon: <Video className="size-3.5" />, label: "Watch Video", onClick: () => { onWatchVideo(song); } });
    }
    if (onOpenArtist && song.artist_id) {
      const artistId = song.artist_id;
      items.push({ icon: <Sparkles className="size-3.5" />, label: "Open Artist", onClick: () => { onOpenArtist(artistId); } });
    }
    if (onOpenAlbum && song.album_id) {
      const albumId = song.album_id;
      items.push({ icon: <Sparkles className="size-3.5" />, label: "Open Album", onClick: () => { onOpenAlbum(albumId); } });
    }
    if (onOpenMovie && song.movie_id) {
      const movieId = song.movie_id;
      items.push({ icon: <Sparkles className="size-3.5" />, label: "Open Movie", onClick: () => { onOpenMovie(movieId); } });
    }

    items.push({ label: "", separatorBefore: true });
    items.push({
      icon: <GitFork className="size-3.5 text-cyan-400" />,
      label: "Song DNA",
      onClick: () => {
        router.push(`/song-dna?id=${song.id}`);
      },
    });
    items.push({
      icon: <Heart className={`size-3.5 ${effectiveIsLiked ? "fill-primary text-primary" : ""}`} />,
      label: effectiveIsLiked ? "Unlike" : "Like",
      onClick: handleLikeToggle,
    });
    items.push({
      icon: <Share2 className="size-3.5" />,
      label: "Share",
      onClick: () => {
        if (onShare) onShare(song);
        else setIsShareModalOpen(true);
      },
    });
    if (onReport) {
      items.push({ icon: <Flag className="size-3.5" />, label: "Report", onClick: () => { onReport(song); }, destructive: true });
    }

    return items;
  }, [
    song,
    handleAddToQueueNext,
    handleAddToQueue,
    handleAddToPlaylistAction,
    onStartRadio,
    onStartSmartDJ,
    onCreateFusion,
    onViewLyrics,
    onWatchVideo,
    onOpenArtist,
    onOpenAlbum,
    onOpenMovie,
    onShare,
    onReport,
    requestStartRadio,
    effectiveIsLiked,
    handlePlay,
    handleLikeToggle,
    router,
  ]);

  if (isLoading) {
    return (
      <div className="group">
        <Skeleton className="aspect-square rounded-2xl mb-3" />
        <Skeleton className="h-4 rounded mb-1.5 w-3/4" />
        <Skeleton className="h-3 rounded w-1/2" />
      </div>
    );
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: index * 0.04 }}
          className={`group relative rounded-[22px] p-2 transition-all duration-300 border select-none ${
            isPlayingNow
              ? "border-[#06B6D4]/60 bg-gradient-to-b from-[#17213B] to-[#111A32] shadow-[0_0_25px_rgba(6,182,212,0.25)]"
              : "border-[#263451] bg-[#111A32]/80 hover:bg-[#17213B] hover:border-[#6366F1]/50 hover:shadow-[0_8px_25px_rgba(99,102,241,0.18)]"
          }`}
          style={themeCss as React.CSSProperties}
        >
      <div
        className={`relative aspect-square rounded-[18px] overflow-hidden mb-2.5 cursor-pointer transition-all duration-300 ${
          isPlayingNow
            ? "border-2 border-cyan-400/60 shadow-[0_0_25px_rgba(6,182,212,0.4)]"
            : "border border-violet-500/20 group-hover:border-cyan-400/40 group-hover:shadow-[0_8px_25px_rgba(6,182,212,0.2)]"
        }`}
        {...longPressTouchProps}
      >
        <MediaImage
          src={song.cover_url}
          alt={song.title}
          aspectRatio="square"
          fallbackType="song"
          priority={index < 6}
          className={`transition-all duration-500 ${
            isPlayingNow ? "scale-110" : "group-hover:scale-105"
          }`}
          onLoad={() => setImageLoaded(true)}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="absolute top-2 left-2 flex items-center gap-1.5 flex-wrap max-w-[70%]">
          {song.is_trending ? (
            <CardBadge variant="trending">TRENDING</CardBadge>
          ) : song.is_new ? (
            <CardBadge variant="new">NEW</CardBadge>
          ) : null}
          {audioQuality.tier === "lossless" && (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 backdrop-blur-sm">
              LOSSLESS
            </span>
          )}
          {audioQuality.tier === "high" && (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 backdrop-blur-sm">
              HQ 320K
            </span>
          )}
        </div>

        {song.duration && (
          <div className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-black/60 text-primary-text text-[10px] font-medium backdrop-blur-sm">
            {formatDuration(song.duration)}
          </div>
        )}

        {isPlayingNow && (
          <div className="absolute bottom-2 left-2 flex items-center gap-0.5 z-10">
            {[...Array(4)].map((_, i) => (
              <motion.div
                key={i}
                className="w-1 bg-primary rounded-full"
                animate={{
                  height: isPlaying ? [8, 16, 8, 12, 8] : 8,
                }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  delay: i * 0.1,
                }}
              />
            ))}
          </div>
        )}

        {isPlayingNow && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary/15 z-10">
            <Progress value={progress} className="h-full rounded-none bg-transparent" />
          </div>
        )}

        {showQuickActions && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0 hidden sm:flex">
            <PlayButton
              isPlaying={isPlayingNow}
              onClick={handlePlay}
              showEqualizer={isPlayingNow}
              size={48}
            />
            <FavoriteButton
              isFavorited={effectiveIsLiked}
              onToggle={handleLikeToggle}
              size={16}
              className={`size-10 ${effectiveIsLiked ? "bg-primary/90 text-primary-text shadow-lg shadow-primary/30" : "bg-black/40 text-primary-text hover:bg-black/60"}`}
            />
            {onDownload && song.audio_url && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownloadClick(e);
                    }}
                    disabled={isDownloading}
                    className="size-10 rounded-full bg-black/40 text-primary-text backdrop-blur-xl transition-all hover:bg-black/60 disabled:opacity-50"
                    aria-label="Download"
                  >
                    {isDownloading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Download className="size-4" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <p>{isDownloading ? "Downloading..." : "Download"}</p>
                </TooltipContent>
              </Tooltip>
            )}
            {onAddToQueue && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToQueue(song);
                    }}
                    className="grid size-10 place-items-center rounded-full bg-black/40 text-primary-text backdrop-blur-xl transition-all hover:bg-black/60"
                    aria-label="Add to queue"
                  >
                    <ListMusic className="size-4" />
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <p>Add to Queue</p>
                </TooltipContent>
              </Tooltip>
            )}
            <TuneXFlowButton
              song={song as unknown as Record<string, unknown> & { id: string | number; title?: string }}
              userId={userId}
              variant="icon"
              size="md"
              actionType="radio"
              onFlowStarted={onStartTuneXFlow ? () => onStartTuneXFlow(song) : undefined}
            />
          </div>
        )}

        <div className="absolute inset-0 transition-opacity duration-500 pointer-events-none sm:hidden">
          {isPlayingNow && (
            <div className="absolute inset-0 shadow-[0_0_40px_rgba(124,56,237,0.3)]" />
          )}
        </div>

        <div className={`absolute inset-0 transition-opacity duration-500 pointer-events-none hidden sm:block ${
          isPlayingNow
            ? "shadow-[0_0_40px_rgba(124,56,237,0.3)] opacity-100"
            : "shadow-[0_0_30px_rgba(124,56,237,0.15)] opacity-0 group-hover:opacity-100"
        }`} />

        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface">
            <Loader2 className="size-6 animate-spin text-highlight" />
          </div>
        )}

        <div className="sm:hidden absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-black/80 to-transparent flex items-end justify-between p-2 pb-2">
          <PlayButton
            isPlaying={isPlayingNow}
            onClick={handlePlay}
            size={32}
            className="size-8"
            showEqualizer={isPlayingNow}
          />
          <FavoriteButton
            isFavorited={effectiveIsLiked}
            onToggle={handleLikeToggle}
            size={14}
            className={`size-8 ${effectiveIsLiked ? "bg-primary/90 text-primary-text" : "bg-black/40 text-primary-text"}`}
          />
        </div>
      </div>

      <div className="px-0.5">
        <div className="flex items-center gap-1.5">
          <h3
            className={`font-display truncate text-sm font-semibold tracking-tight transition-colors flex-1 ${
              isPlayingNow ? "text-tx-secondary" : "text-tx-primary group-hover:text-tx-hover"
            }`}
          >
            {song.title}
          </h3>
          {isPlayingNow && (
            <Badge variant="secondary" className="font-mono text-[9px] font-bold px-1.5 py-0.5 tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              PLAYING
            </Badge>
          )}
        </div>
        <div className="font-sans truncate text-xs text-[#B8C4D9] transition-colors mt-0.5">
          {(song as SongWithArtists).artists && (song as SongWithArtists).artists.length > 0 ? (
            <span className="flex items-center gap-1">
              {(song as SongWithArtists).artists.slice(0, 2).map((artist, idx: number) => (
                <span key={artist.id}>
                  {idx > 0 && <span className="text-cyan-500/40"> • </span>}
                  <HoverCard openDelay={250} closeDelay={150}>
                    <HoverCardTrigger asChild>
                      <Link
                        href={`/artists/${artist.slug || artist.id}`}
                        className="hover:text-[#06B6D4] transition-colors hover:underline inline-block"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        {artist.name}
                      </Link>
                    </HoverCardTrigger>
                    <HoverCardContent side="top" align="start" className="w-56 bg-[#0D1426] border-[#263451] p-3 text-[#F8FAFC] shadow-2xl backdrop-blur-2xl">
                      <div className="flex items-center gap-2.5">
                        <div className="size-9 rounded-full overflow-hidden border border-[#06B6D4]/30 bg-[#17213B] shrink-0 grid place-items-center">
                          {artist.photo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={artist.photo_url} alt={artist.name} className="size-full object-cover" />
                          ) : (
                            <span className="text-[10px] font-bold text-[#06B6D4]">{artist.name.slice(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#F8FAFC] truncate">{artist.name}</p>
                          <p className="text-[10px] text-[#06B6D4] font-medium">Artist</p>
                        </div>
                      </div>
                      <div className="mt-2 pt-2 border-t border-[#263451] flex items-center justify-between text-[10px] text-[#8291AA]">
                        <span>View catalog</span>
                        <span className="text-[#06B6D4] font-semibold">Explore &rarr;</span>
                      </div>
                    </HoverCardContent>
                  </HoverCard>
                </span>
              ))}
              {(song as SongWithArtists).artists.length > 2 && (
                <span className="text-cyan-500/40"> +{(song as SongWithArtists).artists.length - 2}</span>
              )}
            </span>
          ) : (
            <HoverCard openDelay={250} closeDelay={150}>
              <HoverCardTrigger asChild>
                <span className="hover:text-[#06B6D4] transition-colors cursor-pointer">
                  {song.artist}
                </span>
              </HoverCardTrigger>
              <HoverCardContent side="top" align="start" className="w-52 bg-[#0D1426] border-[#263451] p-3 text-[#F8FAFC] shadow-2xl backdrop-blur-2xl">
                <p className="text-xs font-bold text-[#F8FAFC] truncate">{song.artist}</p>
                <p className="text-[10px] text-[#06B6D4] mt-0.5">TuneX Artist</p>
                <div className="mt-2 pt-2 border-t border-[#263451] text-[10px] text-[#8291AA]">
                  Click right-click menu to start Artist Radio
                </div>
              </HoverCardContent>
            </HoverCard>
          )}
        </div>
        <div className="flex items-center justify-between mt-1 text-[11px] font-mono text-numeric text-[#8291AA]">
          <span className="truncate">
            {song.album ? (
              <HoverCard openDelay={250} closeDelay={150}>
                <HoverCardTrigger asChild>
                  <span className="hover:text-[#06B6D4] transition-colors cursor-pointer">
                    {song.album}
                  </span>
                </HoverCardTrigger>
                <HoverCardContent side="top" align="start" className="w-52 bg-[#0D1426] border-[#263451] p-3 text-[#F8FAFC] shadow-2xl backdrop-blur-2xl">
                  <p className="text-xs font-bold text-[#F8FAFC] truncate">{song.album}</p>
                  <p className="text-[10px] text-[#8291AA]">Album by {song.artist}</p>
                </HoverCardContent>
              </HoverCard>
            ) : (song.duration ? formatDuration(song.duration) : `${formatPlays(song.plays)} plays`)}
          </span>
          <div className="relative shrink-0 ml-1">
            <CardMenu items={menuItems} />
          </div>
        </div>
      </div>

      <AddToPlaylistDialog
        isOpen={isAddToPlaylistOpen}
        onClose={() => setIsAddToPlaylistOpen(false)}
        songId={song.id}
        songTitle={song.title}
      />

      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        type="song"
        id={song.id}
        title={song.title}
        subtitle={song.artist}
        imageUrl={song.cover_url}
      />
        </motion.div>
      </ContextMenuTrigger>

      <ContextMenuContent className="w-56 border-[#263451] bg-[#111A32]/95 backdrop-blur-2xl text-[#F8FAFC] shadow-[0_10px_40px_rgba(0,0,0,0.8),0_0_20px_rgba(99,102,241,0.15)]">
        <ContextMenuItem
          onClick={handlePlay}
          className="flex items-center gap-2.5 cursor-pointer focus:bg-cyan-500/20 focus:text-white"
        >
          <Play className="size-4 text-cyan-400" />
          <span>Play Now</span>
        </ContextMenuItem>
        <ContextMenuItem
          onClick={handleAddToQueueNext}
          className="flex items-center gap-2.5 cursor-pointer focus:bg-cyan-500/20 focus:text-white"
        >
          <SkipForward className="size-4 text-cyan-400" />
          <span>Play Next</span>
        </ContextMenuItem>
        <ContextMenuItem
          onClick={handleAddToQueue}
          className="flex items-center gap-2.5 cursor-pointer focus:bg-cyan-500/20 focus:text-white"
        >
          <ListMusic className="size-4 text-cyan-400" />
          <span>Add to Queue</span>
        </ContextMenuItem>
        <ContextMenuItem
          onClick={handleAddToPlaylistAction}
          className="flex items-center gap-2.5 cursor-pointer focus:bg-cyan-500/20 focus:text-white"
        >
          <ListMusic className="size-4 text-purple-400" />
          <span>Add to Playlist...</span>
        </ContextMenuItem>

        <ContextMenuSeparator className="bg-cyan-500/20" />

        <ContextMenuItem
          onClick={() => {
            if (onStartRadio) {
              onStartRadio(song);
            } else {
              const playerSong = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
              void requestStartTuneXFlow(playerSong, { userId, startPlayback: true });
            }
          }}
          className="flex items-center gap-2.5 cursor-pointer focus:bg-cyan-500/20 focus:text-white"
        >
          <Radio className="size-4 text-cyan-400" />
          <span>Start Song Radio</span>
        </ContextMenuItem>
        <ContextMenuItem
          onClick={() => router.push(`/song-dna?id=${song.id}`)}
          className="flex items-center gap-2.5 cursor-pointer focus:bg-cyan-500/20 focus:text-white"
        >
          <GitFork className="size-4 text-cyan-400" />
          <span>Song DNA</span>
        </ContextMenuItem>

        <ContextMenuSeparator className="bg-cyan-500/20" />

        <ContextMenuItem
          onClick={handleLikeToggle}
          className="flex items-center gap-2.5 cursor-pointer focus:bg-cyan-500/20 focus:text-white"
        >
          <Heart className={cn("size-4", effectiveIsLiked ? "fill-rose-500 text-rose-500" : "text-cyan-400")} />
          <span>{effectiveIsLiked ? "Unlike" : "Like"}</span>
        </ContextMenuItem>
        <ContextMenuItem
          onClick={() => {
            if (onShare) onShare(song);
            else setIsShareModalOpen(true);
          }}
          className="flex items-center gap-2.5 cursor-pointer focus:bg-cyan-500/20 focus:text-white"
        >
          <Share2 className="size-4 text-cyan-400" />
          <span>Share</span>
        </ContextMenuItem>

        {(song.has_lyrics || song.has_video || song.artist_id || song.album_id) && (
          <ContextMenuSeparator className="bg-cyan-500/20" />
        )}

        {song.has_lyrics && onViewLyrics && (
          <ContextMenuItem
            onClick={() => onViewLyrics(song)}
            className="flex items-center gap-2.5 cursor-pointer focus:bg-cyan-500/20 focus:text-white"
          >
            <Mic2 className="size-4 text-cyan-400" />
            <span>View Lyrics</span>
          </ContextMenuItem>
        )}
        {song.has_video && onWatchVideo && (
          <ContextMenuItem
            onClick={() => onWatchVideo(song)}
            className="flex items-center gap-2.5 cursor-pointer focus:bg-cyan-500/20 focus:text-white"
          >
            <Video className="size-4 text-cyan-400" />
            <span>Watch Video</span>
          </ContextMenuItem>
        )}
        {song.artist_id && (
          <ContextMenuItem
            onClick={() => {
              if (onOpenArtist) onOpenArtist(song.artist_id!);
              else router.push(`/artists/${song.artist_id}`);
            }}
            className="flex items-center gap-2.5 cursor-pointer focus:bg-[#06B6D4]/20 focus:text-white"
          >
            <Sparkles className="size-4 text-[#06B6D4]" />
            <span>Open Artist</span>
          </ContextMenuItem>
        )}
        {song.album_id && (
          <ContextMenuItem
            onClick={() => {
              if (onOpenAlbum) onOpenAlbum(song.album_id!);
              else router.push(`/albums/${song.album_id}`);
            }}
            className="flex items-center gap-2.5 cursor-pointer focus:bg-[#06B6D4]/20 focus:text-white"
          >
            <Disc3 className="size-4 text-[#06B6D4]" />
            <span>Open Album</span>
          </ContextMenuItem>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}

export const SongCard = MusicCard;

export function SongCardSkeleton() {
  return (
    <div className="rounded-[22px] border border-[#263451] bg-[#111A32]/60 p-2 space-y-2">
      <Skeleton className="aspect-square rounded-[18px] w-full" />
      <Skeleton className="h-4 rounded-md w-3/4" />
      <Skeleton className="h-3 rounded-md w-1/2" />
    </div>
  );
}

