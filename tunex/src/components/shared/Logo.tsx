"use client";

import React, { useState, useId } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type LogoVariant = "icon" | "brand" | "full";
export type LogoSize = number | "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

export interface LogoProps {
  /**
   * "icon" for lightning bolt alone; "brand" or "full" for icon + "TuneX" wordmark + "WORLDX TEAM" badge.
   * Defaults to "icon".
   */
  variant?: LogoVariant;
  /**
   * Shorthand icon size in pixels or semantic tier.
   * Defaults to "md" (32px).
   */
  size?: LogoSize;
  /** Explicit width in pixels. Overrides size. */
  width?: number;
  /** Explicit height in pixels. Overrides size. */
  height?: number;
  /** Additional CSS class names for outer wrapper */
  className?: string;
  /** Additional CSS class names for the image element */
  imageClassName?: string;
  /** Optional link href (e.g. "/" or "/admin/dashboard") */
  href?: string;
  /** Priority flag for LCP optimization */
  priority?: boolean;
  /** Optional click callback */
  onClick?: () => void;
  /** Show the "WORLDX TEAM" or custom label badge in brand variant (default true) */
  showBadge?: boolean;
  /** Badge text (defaults to "WORLDX TEAM") */
  badgeText?: string;
  /** Accessible alt text (defaults to "TuneX Logo") */
  alt?: string;
  /** Disable Next.js image optimization if needed */
  unoptimized?: boolean;
  /** Add a vibrant neon aura glow that complements the multicolour gradient */
  glow?: boolean;
  /** Render compact layout on mobile/collapsed views */
  compact?: boolean;
}

const SIZE_MAP: Record<string, number> = {
  xs: 18,
  sm: 24,
  md: 32,
  lg: 48,
  xl: 64,
  "2xl": 80,
};

function resolveDimension(size?: LogoSize, override?: number): number {
  if (typeof override === "number" && override > 0) return override;
  if (typeof size === "number" && size > 0) return size;
  if (typeof size === "string" && SIZE_MAP[size]) return SIZE_MAP[size];
  return 32;
}

/**
 * High-fidelity fallback SVG lightning bolt with authentic TuneX multicolour gradient.
 * Used if static image loading is ever interrupted, preventing any broken image boxes.
 */
function FallbackLightningSvg({
  width,
  height,
  className,
}: {
  width: number;
  height: number;
  className?: string;
}) {
  const gradientId = useId();
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("select-none shrink-0", className)}
      role="img"
      aria-label="TuneX Logo"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="10%"
          y1="0%"
          x2="90%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="25%" stopColor="#8b5cf6" />
          <stop offset="50%" stopColor="#ec4899" />
          <stop offset="75%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
      </defs>
      {/* Black lightning interior matching genuine asset */}
      <polygon
        points="56,4 18,52 46,52 38,96 82,44 54,44"
        fill="#000000"
        stroke={`url(#${gradientId})`}
        strokeWidth="6"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

/**
 * Centralized TuneX Lightning Bolt Logo Component
 *
 * Requirements Met:
 * - Uses the authentic /logo.png multicolour lightning bolt asset.
 * - Supports icon-only and full-brand variants.
 * - Supports configurable width and height maintaining 1:1 original proportions.
 * - Enforces object-fit: contain.
 * - Strictly preserves transparency and original multicolour gradient (NO brightness-0, invert, or grayscale).
 * - Accessible alt text: "TuneX Logo".
 * - Resilient error handling with fallback to prevent broken image states.
 */
export function Logo({
  variant = "icon",
  size = "md",
  width,
  height,
  className,
  imageClassName,
  href,
  priority = false,
  onClick,
  showBadge = true,
  badgeText = "WORLDX TEAM",
  alt = "TuneX Logo",
  unoptimized = true,
  glow = false,
  compact = false,
}: LogoProps) {
  const [imgSrc, setImgSrc] = useState<string>("/logo.png");
  const [loadError, setLoadError] = useState<boolean>(false);

  // Compute symmetric width & height to guarantee 1:1 original proportions
  const dim = resolveDimension(size, width || height);
  const finalWidth = width ?? dim;
  const finalHeight = height ?? dim;

  const handleImageError = () => {
    if (imgSrc === "/logo.png") {
      // Try secondary path alias
      setImgSrc("/icon.png");
    } else {
      // Fallback to high-fidelity SVG so broken image never displays
      setLoadError(true);
    }
  };

  const imageElement = (
    <div
      className={cn(
        "relative inline-flex items-center justify-center shrink-0 select-none bg-transparent transition-transform duration-200",
        glow && "drop-shadow-[0_0_12px_rgba(6,182,212,0.4)]",
        className
      )}
      style={{
        width: finalWidth,
        height: finalHeight,
      }}
    >
      {!loadError ? (
        <Image
          src={imgSrc}
          alt={alt}
          width={finalWidth}
          height={finalHeight}
          priority={priority}
          unoptimized={unoptimized}
          onError={handleImageError}
          className={cn(
            "object-contain select-none max-w-full max-h-full transition-transform duration-200",
            imageClassName
          )}
          style={{
            objectFit: "contain",
            width: `${finalWidth}px`,
            height: `${finalHeight}px`,
          }}
        />
      ) : (
        <FallbackLightningSvg
          width={finalWidth}
          height={finalHeight}
          className={imageClassName}
        />
      )}
    </div>
  );

  // If icon-only variant
  if (variant === "icon") {
    if (href) {
      return (
        <Link
          href={href}
          onClick={onClick}
          className="inline-flex items-center justify-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-lg"
          aria-label={alt}
        >
          {imageElement}
        </Link>
      );
    }
    return imageElement;
  }

  // Full-brand variant: Lightning bolt icon + Wordmark + Optional badge
  const brandContent = (
    <div
      className={cn(
        "inline-flex items-center gap-2.5 min-w-0 select-none group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl transition-all duration-200",
        className
      )}
      onClick={onClick}
    >
      {imageElement}

      <div className="flex items-center gap-1.5 min-w-0">
        <span
          className={cn(
            "font-display font-black tracking-[0.2em] bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-100 bg-clip-text text-transparent truncate leading-none transition-all duration-200 group-hover:drop-shadow-[0_0_10px_rgba(6,182,212,0.5)]",
            compact ? "text-xs" : "text-sm sm:text-base"
          )}
        >
          TUNEX
        </span>

        {showBadge && !compact && (
          <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-[8.5px] font-mono font-bold tracking-wider text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.2)] shrink-0 select-none">
            {badgeText}
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl"
        aria-label="TuneX Home"
      >
        {brandContent}
      </Link>
    );
  }

  return brandContent;
}

export default Logo;

/**
 * Convenient aliases
 */
export const TuneXLogo = Logo;
export const LogoIcon = (props: Omit<LogoProps, "variant">) => <Logo {...props} variant="icon" />;
export const LogoBrand = (props: Omit<LogoProps, "variant">) => <Logo {...props} variant="brand" />;
