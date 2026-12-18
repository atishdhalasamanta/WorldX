"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

function Empty({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="empty"
      className={cn(
        "flex min-h-[16rem] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-violet-500/20 bg-gradient-to-b from-white/[0.02] to-transparent p-8 text-center animate-in fade-in-50",
        className
      )}
      {...props}
    />
  );
}

function EmptyIcon({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="empty-icon"
      className={cn(
        "mb-4 flex size-12 items-center justify-center rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/15 via-violet-600/10 to-transparent text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.15)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

function EmptyTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      data-slot="empty-title"
      className={cn(
        "font-display text-base font-bold tracking-tight text-slate-100",
        className
      )}
      {...props}
    />
  );
}

function EmptyDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      data-slot="empty-description"
      className={cn(
        "mt-1.5 max-w-sm text-xs font-sans leading-relaxed text-violet-300/60",
        className
      )}
      {...props}
    />
  );
}

function EmptyAction({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="empty-action"
      className={cn("mt-5 flex items-center gap-3", className)}
      {...props}
    />
  );
}

export {
  Empty,
  EmptyIcon,
  EmptyTitle,
  EmptyDescription,
  EmptyAction,
};

