"use client";

import Link from "next/link";
import { Logo } from "@/components/shared/Logo";
import { cn } from "@/lib/utils";

export interface AdminBrandLogoProps {
  /** Collapsed sidebar state — centers the mark and hides the wordmark. */
  collapsed?: boolean;
  /** Show the TuneX wordmark next to the icon (default true). */
  showWordmark?: boolean;
  /** "sm" for the compact admin header mark, "md" for the sidebar (default). */
  size?: "sm" | "md";
  className?: string;
}

const TILE_SIZES = {
  sm: { tile: "size-8", iconSize: 22, glow: "size-8", pad: "p-[2px]" },
  md: { tile: "size-9", iconSize: 26, glow: "size-9", pad: "p-0.5" },
} as const;

/**
 * Shared TuneX admin brand mark: official logo icon + wordmark + WorldX branding.
 * Used by the admin sidebar and header so branding is implemented in exactly one place.
 * Clicking it always navigates to /admin/dashboard.
 */
export function AdminBrandLogo({
  collapsed = false,
  showWordmark = true,
  size = "md",
  className,
}: AdminBrandLogoProps) {
  const withWordmark = !collapsed && showWordmark;
  const s = TILE_SIZES[size];

  return (
    <Link
      href="/admin/dashboard"
      aria-label="TuneX Admin Dashboard — Powered by WorldX Team"
      title="Go to dashboard"
      className={cn(
        "group relative flex items-center gap-3 rounded-xl outline-none transition-all duration-300 select-none",
        "focus-visible:ring-2 focus-visible:ring-[#22d3ee]/60 focus-visible:ring-offset-1 focus-visible:ring-offset-[#090b18]",
        collapsed ? "justify-center p-1" : s.pad,
        className
      )}
    >
      {/* Glow layer — subtle cyan/violet aura that intensifies on hover */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute rounded-xl bg-gradient-to-br from-[#22d3ee]/25 via-[#8b5cf6]/25 to-[#6366f1]/25 blur-md",
          "transition-opacity duration-300",
          collapsed ? "inset-0" : cn("left-0 top-1/2 -translate-y-1/2", s.glow)
        )}
      />

      <span
        className={cn(
          "relative flex shrink-0 items-center justify-center rounded-xl",
          "border border-[#263451] bg-gradient-to-br from-[#17213B] via-[#111A32] to-[#080B16]",
          "shadow-[0_0_14px_rgba(6,182,212,0.25)] transition-all duration-300 ease-out",
          "group-hover:scale-[1.04] group-hover:border-[#06B6D4]/70",
          "group-hover:shadow-[0_0_20px_rgba(6,182,212,0.4),0_0_30px_rgba(99,102,241,0.3)]",
          s.tile
        )}
      >
        <Logo
          variant="icon"
          size={s.iconSize}
          priority
          alt="TuneX Logo"
        />
      </span>

      {withWordmark && (
        <span className="flex min-w-0 flex-col leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="bg-gradient-to-r from-[#22d3ee] via-[#67e8f9] to-[#c4b5fd] bg-clip-text text-sm font-bold tracking-tight text-transparent transition-all duration-300 group-hover:drop-shadow-[0_0_10px_rgba(34,211,238,0.4)]">
              TuneX
            </span>
            <span className="rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              Admin
            </span>
          </div>
          <span className="mt-0.5 text-[9px] font-medium tracking-wide text-slate-400 group-hover:text-cyan-200/90 transition-colors truncate max-w-[170px]">
            Powered by WorldX Team
          </span>
        </span>
      )}
    </Link>
  );
}

export default AdminBrandLogo;
