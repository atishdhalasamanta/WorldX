"use client";

import { cn } from "@/lib/utils";

interface AdminSkeletonProps {
  className?: string;
  variant?: "text" | "circular" | "rectangular";
  width?: string | number;
  height?: string | number;
}

export function AdminSkeleton({ className, variant = "rectangular", width, height }: AdminSkeletonProps) {
  const base = "animate-pulse bg-gradient-to-r from-cyan-500/10 via-cyan-500/15 to-cyan-500/10 bg-[length:200%_100%]";
  const variants = {
    text: "h-4 rounded-md",
    circular: "rounded-full",
    rectangular: "rounded-lg",
  };

  return (
    <div
      className={cn(base, variants[variant], className)}
      style={{
        width: width ?? (variant === "text" ? "100%" : undefined),
        height: height ?? (variant === "text" ? undefined : "100%"),
      }}
    />
  );
}

export function AdminSkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 p-4 rounded-xl border border-[#263451] bg-[#111A32]/60">
          <AdminSkeleton variant="circular" width={40} height={40} />
          <div className="flex-1 space-y-2">
            <AdminSkeleton variant="text" width="60%" />
            <AdminSkeleton variant="text" width="40%" />
          </div>
          <AdminSkeleton variant="text" width={80} />
        </div>
      ))}
    </div>
  );
}

export function AdminSkeletonCards({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-xl border border-[#263451] bg-[#111A32]/60 p-5 space-y-3">
          <AdminSkeleton variant="rectangular" height={140} />
          <AdminSkeleton variant="text" width="70%" />
          <AdminSkeleton variant="text" width="40%" />
        </div>
      ))}
    </div>
  );
}

export function AdminSkeletonChart({ height = 240 }: { height?: number }) {
  return (
    <div className="rounded-xl border border-cyan-500/15 bg-[#111A32]/60 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <AdminSkeleton variant="text" width={140} height={16} />
        <AdminSkeleton variant="text" width={80} height={14} />
      </div>
      <div className="w-full flex items-end gap-3 pt-4" style={{ height }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 bg-cyan-500/15 rounded-t-md animate-pulse"
            style={{ height: `${20 + ((i * 13) % 75)}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export default AdminSkeleton;
