"use client";

import * as React from "react";
import Link from "next/link";
import {
  ListMusic,
  Heart,
  History,
  Search,
  Cast,
  Headphones,
  Compass,
  Play,
  Plus,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface PremiumEmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  variant?: "default" | "compact" | "hero" | "inline";
  accentColor?: "cyan" | "indigo" | "rose" | "amber";
}

export function PremiumEmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  variant = "default",
  accentColor = "cyan",
  ...props
}: PremiumEmptyStateProps) {
  const accentGlow = {
    cyan: "from-[#06B6D4]/20 via-[#6366F1]/10 to-transparent border-[#06B6D4]/30 text-[#06B6D4] shadow-[0_0_30px_rgba(6,182,212,0.15)]",
    indigo: "from-[#6366F1]/25 via-[#8B5CF6]/15 to-transparent border-[#6366F1]/30 text-[#818CF8] shadow-[0_0_30px_rgba(99,102,241,0.18)]",
    rose: "from-rose-500/20 via-pink-500/10 to-transparent border-rose-500/30 text-rose-400 shadow-[0_0_30px_rgba(244,63,94,0.15)]",
    amber: "from-amber-500/20 via-orange-500/10 to-transparent border-amber-500/30 text-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.15)]",
  }[accentColor];

  const sizeClasses = {
    compact: "p-5 rounded-2xl",
    default: "p-8 sm:p-12 rounded-3xl",
    hero: "p-12 sm:p-16 min-h-[380px] rounded-3xl",
    inline: "p-4 rounded-xl",
  }[variant];

  return (
    <div
      className={cn(
        "relative overflow-hidden flex flex-col items-center justify-center border border-[#263451] bg-[#0D1426]/80 text-center backdrop-blur-2xl transition-all duration-300",
        sizeClasses,
        className
      )}
      {...props}
    >
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 size-48 rounded-full bg-gradient-to-b from-[#6366F1]/15 via-[#06B6D4]/10 to-transparent blur-3xl" />
      <div className="pointer-events-none absolute -bottom-12 left-1/2 -translate-x-1/2 size-48 rounded-full bg-gradient-to-t from-[#06B6D4]/10 to-transparent blur-2xl" />

      {Icon && (
        <div
          className={cn(
            "relative z-10 mb-4 grid place-items-center rounded-2xl bg-gradient-to-br border transition-transform duration-300 hover:scale-105",
            variant === "compact" ? "size-11" : "size-16",
            accentGlow
          )}
        >
          <Icon className={variant === "compact" ? "size-5" : "size-8"} />
        </div>
      )}

      <div className="relative z-10 max-w-md space-y-1.5">
        <h3
          className={cn(
            "font-display font-bold tracking-tight text-[#F8FAFC]",
            variant === "compact" ? "text-sm" : "text-lg sm:text-xl"
          )}
        >
          {title}
        </h3>
        {description && (
          <p
            className={cn(
              "font-sans text-[#8291AA] leading-relaxed",
              variant === "compact" ? "text-xs" : "text-xs sm:text-sm"
            )}
          >
            {description}
          </p>
        )}
      </div>

      {action && <div className="relative z-10 mt-5">{action}</div>}
    </div>
  );
}

// Preset Premium Empty States
export function EmptyRecentlyPlayedState({ onExplore }: { onExplore?: () => void }) {
  return (
    <PremiumEmptyState
      icon={History}
      accentColor="cyan"
      title="No Listening History Yet"
      description="Your recently played tracks, live albums, and mood sessions will be chronologically cataloged here."
      action={
        <Link href="/explore">
          <Button
            onClick={onExplore}
            className="h-9 px-4 gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs font-semibold shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:opacity-90"
          >
            <Compass className="size-3.5" />
            <span>Discover Soundscapes</span>
          </Button>
        </Link>
      }
    />
  );
}

export function EmptyPlaylistsState({ onCreate }: { onCreate?: () => void }) {
  return (
    <PremiumEmptyState
      icon={ListMusic}
      accentColor="indigo"
      title="No Soundscapes Created"
      description="Curate your personal sonic universe. Group high-res tracks into themed playlists and collaborative fusions."
      action={
        onCreate ? (
          <Button
            onClick={onCreate}
            className="h-9 px-4 gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs font-semibold shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:opacity-90"
          >
            <Plus className="size-3.5" />
            <span>Create First Playlist</span>
          </Button>
        ) : undefined
      }
    />
  );
}

export function EmptyFavoritesState() {
  return (
    <PremiumEmptyState
      icon={Heart}
      accentColor="rose"
      title="Your Favorites Are Empty"
      description="Tap the heart on any track across TuneX to pin it to your personal high-fidelity favorites library."
      action={
        <Link href="/explore">
          <Button
            variant="outline"
            className="h-9 px-4 gap-2 rounded-xl border-[#263451] bg-[#111A32] text-xs font-semibold text-[#F8FAFC] hover:bg-[#17213B] hover:text-[#06B6D4]"
          >
            <Play className="size-3.5 fill-current" />
            <span>Browse Trending Tracks</span>
          </Button>
        </Link>
      }
    />
  );
}

export function EmptyQueueState() {
  return (
    <PremiumEmptyState
      icon={Headphones}
      accentColor="cyan"
      variant="compact"
      title="Playback Queue Is Clear"
      description="Add tracks to your upcoming lineup or let Smart DJ intelligently queue harmonious soundscapes."
    />
  );
}

export function EmptySearchResultsState({ query }: { query?: string }) {
  return (
    <PremiumEmptyState
      icon={Search}
      accentColor="cyan"
      title={query ? `No results for "${query}"` : "Search TuneX Database"}
      description="Try searching by artist name, track title, album, movie soundtrack, or genre tag."
    />
  );
}

export function EmptyDevicesState({ onRefresh }: { onRefresh?: () => void }) {
  return (
    <PremiumEmptyState
      icon={Cast}
      accentColor="cyan"
      variant="compact"
      title="No External Audio Devices"
      description="Audio is routed through your default system speakers. Connect Bluetooth or AirPlay devices to switch output."
      action={
        onRefresh ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            className="h-8 px-3 gap-1.5 rounded-xl border-[#263451] bg-[#111A32] text-xs text-[#F8FAFC] hover:text-[#06B6D4]"
          >
            <RefreshCw className="size-3.5" />
            <span>Rescan Sinks</span>
          </Button>
        ) : undefined
      }
    />
  );
}

export default PremiumEmptyState;
