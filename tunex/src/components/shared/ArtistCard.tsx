"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Play, Heart, MoreHorizontal, Radio, Share2, ExternalLink, Check, Music2 } from "lucide-react";
import { useState, useCallback, useEffect, useMemo } from "react";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import { MediaImage } from "@/components/media";
import { resolveTuneXTheme } from "@/lib/theme/resolver";

import { themeToCssVariables } from "@/lib/theme/hooks";

export interface Artist {
  id: string;
  name: string;
  image?: string | null;
  photo_url?: string | null; // For compatibility with Supabase data
  cover_image_url?: string | null;
  followers?: number;
  bio?: string;
  is_verified?: boolean;
  genres?: string[];
  popular_song?: string;
  popular_song_title?: string;
  slug?: string;
  website_url?: string | null;
  social_links?: {
    instagram?: string;
    facebook?: string;
    twitter?: string;
    youtube?: string;
  };
  custom_theme?: Record<string, unknown> | null;
}

interface ArtistCardProps {
  artist: Artist;
  index?: number;
  onPlay?: (artist: Artist) => void;
  onFollow?: (artistId: string) => void;
  isFollowing?: boolean;
  isLoading?: boolean;
  onShare?: (artist: Artist) => void;
  onStartRadio?: (artist: Artist) => void;
  onOpenArtist?: (artistId: string) => void;
}

