"use client";

import { Logo } from "@/components/shared/Logo";

export { TuneXIcon, TuneXBrand, TuneXWordmark } from "@/components/ui/TuneXBrand";
export { Logo, LogoIcon, LogoBrand } from "@/components/shared/Logo";

export interface TuneXLogoProps {
  size?: number;
  className?: string;
  priority?: boolean;
  unoptimized?: boolean;
}

/**
 * Direct TuneX logo component backed by the public /logo.png asset and centralized Logo.
 * Maintains genuine multicolour neon gradient with zero destructive CSS filters (no brightness-0 invert).
 */
export function TuneXLogo({
  size = 32,
  className,
  priority = false,
  unoptimized = false,
}: TuneXLogoProps) {
  return (
    <Logo
      variant="icon"
      size={size}
      className={className}
      priority={priority}
      unoptimized={unoptimized}
      alt="TuneX Logo"
    />
  );
}

export default TuneXLogo;
