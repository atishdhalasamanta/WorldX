"use client";

import React from "react";
import {
  Sun,
  Sparkles,
  Wind,
  Zap,
  Moon,
  Heart,
  CloudRain,
  LucideIcon,
} from "lucide-react";
import type { MoodType } from "@/types/time-capsule";

interface MoodConfig {
  label: MoodType;
  icon: LucideIcon;
  gradient: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  glow: string;
}

export const MOOD_CONFIGS: Record<MoodType, MoodConfig> = {
  Happy: {
    label: "Happy",
    icon: Sun,
    gradient: "from-amber-400 to-yellow-500",
    badgeBg: "bg-amber-500/15",
    badgeBorder: "border-amber-400/40",
    badgeText: "text-amber-300",
    glow: "shadow-[0_0_12px_rgba(245,158,11,0.25)]",
  },
  Nostalgic: {
    label: "Nostalgic",
    icon: Sparkles,
    gradient: "from-fuchsia-500 to-purple-600",
    badgeBg: "bg-fuchsia-500/15",
    badgeBorder: "border-fuchsia-400/40",
    badgeText: "text-fuchsia-300",
    glow: "shadow-[0_0_12px_rgba(217,70,239,0.3)]",
  },
  Peaceful: {
    label: "Peaceful",
    icon: Wind,
    gradient: "from-teal-400 to-cyan-500",
    badgeBg: "bg-cyan-500/15",
    badgeBorder: "border-cyan-400/40",
    badgeText: "text-cyan-300",
    glow: "shadow-[0_0_12px_rgba(6,182,212,0.25)]",
  },
  Energetic: {
    label: "Energetic",
    icon: Zap,
    gradient: "from-rose-500 to-amber-500",
    badgeBg: "bg-rose-500/15",
    badgeBorder: "border-rose-400/40",
    badgeText: "text-rose-300",
    glow: "shadow-[0_0_12px_rgba(244,63,94,0.3)]",
  },
  Reflective: {
    label: "Reflective",
    icon: Moon,
    gradient: "from-indigo-500 to-purple-500",
    badgeBg: "bg-indigo-500/15",
    badgeBorder: "border-indigo-400/40",
    badgeText: "text-indigo-300",
    glow: "shadow-[0_0_12px_rgba(99,102,241,0.25)]",
  },
  Romantic: {
    label: "Romantic",
    icon: Heart,
    gradient: "from-pink-500 to-rose-600",
    badgeBg: "bg-pink-500/15",
    badgeBorder: "border-pink-400/40",
    badgeText: "text-pink-300",
    glow: "shadow-[0_0_12px_rgba(236,72,153,0.3)]",
  },
  Melancholic: {
    label: "Melancholic",
    icon: CloudRain,
    gradient: "from-sky-500 to-slate-500",
    badgeBg: "bg-sky-500/15",
    badgeBorder: "border-sky-400/40",
    badgeText: "text-sky-300",
    glow: "shadow-[0_0_12px_rgba(14,165,233,0.25)]",
  },
};

interface MoodBadgeProps {
  mood: MoodType;
  size?: "sm" | "md" | "lg";
  className?: string;
  showIcon?: boolean;
}

export function MoodBadge({
  mood,
  size = "md",
  className = "",
  showIcon = true,
}: MoodBadgeProps) {
  const cfg = MOOD_CONFIGS[mood] || MOOD_CONFIGS.Nostalgic;
  const Icon = cfg.icon;

  const sizeClasses = {
    sm: "px-2 py-0.5 text-[11px] gap-1",
    md: "px-2.5 py-1 text-xs gap-1.5",
    lg: "px-3.5 py-1.5 text-sm gap-2",
  };

  const iconSizes = {
    sm: "size-3",
    md: "size-3.5",
    lg: "size-4",
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border backdrop-blur-md transition-all ${
        cfg.badgeBg
      } ${cfg.badgeBorder} ${cfg.badgeText} ${cfg.glow} ${sizeClasses[size]} ${className}`}
    >
      {showIcon && <Icon className={`${iconSizes[size]} shrink-0`} />}
      <span>{cfg.label}</span>
    </span>
  );
}
