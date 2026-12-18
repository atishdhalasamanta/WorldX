"use client";

import { motion } from "framer-motion";
import { Play, Users, Music2, Flame, Share2 } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { useState, useCallback } from "react";
import { useLongPress } from "@/lib/hooks/useLongPress";

export interface Fusion {
  id: string;
  name: string;
  description?: string;
  cover_url?: string;
  fusion_type: "duo" | "group" | "artist" | "movie" | "mood" | "genre";
  match_score: number;
  is_dynamic: boolean;
  member_count?: number;
  song_count?: number;
  created_by?: string;
  created_at?: string;
  members?: { name: string; image?: string }[];
  match_breakdown?: { label: string; score: number }[];
}

interface FusionCardProps {
  fusion: Fusion;
  index?: number;
  onPlay?: (fusion: Fusion) => void;
  isLoading?: boolean;
  onShare?: (fusion: Fusion) => void;
}

const fusionTypeConfig: Record<Fusion["fusion_type"], { bg: string; text: string }> = {
  duo: { bg: "bg-violet-500/90", text: "DUO" },
  group: { bg: "bg-indigo-500/90", text: "GROUP" },
  artist: { bg: "bg-sky-500/90", text: "ARTIST" },
  movie: { bg: "bg-purple-500/90", text: "MOVIE" },
  mood: { bg: "bg-cyan-500/90", text: "MOOD" },
  genre: { bg: "bg-emerald-500/90", text: "GENRE" },
};

export function FusionCard({
  fusion,
  index = 0,
  onPlay,
  isLoading = false,
  onShare,
}: FusionCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [, setShowMenu] = useState(false);

  const config = fusionTypeConfig[fusion.fusion_type];

  const { touchProps: longPressTouchProps } = useLongPress({
    onLongPress: () => setShowMenu(true),
    onClick: () => onPlay?.(fusion),
    delay: 500,
  });

  const formatCount = (count?: number) => {
    if (!count) return "0";
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const handlePlay = useCallback(() => {
    onPlay?.(fusion);
  }, [fusion, onPlay]);

  const handleShare = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onShare?.(fusion);
  }, [fusion, onShare]);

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
    >
      <div
        className="relative aspect-square rounded-2xl overflow-hidden bg-[#0f021a]/30 mb-3 cursor-pointer border border-transparent hover:border-violet-500/20 transition-all duration-300"
        {...longPressTouchProps}
      >
        {fusion.cover_url ? (
          <SafeImage
            src={fusion.cover_url}
            alt={fusion.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`object-cover transition-all duration-500 group-hover:scale-105 ${
              imageLoaded ? "opacity-100" : "opacity-0"
            }`}
            onLoad={() => setImageLoaded(true)}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-purple-600/20 to-indigo-800/20 flex items-center justify-center">
            <Flame className="w-12 h-12 text-purple-400/40" />
          </div>
        )}

        {!imageLoaded && fusion.cover_url && (
          <div className="absolute inset-0 bg-[#0f021a]/50 animate-pulse" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="absolute top-2 left-2">
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg ${config.bg} text-tx-metadata text-[10px] font-bold backdrop-blur-sm`}
          >
            {config.text}
          </motion.span>
        </div>

        {fusion.is_dynamic && (
          <div className="absolute top-2 right-2">
            <motion.span
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-500/90 text-tx-primary text-[10px] font-bold backdrop-blur-sm"
            >
              <Flame className="size-3" />
              DYNAMIC
            </motion.span>
          </div>
        )}

        <div className="absolute bottom-2 left-2">
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-500/90 text-tx-primary text-[10px] font-bold backdrop-blur-sm"
          >
            {fusion.match_score}% Match
          </motion.span>
        </div>

        {fusion.members && fusion.members.length > 0 && (
          <div className="absolute bottom-2 right-2 flex -space-x-2">
            {fusion.members.slice(0, 3).map((member, i) => (
              <div
                key={i}
                className="relative size-6 rounded-full border-2 border-violet-950 overflow-hidden bg-[#0f021a]"
              >
                {member.image ? (
                  <SafeImage src={member.image} alt={member.name} fill className="object-cover" sizes="24px" />
                ) : (
                  <Users className="size-3 text-violet-300/70 m-auto mt-1.5" />
                )}
              </div>
            ))}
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
            className="grid size-12 place-items-center rounded-full bg-violet-500 text-tx-primary shadow-lg shadow-violet-500/30 hover:shadow-violet-500/50 transition-all"
            aria-label="Play fusion"
          >
            <Play className="size-5 fill-current ml-0.5" />
          </motion.button>
          {onShare && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation();
                handleShare(e);
              }}
              className="grid size-10 place-items-center rounded-full bg-black/40 text-tx-primary backdrop-blur-xl transition-all hover:bg-black/60"
              aria-label="Share fusion"
            >
              <Share2 className="size-4" />
            </motion.button>
          )}
        </div>

        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none shadow-[0_0_30px_rgba(124, 56, 237,0.15)]" />
      </div>

      <div className="px-0.5">
        <h3 className="truncate text-sm font-semibold text-tx-heading group-hover:text-tx-hover transition-colors">
          {fusion.name}
        </h3>
        {fusion.description && (
          <p className="truncate text-[10px] text-violet-300/50">
            {fusion.description}
          </p>
        )}
        {fusion.match_breakdown && fusion.match_breakdown.length > 0 && (
          <div className="mt-1 space-y-0.5">
            {fusion.match_breakdown.slice(0, 2).map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="flex-1 h-1 rounded-full bg-[#0f021a] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500"
                    style={{ width: `${item.score}%` }}
                  />
                </div>
                <span className="text-[9px] text-violet-300/50 w-12 text-right">{item.score}%</span>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-center gap-3 mt-1">
          {fusion.member_count !== undefined && (
            <p className="text-[10px] text-violet-300/50 flex items-center gap-1">
              <Users className="size-3" />
              {formatCount(fusion.member_count)} members
            </p>
          )}
          {fusion.song_count !== undefined && (
            <p className="text-[10px] text-violet-300/50 flex items-center gap-1">
              <Music2 className="size-3" />
              {formatCount(fusion.song_count)} songs
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export function FusionCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#0f021a]/30 mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
      </div>
      <div className="h-4 bg-[#0f021a]/30 rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#0f021a]/20 rounded animate-pulse w-1/2" />
    </div>
  );
}

