"use client";

import { motion } from "framer-motion";

type BadgeVariant =
  | "new"
  | "trending"
  | "video"
  | "lyrics"
  | "verified"
  | "discover"
  | "fusion"
  | "favorite"
  | "fake"
  | "explicit"
  | "hd"
  | "live"
  | "audio"
  | "private"
  | "public"
  | "unlisted"
  | "collaborative"
  | "dynamic"
  | "static";

interface CardBadgeProps {
  variant: BadgeVariant;
  children: React.ReactNode;
  className?: string;
  iconOnly?: boolean;
}

const badgeConfig: Record<BadgeVariant, { bg: string; icon: React.ReactNode }> = {
  new: { bg: "bg-emerald-500/90", icon: null },
  trending: { bg: "bg-cyan-500/90", icon: null },
  video: { bg: "bg-cyan-500/90", icon: null },
  lyrics: { bg: "bg-indigo-500/90", icon: null },
  verified: { bg: "bg-sky-500/90", icon: null },
  discover: { bg: "bg-cyan-500/90", icon: null },
  fusion: { bg: "bg-primary/90", icon: null },
  favorite: { bg: "bg-primary/90", icon: null },
  fake: { bg: "bg-primary/90", icon: null },
  explicit: { bg: "bg-cyan-700/90", icon: null },
  hd: { bg: "bg-blue-500/90", icon: null },
  live: { bg: "bg-primary/90", icon: null },
  audio: { bg: "bg-emerald-600/90", icon: null },
  private: { bg: "bg-primary/90", icon: null },
  public: { bg: "bg-emerald-500/90", icon: null },
  unlisted: { bg: "bg-cyan-600/90", icon: null },
  collaborative: { bg: "bg-blue-500/90", icon: null },
  dynamic: { bg: "bg-primary/90", icon: null },
  static: { bg: "bg-primary/90", icon: null },
};

export function CardBadge({ variant, children, className = "", iconOnly = false }: CardBadgeProps) {
  const config = badgeConfig[variant];
  return (
    <motion.span
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${config.bg} text-primary-foreground font-display text-[9px] sm:text-[10px] font-bold tracking-wider uppercase backdrop-blur-sm ${className}`}
    >
      {!iconOnly && children}
    </motion.span>
  );
}