export function ArtistCard({
  artist,
  index = 0,
  onPlay,
  onFollow,
  isFollowing = false,
  isLoading = false,
  onShare,
  onStartRadio,
  onOpenArtist,
}: ArtistCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [localFollowing, setLocalFollowing] = useState(isFollowing);
  const { user } = useUser();

  const cssVars = useMemo(() => {
    const raw = artist.custom_theme && typeof artist.custom_theme === "object"
      ? artist.custom_theme
      : { mode: "solid" as const, primary: "#6366f1", secondary: "#a855f7", accent: "#06B6D4" };
    return themeToCssVariables(resolveTuneXTheme(raw));
  }, [artist.custom_theme]);

  // Normalize artist data to handle both image and photo_url fields
  const normalizedArtist = useMemo(() => ({
    ...artist,
    image: artist.image || artist.photo_url || null,
  }), [artist]);

  useEffect(() => {
    queueMicrotask(() => {
      setLocalFollowing(isFollowing);
    });
  }, [isFollowing]);

  const formatFollowers = (count?: number) => {
    if (!count) return "0";
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toLocaleString();
  };

  const handlePlay = useCallback(() => {
    onPlay?.(normalizedArtist);
  }, [normalizedArtist, onPlay]);

  const handleFollow = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (!user) {
      toast.error("Authentication required. Please sign in to follow artists");
      return;
    }

    try {
      const response = await fetch("/api/artists/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artistId: normalizedArtist.id, action: localFollowing ? "unfollow" : "follow" }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update follow status");
      }

      setLocalFollowing(!localFollowing);
      onFollow?.(normalizedArtist.id);

      toast.success(localFollowing ? `You unfollowed ${normalizedArtist.name}` : `You're now following ${normalizedArtist.name}`);
    } catch (error) {
      console.error("Failed to toggle follow:", error);
      toast.error("Failed to update follow status");
    }
  }, [normalizedArtist, localFollowing, user, onFollow]);

  const handleMenuToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu((prev) => !prev);
  }, []);

  const handleShare = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onShare?.(normalizedArtist);
    setShowMenu(false);
  }, [normalizedArtist, onShare]);

  const handleStartRadio = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onStartRadio?.(normalizedArtist);
    setShowMenu(false);
  }, [normalizedArtist, onStartRadio]);

  const handleOpenArtist = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (onOpenArtist) {
      onOpenArtist(normalizedArtist.id);
    } else if (normalizedArtist.slug) {
      window.open(`/artist/${normalizedArtist.slug}`, "_blank");
    }
    setShowMenu(false);
  }, [normalizedArtist.id, normalizedArtist.slug, onOpenArtist]);

  if (isLoading) {
    return (
      <div className="group">
        <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
        </div>
        <div className="h-4 bg-[#0f021a]/50 rounded animate-pulse mb-1.5 w-3/4" />
        <div className="h-3 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05 }}
      className="group relative"
      style={cssVars as React.CSSProperties}
    >
      <div
        className="relative aspect-[4/3] rounded-2xl overflow-hidden mb-3 cursor-pointer border border-transparent hover:border-violet-500/20 transition-all duration-300"
        onClick={handlePlay}
      >
        <MediaImage
          src={normalizedArtist.cover_image_url || normalizedArtist.image}
          alt={normalizedArtist.name}
          aspectRatio="square"
          fallbackType="artist"
          className="border-0"
          priority={index < 6}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {normalizedArtist.is_verified && (
          <div className="absolute top-2 right-2">
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/90 text-tx-primary text-[10px] font-bold backdrop-blur-sm"
            >
              <Check className="size-3" />
              VERIFIED
            </motion.div>
          </div>
        )}

        <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation();
              handlePlay();
            }}
            className="grid size-12 place-items-center rounded-full bg-indigo-500 text-tx-primary shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 transition-all"
            aria-label="Play"
          >
            <Play className="size-5 fill-current ml-0.5" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleFollow}
            className={`grid size-10 place-items-center rounded-full backdrop-blur-xl transition-all ${
              localFollowing
                ? "bg-indigo-500/90 text-tx-primary shadow-lg shadow-indigo-500/30"
                : "bg-black/40 text-tx-primary hover:bg-black/60"
            }`}
            aria-label={localFollowing ? "Unfollow" : "Follow"}
          >
            <Heart className={`size-4 ${localFollowing ? "fill-current" : ""}`} />
          </motion.button>
        </div>

        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none shadow-[0_0_30px_rgba(99,102,241,0.15)]" />
      </div>

      <div className="px-0.5">
        <h3
          className="font-display truncate text-sm font-semibold tracking-tight text-tx-heading group-hover:text-tx-hover transition-colors"
        >
          {normalizedArtist.name}
        </h3>
        <p
          className="font-mono text-numeric truncate text-xs text-tx-metadata mt-0.5"
        >
          {formatFollowers(normalizedArtist.followers)} followers
        </p>
        {normalizedArtist.genres && normalizedArtist.genres.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {normalizedArtist.genres.slice(0, 2).map((genre) => (
              <span key={genre} className="font-display text-[9px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-cyan-950/40 text-cyan-300/80 border border-cyan-500/20">
                {genre}
              </span>
            ))}
          </div>
        )}
        {normalizedArtist.popular_song_title && (
          <p className="font-sans truncate text-[11px] text-tx-secondary/80 mt-1">
            <Music2 className="size-2.5 inline mr-1 text-cyan-400" />
            {normalizedArtist.popular_song_title}
          </p>
        )}
        <div className="flex items-center justify-between mt-1">
          <div className="relative">
            <button
              onClick={handleMenuToggle}
              className="p-1 rounded-lg text-violet-300/50 hover:text-tx-hover hover:bg-violet-950/30 transition-all opacity-0 group-hover:opacity-100"
              aria-label="More options"
            >
              <MoreHorizontal className="size-3.5" />
            </button>
            <AnimatePresence>
              {showMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -5, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -5, scale: 0.95 }}
                  className="absolute right-0 top-full mt-1 z-50 w-48 rounded-xl border border-violet-500/20 bg-[#111A32]/95 py-1.5 shadow-xl backdrop-blur-xl"
                  role="menu"
                >
                  <button
                    onClick={(e) => { e.stopPropagation(); handlePlay(); setShowMenu(false); }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                    role="menuitem"
                  >
                    <Play className="size-3.5" />
                    Play Popular Songs
                  </button>
                  {onStartRadio && (
                    <button
                      onClick={handleStartRadio}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                      role="menuitem"
                    >
                      <Radio className="size-3.5" />
                      Start Radio
                    </button>
                  )}
                  <div className="border-t border-violet-500/20 my-1" />
                  <button
                    onClick={handleFollow}
                    className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                    role="menuitem"
                  >
                    <Heart className={`size-3.5 ${localFollowing ? "fill-indigo-400 text-indigo-400" : ""}`} />
                    {localFollowing ? "Unfollow" : "Follow"}
                  </button>
                  {onShare && (
                    <button
                      onClick={handleShare}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                      role="menuitem"
                    >
                      <Share2 className="size-3.5" />
                      Share
                    </button>
                  )}
                  {(onOpenArtist || artist.slug) && (
                    <button
                      onClick={handleOpenArtist}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-metadata hover:bg-violet-950/30 transition-colors"
                      role="menuitem"
                    >
                      <ExternalLink className="size-3.5" />
                      Open Artist
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function ArtistCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#111A32] border border-[#263451] mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#111A32] to-[#17213B] animate-pulse" />
      </div>
      <div className="h-4 bg-[#111A32] rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#111A32]/70 rounded animate-pulse w-1/2" />
    </div>
  );
}
