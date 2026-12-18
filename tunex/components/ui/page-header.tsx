"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "./badge";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumb?: BreadcrumbItem[];
  badge?: string;
  badgeVariant?: "neon" | "violet" | "success" | "warning" | "destructive" | "secondary";
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  breadcrumb,
  badge,
  badgeVariant = "neon",
  actions,
  className,
  children,
}: PageHeaderProps) {
  return (
    <div className={cn("space-y-4 pb-2", className)}>
      {breadcrumb && breadcrumb.length > 0 && (
        <nav aria-label="Breadcrumbs" className="flex items-center gap-1.5 text-xs text-violet-300/60">
          {breadcrumb.map((crumb, idx) => {
            const isLast = idx === breadcrumb.length - 1;
            return (
              <React.Fragment key={crumb.label}>
                {idx > 0 && <ChevronRight className="size-3 text-violet-500/40 shrink-0" />}
                {crumb.href && !isLast ? (
                  <Link
                    href={crumb.href}
                    className="hover:text-cyan-300 transition-colors font-medium truncate max-w-[120px] sm:max-w-none"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className={cn("font-medium truncate max-w-[140px] sm:max-w-none", isLast ? "text-cyan-400 font-semibold" : "")}>
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-slate-100">
              {title}
            </h1>
            {badge && (
              <Badge variant={badgeVariant} className="text-[11px] font-mono px-2 py-0.5">
                {badge}
              </Badge>
            )}
          </div>
          {description && (
            <p className="text-xs sm:text-sm text-violet-200/70 max-w-2xl leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {actions && <div className="flex items-center gap-2.5 shrink-0 flex-wrap">{actions}</div>}
      </div>

      {children}
    </div>
  );
}
