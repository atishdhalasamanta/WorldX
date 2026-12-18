"use client";

import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Disc3,
  Heart,
  Maximize2,
  Music2,
  Share2,
  Download,
  Info,
  GitFork,
} from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { getGenuineAudioQuality } from "@/lib/audio-quality";

type AudioViewProps = {
  song: Song;
  audioError?: boolean;
  isBuffering?: boolean;
  isPlaying?: boolean;
  size?: "lg" | "sm";
  isLiked?: boolean;
  onToggleLike?: () => void;
  onOpenCinema?: () => void;
  onShare?: () => void;
  onDownload?: () => void;
  onOpenDetails?: () => void;
};

export function AudioView({
  song,
  audioError = false,
  isBuffering = false,
  isPlaying = false,
  size = "lg",
  isLiked = false,
  onToggleLike,
  onOpenCinema,
  onShare,
  onDownload,
  onOpenDetails,
}: AudioViewProps) {
  const reduceMotion = useReducedMotion();
  const [imageFailed, setImageFailed] = useState(false);
  const [imageKey, setImageKey] = useState(song.id);

  if (imageKey !== song.id) {
    setImageKey(song.id);
    if (imageFailed) setImageFailed(false);
  }

  const quality = getGenuineAudioQuality(song.audio, song);

  const artworkClass =
    size === "lg" ? "max-w-[min(52vh,26rem)]" : "max-w-[min(38vh,18rem)]";

  // Parse artists if multiple or single
  const artistList =
    song.artists && song.artists.length > 0
      ? song.artists
      : [{ id: song.artist_id || "unknown", name: song.artist, slug: song.artist_slug || song.artist }];

  const albumHref = song.album_slug
    ? `/albums/${song.album_slug}`
    : song.album_id
      ? `/albums/${song.album_id}`
      : null;

  return (
    <div className="flex w-full flex-col items-center text-center">
      {/* Album Artwork Container */}
      <div className={cn("relative w-full", artworkClass)}>
        {/* Dynamic Ambient Blur Glow */}
        <motion.div
          aria-hidden
          className="absolute -inset-6 rounded-[3.5rem] bg-[radial-gradient(circle_at_50%_50%,rgba(6,182,212,0.4),rgba(139,92,246,0.3),rgba(236,72,153,0.15),transparent_70%)] blur-3xl pointer-events-none"
          animate={
            reduceMotion || !isPlaying
              ? { opacity: 0.45, scale: 1 }
              : { opacity: [0.4, 0.75, 0.4], scale: [1, 1.08, 1] }
          }
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 5, repeat: Infinity, ease: "easeInOut" }
          }
        />

        {/* Artwork Card with Vinyl/CD Sheen */}
        <motion.div
          animate={
            reduceMotion || !isPlaying
              ? { scale: 1, rotate: 0 }
              : { scale: [1, 1.02, 1] }
          }
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 6, repeat: Infinity, ease: "easeInOut" }
          }
          className="group relative aspect-square overflow-hidden rounded-[2.5rem] border border-cyan-500/25 bg-black/50 shadow-[0_30px_100px_rgba(0,0,0,0.85),0_0_50px_rgba(6,182,212,0.18)]"
        >
          {song.image && !imageFailed ? (
            <SafeImage
              src={song.image}
              alt={`${song.title} cover art`}
              fill
              sizes="(max-width: 640px) 85vw, (max-width: 1024px) 45vw, 26rem"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              priority
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-cyan-950/70 via-[#0b0b16] to-black text-cyan-300/35">
              <Music2 className="size-16" />
            </div>
          )}

          {/* Physical Vinyl/Glass Overlay */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/40 via-transparent to-cyan-400/[0.08]"
          />

          {/* Hover Overlay with Quick Cinema Button */}
          {onOpenCinema && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 backdrop-blur-[2px]">
              <button
                type="button"
                onClick={onOpenCinema}
                className="flex items-center gap-2 rounded-full border border-cyan-400/50 bg-black/70 px-4 py-2 text-xs font-bold uppercase tracking-wider text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:scale-105 transition"
              >
                <Maximize2 className="size-4 text-cyan-400" />
                <span>Cinema Mode</span>
              </button>
            </div>
          )}

          {/* Buffering Indicator */}
          {isBuffering && (
            <div className="absolute inset-0 grid place-items-center bg-black/55 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3">
                <Disc3
                  className={cn(
                    "size-10 text-cyan-400",
                    !reduceMotion && "animate-spin"
                  )}
                  style={{ animationDuration: "2.4s" }}
                />
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-200/80">
                  Buffering Stream
                </p>
              </div>
            </div>
          )}

          {/* Audio Error */}
          {audioError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/85 p-6 text-center">
              <AlertCircle className="size-9 text-rose-400" />
              <p className="text-sm font-semibold text-tx-primary">Audio unavailable</p>
              <p className="text-xs text-cyan-200/50">
                This audio file could not be streamed.
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Metadata & Artist Showcase */}
      <div className="mt-6 flex flex-col items-center gap-2 w-full max-w-sm">
        {/* Quality Badge */}
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "font-mono text-numeric rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border",
              quality.colorClass
            )}
          >
            {quality.badge}
          </span>
          {song.genre && (
            <span className="font-display rounded-full border border-cyan-500/20 bg-cyan-950/20 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-200/70">
              {song.genre}
            </span>
          )}
        </div>

        {/* Title */}
        <h2 className="font-display text-balance text-2xl font-extrabold tracking-tight text-tx-heading drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] sm:text-3xl line-clamp-2">
          {song.title}
        </h2>

        {/* Associated Artists with Links */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm text-cyan-200/80">
          {artistList.map((artist, idx) => (
            <span key={artist.id || idx} className="flex items-center">
              <Link
                href={`/artists/${artist.slug || artist.id || encodeURIComponent(artist.name)}`}
                className="font-sans font-medium text-cyan-300/85 hover:text-cyan-100 hover:underline transition"
              >
                {artist.name}
              </Link>
              {idx < artistList.length - 1 && (
                <span className="mx-1 text-cyan-200/40">,</span>
              )}
            </span>
          ))}
        </div>

        {/* Album or Movie Information */}
        {song.album && (
          <p className="font-sans text-xs text-tx-muted">
            {albumHref ? (
              <Link
                href={albumHref}
                className="hover:text-tx-hover hover:underline transition"
              >
                {song.album}
              </Link>
            ) : (
              <span>{song.album}</span>
            )}
          </p>
        )}

        {/* Artwork Action Pill Row */}
        <div className="mt-3 flex items-center justify-center gap-2 pt-2 border-t border-cyan-500/10">
          {/* Like */}
          {onToggleLike && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onToggleLike}
                  aria-label={isLiked ? "Unlike song" : "Like song"}
                  className={cn(
                    "grid size-9 place-items-center rounded-2xl border transition",
                    isLiked
                      ? "border-rose-500/50 bg-rose-500/20 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.3)]"
                      : "border-cyan-500/20 bg-cyan-950/20 text-cyan-200/60 hover:border-cyan-400/40 hover:text-tx-hover"
                  )}
                >
                  <Heart className={cn("size-4", isLiked && "fill-current")} />
                </button>
              </TooltipTrigger>
              <TooltipContent>{isLiked ? "Unlike track" : "Like track"}</TooltipContent>
            </Tooltip>
          )}

          {/* Cinema Mode */}
          {onOpenCinema && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onOpenCinema}
                  aria-label="Enter cinema mode (C)"
                  className="grid size-9 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-950/20 text-cyan-200/60 hover:border-cyan-400/40 hover:text-tx-hover transition"
                >
                  <Maximize2 className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Cinema Mode (C)</TooltipContent>
            </Tooltip>
          )}

          {/* Song DNA */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                href={`/song-dna?id=${song.id}`}
                aria-label="Explore Song DNA"
                className="grid size-9 place-items-center rounded-2xl border border-cyan-500/25 bg-cyan-950/20 text-cyan-300 hover:border-cyan-400/60 hover:bg-cyan-500/20 hover:text-tx-hover transition shadow-[0_0_12px_rgba(6,182,212,0.15)]"
              >
                <GitFork className="size-4" />
              </Link>
            </TooltipTrigger>
            <TooltipContent>Song DNA Genome</TooltipContent>
          </Tooltip>

          {/* Share */}
          {onShare && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onShare}
                  aria-label="Share song"
                  className="grid size-9 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-950/20 text-cyan-200/60 hover:border-cyan-400/40 hover:text-tx-hover transition"
                >
                  <Share2 className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Share track</TooltipContent>
            </Tooltip>
          )}

          {/* Download */}
          {onDownload && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onDownload}
                  aria-label="Download song"
                  className="grid size-9 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-950/20 text-cyan-200/60 hover:border-cyan-400/40 hover:text-tx-hover transition"
                >
                  <Download className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Download audio</TooltipContent>
            </Tooltip>
          )}

          {/* Details */}
          {onOpenDetails && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onOpenDetails}
                  aria-label="Track details (I)"
                  className="grid size-9 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-950/20 text-cyan-200/60 hover:border-cyan-400/40 hover:text-tx-hover transition"
                >
                  <Info className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Track details (I)</TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  );
}

export default AudioView;
