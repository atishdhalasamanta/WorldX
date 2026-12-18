"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export interface LoadingStateProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "spinner" | "skeleton" | "wave" | "card";
  title?: string;
  description?: string;
  size?: "sm" | "default" | "lg" | "fullscreen";
}

export function LoadingState({
  variant = "spinner",
  title = "Loading...",
  description,
  size = "default",
  className,
  ...props
}: LoadingStateProps) {
  if (size === "fullscreen") {
    return (
      <div
        className={cn(
          "fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090b18]/90 backdrop-blur-xl p-6 text-center select-none",
          className
        )}
        {...props}
      >
        <div className="relative mb-5 flex size-18 items-center justify-center rounded-2xl border border-cyan-500/30 bg-[#111A32] shadow-[0_0_30px_rgba(6,182,212,0.35)] p-2">
          <Logo variant="icon" size={48} priority glow alt="TuneX Logo" />
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-violet-600/20 via-transparent to-cyan-500/20 pointer-events-none" />
        </div>
        <h3 className="font-display text-lg font-bold tracking-tight text-[#f8fafc]">
          {title}
        </h3>
        {description && (
          <p className="mt-1 max-w-sm text-xs text-[#c4b5fd]/80 leading-relaxed font-sans">
            {description}
          </p>
        )}
      </div>
    );
  }

  if (variant === "wave") {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-2xl border border-violet-500/15 bg-[#111A32]/60 p-8 text-center",
          className
        )}
        {...props}
      >
        <div className="flex items-end gap-1.5 h-8 mb-4">
          {[12, 24, 32, 18, 28, 14, 22].map((h, i) => (
            <div
              key={i}
              style={{ height: `${h}px` }}
              className="w-1.5 rounded-full bg-gradient-to-t from-violet-500 to-cyan-400 animate-pulse shadow-[0_0_8px_rgba(6,182,212,0.5)]"
            />
          ))}
        </div>
        <h4 className="font-display text-sm font-semibold text-[#f8fafc]">{title}</h4>
        {description && (
          <p className="mt-1 text-xs text-[#c4b5fd]/70 max-w-xs">{description}</p>
        )}
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div
        className={cn(
          "flex flex-col gap-3 rounded-2xl border border-violet-500/15 bg-[#111A32]/80 p-5 shadow-xl backdrop-blur-xl animate-pulse",
          className
        )}
        {...props}
      >
        <div className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-xl bg-violet-500/10" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-4 w-3/4 rounded-lg bg-violet-500/10" />
            <Skeleton className="h-3 w-1/2 rounded-lg bg-violet-500/10" />
          </div>
        </div>
        <Skeleton className="h-2 w-full rounded-full bg-violet-500/10 mt-2" />
      </div>
    );
  }

  if (variant === "skeleton") {
    return (
      <div className={cn("space-y-3 w-full p-4 animate-pulse", className)} {...props}>
        <Skeleton className="h-6 w-1/3 rounded-lg bg-violet-500/10" />
        <Skeleton className="h-10 w-full rounded-xl bg-violet-500/10" />
        <Skeleton className="h-10 w-full rounded-xl bg-violet-500/10" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-violet-500/15 bg-[#111A32]/70 p-8 text-center backdrop-blur-xl",
        size === "sm" ? "p-4 min-h-[8rem]" : "p-8 min-h-[14rem]",
        className
      )}
      {...props}
    >
      <div className="mb-3.5 grid size-12 place-items-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
        <Loader2 className="size-6 animate-spin" />
      </div>
      <h4 className="font-display text-sm font-semibold text-[#f8fafc]">{title}</h4>
      {description && (
        <p className="mt-1 text-xs text-[#c4b5fd]/80 max-w-xs">{description}</p>
      )}
    </div>
  );
}

export function TableLoadingRows({
  columns = 5,
  rows = 5,
}: {
  columns?: number;
  rows?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-violet-500/10 animate-pulse">
          {Array.from({ length: columns }).map((_, c) => (
            <td key={c} className="p-3.5">
              <Skeleton className="h-4 w-full max-w-[120px] rounded-md bg-violet-500/10" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
