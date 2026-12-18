"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Shared shell for the Company Approval Admin Registration System pages.
 * Dark WorldX-themed card centered on the page.
 */
export function AdminAuthShell({
  children,
  title,
  subtitle,
  logo,
  className,
}: {
  children?: React.ReactNode;
  title?: string;
  subtitle?: string;
  logo?: React.ReactNode;
  className?: string;
}) {
  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-y-auto px-4 py-10 scrollbar-hidden">
      {/* ambient background */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(circle at 20% 10%, rgba(168,85,247,0.28), transparent 40%), radial-gradient(circle at 80% 90%, rgba(124, 56, 237,0.22), transparent 45%), radial-gradient(circle at 50% 50%, rgba(249,115,22,0.10), transparent 50%), linear-gradient(135deg,#090b18,#160a2a,#240832)",
        }}
      />

      <div
        className={cn(
          "glass w-full max-w-md rounded-3xl p-8 text-center text-foreground",
          className
        )}
      >
        {logo ? (
          <div className="mb-6 flex flex-col items-center gap-2">
            {logo}
          </div>
        ) : (
          <Link
            href="/admin/register"
            className="mb-6 inline-flex flex-col items-center gap-1"
          >
            <span className="text-sm font-extrabold uppercase tracking-[0.35em] bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              WorldX
            </span>
            <span className="text-xs text-muted-foreground">
              Admin Registration
            </span>
          </Link>
        )}

        {title && (
          <h1 className="text-2xl font-bold text-heading">{title}</h1>
        )}
        {subtitle && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
        )}

        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
