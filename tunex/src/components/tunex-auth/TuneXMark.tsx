"use client";

import { Logo } from "@/components/shared/Logo";

/**
 * TuneX monogram mark backed by the genuine public /logo.png asset and centralized Logo.
 * Maintains true multicolour neon gradient with zero destructive CSS filters (no brightness-0 invert).
 */
export function TuneXMark({
  size = 28,
  className,
  priority = false,
}: {
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Logo
      variant="icon"
      size={size}
      className={className}
      priority={priority}
      alt="TuneX Logo"
    />
  );
}

export default TuneXMark;
