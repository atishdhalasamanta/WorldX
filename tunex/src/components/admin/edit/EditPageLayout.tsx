"use client";

import React, { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EditPageLayoutProps {
  children: ReactNode;
  header?: ReactNode;
  sidebar?: ReactNode;
  actions?: ReactNode;
  className?: string;
  maxWidth?: "default" | "full" | "narrow";
}

export function EditPageLayout({
  children,
  header,
  sidebar,
  actions,
  className = "",
  maxWidth = "default",
}: EditPageLayoutProps) {
  const maxW = {
    narrow: "max-w-5xl",
    default: "max-w-[1600px]",
    full: "max-w-none",
  }[maxWidth];

  return (
    <div
      className={cn(
        "relative min-h-screen bg-[#040714] text-slate-100 p-4 sm:p-6 lg:p-8 overflow-hidden",
        className
      )}
    >
      {/* Ambient Futuristic Glows */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-48 -top-48 size-[550px] rounded-full bg-violet-600/12 blur-[140px]" />
        <div className="absolute right-0 top-1/4 size-[500px] rounded-full bg-cyan-500/10 blur-[130px]" />
        <div className="absolute bottom-10 left-1/3 size-[450px] rounded-full bg-blue-600/10 blur-[140px]" />
        <div className="absolute bottom-0 right-10 size-[350px] rounded-full bg-emerald-500/5 blur-[120px]" />
      </div>

      <div className={cn("relative z-10 mx-auto w-full", maxW)}>
        {/* Page Header */}
        {header && <header className="mb-6">{header}</header>}

        {/* Layout Grid: Content + Sidebar */}
        <div
          className={cn(
            "grid gap-6",
            sidebar
              ? "grid-cols-1 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_400px]"
              : "grid-cols-1"
          )}
        >
          <main className="min-w-0 space-y-6">{children}</main>

          {sidebar && (
            <aside className="space-y-6 lg:sticky lg:top-6 lg:h-fit">
              {sidebar}
            </aside>
          )}
        </div>

        {/* Sticky Actions Bar */}
        {actions && <div className="mt-8">{actions}</div>}
      </div>
    </div>
  );
}

