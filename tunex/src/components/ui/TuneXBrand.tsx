"use client";

import React from "react";
import Link from "next/link";
import { Logo } from "@/components/shared/Logo";
import { cn } from "@/lib/utils";

export interface TuneXBrandProps {
  collapsed?: boolean;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
  showSubtitle?: boolean;
  priority?: boolean;
}

/**
 * TuneX Logo Icon backed by the official /logo.png asset and centralized Logo component.
 * Preserves the genuine multicolour neon gradient with zero destructive brightness/invert filters.
 */
export function TuneXIcon({
  size = "md",
  className,
  priority = false,
}: {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
  priority?: boolean;
}) {
  const tileClasses: Record<string, string> = {
    xs: "size-6 rounded-md",
    sm: "size-8 rounded-lg",
    md: "size-9 rounded-xl",
    lg: "size-10 rounded-xl",
    xl: "size-12 rounded-2xl",
    "2xl": "size-16 rounded-2xl",
  };

  const imageDimensions: Record<string, number> = {
    xs: 16,
    sm: 22,
    md: 26,
    lg: 32,
    xl: 40,
    "2xl": 56,
  };

  const dim = imageDimensions[size] || 26;

  return (
    <div
      className={cn(
        "relative flex items-center justify-center shrink-0 border border-[#263451] bg-gradient-to-br from-[#17213B] via-[#111A32] to-[#080B16] shadow-[0_0_14px_rgba(6,182,212,0.25)] transition-all duration-300 group-hover:scale-105 group-hover:border-[#06B6D4]/60 group-hover:shadow-[0_0_20px_rgba(6,182,212,0.45)]",
        tileClasses[size] || tileClasses.md,
        className
      )}
      aria-label="TuneX"
    >
      {/* Ambient background micro-glow */}
      <div className="absolute inset-0 bg-radial from-cyan-400/20 via-transparent to-transparent opacity-80 rounded-inherit pointer-events-none" />

      {/* Official multicolour lightning bolt logo */}
      <Logo
        variant="icon"
        size={dim}
        priority={priority}
        alt="TuneX Logo"
        unoptimized
      />
    </div>
  );
}

/**
 * TuneX Brand Typography:
 * Wordmark + WorldX label.
 */
export function TuneXWordmark({
  compact = false,
  className,
}: {
  compact?: boolean;
  showSubtitle?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1.5 min-w-0 select-none", className)}>
      <span
        className={cn(
          "font-display font-black tracking-[0.2em] bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-100 bg-clip-text text-transparent truncate leading-none",
          compact ? "text-xs" : "text-sm sm:text-base"
        )}
      >
        TUNEX
      </span>
      <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-[8.5px] font-mono font-bold tracking-wider text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.2)] shrink-0">
        WORLDX TEAM
      </span>
    </div>
  );
}

/**
 * Full TuneX Brand link component.
 */
export function TuneXBrand({
  collapsed = false,
  compact = false,
  onClick,
  className,
  priority = false,
}: TuneXBrandProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={cn(
        "flex items-center gap-2.5 group select-none transition-transform duration-200 shrink-0 outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 rounded-xl",
        className
      )}
      aria-label="TuneX Home"
    >
      <TuneXIcon size={compact ? "sm" : "md"} priority={priority} />
      {!collapsed && (
        <TuneXWordmark compact={compact} />
      )}
    </Link>
  );
}

export default TuneXBrand;
