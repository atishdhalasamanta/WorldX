"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const statusVariants = cva(
  "inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border transition-colors",
  {
    variants: {
      variant: {
        success: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
        warning: "border-amber-500/25 bg-amber-500/10 text-amber-300",
        error: "border-rose-500/25 bg-rose-500/10 text-rose-300",
        info: "border-blue-500/25 bg-blue-500/10 text-blue-300",
        cyan: "border-cyan-500/25 bg-cyan-500/10 text-cyan-300",
        neutral: "border-cyan-500/20 bg-cyan-500/10 text-cyan-200",
        violet: "border-violet-500/25 bg-violet-500/10 text-violet-300",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

interface AdminStatusBadgeProps extends VariantProps<typeof statusVariants> {
  children: ReactNode;
  className?: string;
  dot?: boolean;
}

export function AdminStatusBadge({ children, variant = "neutral", className, dot }: AdminStatusBadgeProps) {
  const dotColor =
    variant === "success"
      ? "bg-emerald-400"
      : variant === "error"
      ? "bg-rose-400"
      : variant === "warning"
      ? "bg-amber-400"
      : variant === "violet"
      ? "bg-violet-400"
      : "bg-cyan-400";

  return (
    <span className={cn(statusVariants({ variant }), className)}>
      {dot && (
        <span className="relative flex size-1.5 shrink-0">
          <span className={cn("absolute inset-0 rounded-full animate-ping opacity-75", dotColor)} />
          <span className={cn("relative size-1.5 rounded-full", dotColor)} />
        </span>
      )}
      {children}
    </span>
  );
}

export default AdminStatusBadge;
