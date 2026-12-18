"use client";

import * as React from "react";
import Link from "next/link";
import { type LucideIcon, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface PageHeaderBreadcrumb {
  label: string;
  href?: string;
}

export interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: string | React.ReactNode;
  icon?: LucideIcon;
  breadcrumbs?: PageHeaderBreadcrumb[];
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  badge,
  icon: Icon,
  breadcrumbs,
  actions,
  className,
  children,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col gap-4 border-b border-cyan-500/10 pb-6 pt-2 mb-6 sm:mb-8",
        className
      )}
    >
      {/* Optional Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav
          aria-label="Breadcrumbs"
          className="flex items-center gap-1.5 text-xs text-violet-300/60 font-sans"
        >
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={crumb.label}>
                {crumb.href && !isLast ? (
                  <Link
                    href={crumb.href}
                    className="hover:text-cyan-300 transition-colors"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    className={cn(
                      isLast
                        ? "text-cyan-300 font-semibold tracking-wide"
                        : "text-violet-300/60"
                    )}
                  >
                    {crumb.label}
                  </span>
                )}
                {!isLast && (
                  <ChevronRight className="size-3 text-violet-500/40 shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </nav>
      )}

      {/* Main Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          {Icon && (
            <div className="grid size-10 sm:size-11 place-items-center rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/60 via-black/80 to-violet-950/60 shadow-[0_0_20px_rgba(6,182,212,0.2)] shrink-0">
              <Icon className="size-5 sm:size-5.5 text-cyan-400" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-100 via-violet-200 to-indigo-200 bg-clip-text text-transparent truncate">
                {title}
              </h1>

              {badge && (
                typeof badge === "string" ? (
                  <Badge
                    variant="outline"
                    className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                  >
                    {badge}
                  </Badge>
                ) : (
                  badge
                )
              )}
            </div>

            {description && (
              <p className="mt-1 font-sans text-xs sm:text-sm text-violet-300/70 line-clamp-2 max-w-3xl">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Action Controls */}
        {actions && (
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 flex-wrap">
            {actions}
          </div>
        )}
      </div>

      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}
