"use client";

import { useCallback, useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MoreVertical,
  ListPlus,
  SkipForward,
  Heart,
  Info,
  User as UserIcon,
  Disc3,
  Radio,
  Copy,
  Keyboard,
  X,
  Clock,
  Waves,
  Sliders,
  SlidersHorizontal,
  Film,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { resolveSongVideoInfo } from "@/lib/video/resolver";

export type FullscreenThreeDotMenuProps = {
  song?: Song | null;
  isLiked?: boolean;
  onToggleLike?: () => void;
  onOpenDetails?: () => void;
  onOpenShortcuts?: () => void;
  onOpenQueue?: () => void;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
  triggerClassName?: string;
  container?: HTMLElement | null;
  idPrefix?: string;
};

export function FullscreenThreeDotMenu({
  song,
  isLiked = false,
  onToggleLike,
  onOpenDetails,
  onOpenShortcuts,
  onOpenQueue: _onOpenQueue,
  align = "end",
  side = "bottom",
  className,
  triggerClassName,
  container,
  idPrefix = "fullscreen-player",
}: FullscreenThreeDotMenuProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const autoId = useId();
  const triggerId = `${idPrefix}-three-dot-trigger-${autoId}`;

  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const addToQueueNext = usePlayerStore((s) => s.addToQueueNext);
  const closeFullScreen = usePlayerStore((s) => s.closeFullScreen);

  // Fallback to active document fullscreen element if container is not explicitly passed
  const effectiveContainer =
    container ??
    (typeof document !== "undefined"
      ? (document.fullscreenElement as HTMLElement) || undefined
      : undefined);

  // Compute Artist navigation data if available
  const artist = song?.artists && song.artists.length > 0 ? song.artists[0] : null;
  const artistSlug =
    artist?.slug ||
    song?.artist_slug ||
    artist?.id ||
    song?.artist_id ||
    (song?.artist && song.artist !== "Unknown Artist"
      ? encodeURIComponent(song.artist.toLowerCase().trim().replace(/\s+/g, "-"))
      : null);
  const artistUrl = artistSlug ? `/artists/${artistSlug}` : null;
  const artistDisplayName = artist?.name || song?.artist;

  // Compute Album navigation data if available
  const albumSlug =
    song?.album_slug ||
    song?.album_id ||
    (song?.album && song.album.trim().length > 0
      ? encodeURIComponent(song.album.toLowerCase().trim().replace(/\s+/g, "-"))
      : null);
  const albumUrl = albumSlug ? `/albums/${albumSlug}` : null;
  const albumDisplayName = song?.album;

  const handleAddToQueue = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!song) return;
      addToQueue(song);
      toast.success("Added to queue", { description: song.title });
      setOpen(false);
    },
    [song, addToQueue],
  );

  const handlePlayNext = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!song) return;
      addToQueueNext(song);
      toast.success("Will play next", { description: song.title });
      setOpen(false);
    },
    [song, addToQueueNext],
  );

  const startTuneXFlow = usePlayerStore((s) => s.startTuneXFlow);
  const handleStartSongRadio = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!song) return;
      await startTuneXFlow(song);
      toast.success("Started Song Radio", {
        description: `TuneX Flow is playing related songs based on "${song.title}"`,
      });
      setOpen(false);
    },
    [song, startTuneXFlow]
  );

  const handleToggleLike = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!song) return;
      if (onToggleLike) {
        onToggleLike();
      }
      setOpen(false);
    },
    [song, onToggleLike],
  );

  const handleViewDetails = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onOpenDetails) {
        onOpenDetails();
      }
      setOpen(false);
    },
    [onOpenDetails],
  );

  const handleGoToArtist = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!artistUrl) return;
      closeFullScreen();
      router.push(artistUrl);
      setOpen(false);
    },
    [artistUrl, closeFullScreen, router],
  );

  const handleGoToAlbum = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!albumUrl) return;
      closeFullScreen();
      router.push(albumUrl);
      setOpen(false);
    },
    [albumUrl, closeFullScreen, router],
  );

  const handleCopyLink = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!song?.id) return;
      const url =
        typeof window !== "undefined"
          ? `${window.location.origin}/song/${song.id}`
          : "";
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Song link copied to clipboard");
      } catch {
        toast.error("Failed to copy song link");
      }
      setOpen(false);
    },
    [song],
  );

  const handleShortcuts = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onOpenShortcuts) {
        onOpenShortcuts();
      }
      setOpen(false);
    },
    [onOpenShortcuts],
  );

  const handleClose = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(false);
  }, []);

  if (!song) return null;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              id={triggerId}
              type="button"
              variant="ghost"
              size="icon"
              aria-label="More actions"
              aria-haspopup="true"
              aria-expanded={open}
              onClick={(e) => {
                e.stopPropagation();
                setOpen((prev) => !prev);
              }}
              onPointerDown={(e) => {
                // Prevent bubbling to parent player / backdrop / gesture handlers
                e.stopPropagation();
              }}
              className={cn(
                "relative size-10 rounded-full border border-cyan-500/20 bg-cyan-950/30 text-cyan-200/80 backdrop-blur-xl transition",
                "hover:border-cyan-400/40 hover:bg-cyan-500/20 hover:text-cyan-300",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50",
                open &&
                  "border-cyan-400/60 bg-cyan-500/25 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.35)]",
                triggerClassName,
              )}
            >
              <MoreVertical className="size-5 transition-transform duration-200" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="z-[310]">
          More actions
        </TooltipContent>
      </Tooltip>

      <DropdownMenuContent
        align={align}
        side={side}
        sideOffset={8}
        container={effectiveContainer}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className={cn(
          "z-[300] min-w-[230px] max-w-[calc(100vw-2rem)] rounded-2xl border border-cyan-500/20 bg-[#0A0B14]/95 p-1.5 text-tx-primary shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_30px_rgba(6,182,212,0.12)] backdrop-blur-2xl ring-1 ring-cyan-500/10 focus:outline-none",
          className,
        )}
      >
        <DropdownMenuLabel className="flex items-center justify-between px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-300/50">
          <span>TuneX</span>
          <span className="text-[9px] font-medium tracking-wider text-cyan-400/40">Song Options</span>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="my-1 bg-cyan-500/10" />

        {/* Add to Queue */}
        <DropdownMenuItem
          id={`${idPrefix}-action-add-queue`}
          onClick={handleAddToQueue}
          className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-cyan-500/15 hover:text-cyan-200 focus:bg-cyan-500/15 focus:text-cyan-200 outline-none"
        >
          <ListPlus className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
          <span>Add to Queue</span>
        </DropdownMenuItem>

        {/* Play Next */}
        <DropdownMenuItem
          id={`${idPrefix}-action-play-next`}
          onClick={handlePlayNext}
          className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-cyan-500/15 hover:text-cyan-200 focus:bg-cyan-500/15 focus:text-cyan-200 outline-none"
        >
          <SkipForward className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
          <span>Play Next</span>
        </DropdownMenuItem>

        {/* Start Song Radio */}
        <DropdownMenuItem
          id={`${idPrefix}-action-start-radio`}
          onClick={handleStartSongRadio}
          className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-cyan-500/15 hover:text-cyan-200 focus:bg-cyan-500/15 focus:text-cyan-200 outline-none"
        >
          <Radio className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
          <span>Start Song Radio</span>
        </DropdownMenuItem>

        {/* Add to Liked Songs / Remove from Liked Songs */}
        {onToggleLike && (
          <DropdownMenuItem
            id={`${idPrefix}-action-toggle-like`}
            onClick={handleToggleLike}
            className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-cyan-500/15 hover:text-cyan-200 focus:bg-cyan-500/15 focus:text-cyan-200 outline-none"
          >
            <Heart
              className={cn(
                "mr-2.5 size-4 transition group-hover:scale-110",
                isLiked ? "fill-rose-400 text-rose-400" : "text-cyan-400",
              )}
            />
            <span className={isLiked ? "text-rose-300" : ""}>
              {isLiked ? "Remove from Liked Songs" : "Add to Liked Songs"}
            </span>
          </DropdownMenuItem>
        )}

        {/* View Song Details */}
        {onOpenDetails && (
          <DropdownMenuItem
            id={`${idPrefix}-action-view-details`}
            onClick={handleViewDetails}
            className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-cyan-500/15 hover:text-cyan-200 focus:bg-cyan-500/15 focus:text-cyan-200 outline-none"
          >
            <Info className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
            <span>View Song Details</span>
          </DropdownMenuItem>
        )}

        {/* Go to Artist (when available) */}
        {artistUrl && (
          <DropdownMenuItem
            id={`${idPrefix}-action-go-to-artist`}
            onClick={handleGoToArtist}
            className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-cyan-500/15 hover:text-cyan-200 focus:bg-cyan-500/15 focus:text-cyan-200 outline-none"
          >
            <UserIcon className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
            <span className="truncate">
              Go to Artist{artistDisplayName ? ` (${artistDisplayName})` : ""}
            </span>
          </DropdownMenuItem>
        )}

        {/* Go to Album (when available) */}
        {albumUrl && (
          <DropdownMenuItem
            id={`${idPrefix}-action-go-to-album`}
            onClick={handleGoToAlbum}
            className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-cyan-500/15 hover:text-cyan-200 focus:bg-cyan-500/15 focus:text-cyan-200 outline-none"
          >
            <Disc3 className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
            <span className="truncate">
              Go to Album{albumDisplayName ? ` (${albumDisplayName})` : ""}
            </span>
          </DropdownMenuItem>
        )}

        {/* Copy Song Link */}
        <DropdownMenuItem
          id={`${idPrefix}-action-copy-link`}
          onClick={handleCopyLink}
          className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-cyan-500/15 hover:text-cyan-200 focus:bg-cyan-500/15 focus:text-cyan-200 outline-none"
        >
          <Copy className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
          <span>Copy Song Link</span>
        </DropdownMenuItem>

        {/* Save to Time Capsule */}
        <DropdownMenuItem
          id={`${idPrefix}-action-time-capsule`}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
            closeFullScreen();
            router.push("/time-capsule");
          }}
          className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-purple-500/15 hover:text-purple-200 focus:bg-purple-500/15 focus:text-purple-200 outline-none"
        >
          <Clock className="mr-2.5 size-4 text-purple-400 transition group-hover:scale-110" />
          <span>Save to Time Capsule</span>
        </DropdownMenuItem>

        {/* Switch to Video Mode */}
        <DropdownMenuItem
          id={`${idPrefix}-action-video-mode`}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
            const store = usePlayerStore.getState();
            const info = resolveSongVideoInfo(
              song as Partial<Song> & Record<string, unknown>,
              store.videoSources,
              store.selectedVideoQuality
            );
            store.setActiveFullscreenMode("video");
            store.setPlayerMode(info.hasVideo && !info.isYouTube ? "video" : "audio");
            store.openFullScreen();
          }}
          className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/15 hover:text-cyan-100 focus:bg-cyan-500/15 focus:text-cyan-100 outline-none"
        >
          <Film className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
          <span>Video Mode</span>
        </DropdownMenuItem>

        {/* Launch Sonic Canvas */}
        <DropdownMenuItem
          id={`${idPrefix}-action-sonic-canvas`}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
            usePlayerStore.getState().openSonicCanvas();
          }}
          className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/15 hover:text-cyan-100 focus:bg-cyan-500/15 focus:text-cyan-100 outline-none"
        >
          <Waves className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
          <span>Launch Sonic Canvas</span>
        </DropdownMenuItem>

        {/* Playback & Crossfade Settings */}
        <DropdownMenuItem
          id={`${idPrefix}-action-playback-settings`}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
            usePlayerStore.getState().setIsPlaybackSettingsOpen(true);
          }}
          className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-purple-500/15 hover:text-purple-200 focus:bg-purple-500/15 focus:text-purple-200 outline-none"
        >
          <Sliders className="mr-2.5 size-4 text-purple-400 transition group-hover:scale-110" />
          <span>Crossfade & Playback Settings</span>
        </DropdownMenuItem>

        {/* TuneX Audio Lab (10-Band EQ) */}
        <DropdownMenuItem
          id={`${idPrefix}-action-audio-lab`}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
            usePlayerStore.getState().openAudioLab();
          }}
          className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/15 hover:text-cyan-100 focus:bg-cyan-500/15 focus:text-cyan-100 outline-none"
        >
          <SlidersHorizontal className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
          <span>TuneX Audio Lab (10-Band EQ)</span>
        </DropdownMenuItem>

        {/* Keyboard Shortcuts */}
        {onOpenShortcuts && (
          <DropdownMenuItem
            id={`${idPrefix}-action-shortcuts`}
            onClick={handleShortcuts}
            className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-primary transition hover:bg-cyan-500/15 hover:text-cyan-200 focus:bg-cyan-500/15 focus:text-cyan-200 outline-none"
          >
            <Keyboard className="mr-2.5 size-4 text-cyan-400 transition group-hover:scale-110" />
            <span>Keyboard Shortcuts</span>
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator className="my-1 bg-cyan-500/10" />

        {/* Close Menu */}
        <DropdownMenuItem
          id={`${idPrefix}-action-close-menu`}
          onClick={handleClose}
          className="group flex cursor-pointer items-center rounded-xl px-3 py-2 text-xs font-medium text-tx-muted transition hover:bg-white/10 hover:text-tx-hover focus:bg-white/10 focus:text-tx-hover outline-none"
        >
          <X className="mr-2.5 size-4 text-tx-muted transition group-hover:text-tx-hover" />
          <span>Close Menu</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default FullscreenThreeDotMenu;
