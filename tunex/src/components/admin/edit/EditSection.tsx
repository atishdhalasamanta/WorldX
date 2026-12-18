"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface EditSectionProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  headerActions?: React.ReactNode;
  accent?: "cyan" | "violet" | "blue" | "emerald";
}

export function EditSection({
  title,
  description,
  icon,
  badge,
  children,
  className = "",
  headerActions,
  accent = "cyan",
}: EditSectionProps) {
  const accentClasses = {
    cyan: "border-cyan-500/20 shadow-cyan-950/20 from-cyan-500/5",
    violet: "border-violet-500/20 shadow-violet-950/20 from-violet-500/5",
    blue: "border-blue-500/20 shadow-blue-950/20 from-blue-500/5",
    emerald: "border-emerald-500/20 shadow-emerald-950/20 from-emerald-500/5",
  }[accent];

  const iconAccentClasses = {
    cyan: "bg-cyan-500/10 border-cyan-500/25 text-cyan-400",
    violet: "bg-violet-500/10 border-violet-500/25 text-violet-400",
    blue: "bg-blue-500/10 border-blue-500/25 text-blue-400",
    emerald: "bg-emerald-500/10 border-emerald-500/25 text-emerald-400",
  }[accent];

  return (
    <div
      className={cn(
        "relative rounded-2xl border bg-gradient-to-b to-transparent p-5 sm:p-6 backdrop-blur-xl shadow-xl transition-all duration-300 hover:border-cyan-500/30",
        accentClasses,
        "bg-[#080d22]/80",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-violet-500/15 pb-4 mb-5">
        <div className="flex items-center gap-3">
          {icon && (
            <div
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-xl border shadow-sm",
                iconAccentClasses
              )}
            >
              {icon}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-bold text-white tracking-wide">
                {title}
              </h3>
              {badge}
            </div>
            {description && (
              <p className="mt-0.5 text-xs text-violet-200/60 leading-relaxed">
                {description}
              </p>
            )}
          </div>
        </div>

        {headerActions && (
          <div className="flex items-center gap-2">{headerActions}</div>
        )}
      </div>

      <div className="space-y-4">{children}</div>
    </div>
  );
}

