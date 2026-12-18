"use client";

import { useState } from "react";
import { Disc3, Music2, Film, Radio } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type ArtworkRatio = "square" | "video" | "poster" | "banner" | "circle";

export interface ArtworkSkeletonProps {
  ratio?: ArtworkRatio;
  className?: string;
  icon?: "disc" | "music" | "film" | "radio";
  size?: number | string;
}

export function ArtworkSkeleton({
  ratio = "square",
  className,
  icon = "disc",
  size,
}: ArtworkSkeletonProps) {
  const ratioValues: Record<ArtworkRatio, number> = {
    square: 1,
    video: 16 / 9,
    poster: 2 / 3,
    banner: 21 / 9,
    circle: 1,
  };

  const IconComponent = {
    disc: Disc3,
    music: Music2,
    film: Film,
    radio: Radio,
  }[icon];

  const content = (
    <div
      className={cn(
        "relative overflow-hidden bg-gradient-to-br from-[#111A32] via-[#17213B] to-[#0D1426] border border-[#263451]/60",
        ratio === "circle" ? "rounded-full" : "rounded-2xl",
        className
      )}
      style={size ? { width: size, height: size } : undefined}
    >
      {/* Animated shimmer sweep */}
      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#06B6D4]/10 to-transparent animate-[shimmer_2s_infinite]" />

      {/* Cyber ambient glow */}
      <div className="absolute inset-0 bg-radial-gradient from-[#6366F1]/10 via-transparent to-transparent opacity-50" />

      {/* Center watermark icon */}
      <div className="size-full flex items-center justify-center">
        <IconComponent className="size-8 text-[#06B6D4]/25 animate-pulse" />
      </div>
    </div>
  );

  if (ratio === "circle" || size) {
    return content;
  }

  return (
    <AspectRatio ratio={ratioValues[ratio]} className="w-full">
      {content}
    </AspectRatio>
  );
}

export interface ArtworkImageProps {
  src?: string | null;
  alt: string;
  ratio?: ArtworkRatio;
  className?: string;
  imageClassName?: string;
  fallbackIcon?: "disc" | "music" | "film";
  priority?: boolean;
  qualityBadge?: string;
}

export function ArtworkImage({
  src,
  alt,
  ratio = "square",
  className,
  imageClassName,
  fallbackIcon = "disc",
  priority = false,
  qualityBadge,
}: ArtworkImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const ratioValues: Record<ArtworkRatio, number> = {
    square: 1,
    video: 16 / 9,
    poster: 2 / 3,
    banner: 21 / 9,
    circle: 1,
  };

  const FallbackIcon = {
    disc: Disc3,
    music: Music2,
    film: Film,
  }[fallbackIcon];

  return (
    <AspectRatio ratio={ratioValues[ratio]} className="w-full">
      <div
        className={cn(
          "relative size-full overflow-hidden bg-[#0D1426] border border-[#263451]/60",
          ratio === "circle" ? "rounded-full" : "rounded-2xl",
          className
        )}
      >
        {/* Placeholder skeleton while loading or before load */}
        {(!isLoaded || hasError || !src) && (
          <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#111A32] via-[#17213B] to-[#0D1426] flex items-center justify-center">
            <FallbackIcon
              className={cn(
                "size-8 text-[#06B6D4]/30",
                !hasError && src && "animate-pulse"
              )}
            />
          </div>
        )}

        {/* Real image if available */}
        {src && !hasError && (
          <SafeImage
            src={src}
            alt={alt}
            fill
            priority={priority}
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
            className={cn(
              "object-cover transition-all duration-500",
              isLoaded ? "opacity-100 scale-100" : "opacity-0 scale-105",
              imageClassName
            )}
          />
        )}

        {/* High-res Audio Quality Badge */}
        {qualityBadge && (
          <div className="absolute bottom-2 left-2 z-10">
            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold tracking-wider uppercase bg-[#080B16]/85 text-[#06B6D4] border border-[#06B6D4]/30 backdrop-blur-md shadow-[0_0_8px_rgba(6,182,212,0.3)]">
              {qualityBadge}
            </span>
          </div>
        )}
      </div>
    </AspectRatio>
  );
}

export function ArtworkGridSkeleton({
  count = 6,
  ratio = "square",
  columns = "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6",
}: {
  count?: number;
  ratio?: ArtworkRatio;
  columns?: string;
}) {
  return (
    <div className={cn("grid gap-3 sm:gap-4", columns)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-2.5 rounded-2xl p-3 bg-[#111A32]/60 border border-[#263451]">
          <ArtworkSkeleton ratio={ratio} />
          <div className="space-y-1.5 pt-1">
            <Skeleton className="h-3.5 w-3/4 rounded-md" />
            <Skeleton className="h-3 w-1/2 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default ArtworkImage;
