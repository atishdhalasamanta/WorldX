"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { LucideIcon, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Card, CardContent } from "./card";
import { Skeleton } from "./skeleton";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: LucideIcon;
  trend?: {
    value: number;
    label?: string;
    direction?: "up" | "down" | "neutral";
  };
  accent?: string;
  loading?: boolean;
  className?: string;
  onClick?: () => void;
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  accent = "from-violet-500 to-cyan-500",
  loading = false,
  className,
  onClick,
}: StatCardProps) {
  if (loading) {
    return (
      <Card className={cn("border-violet-500/20 bg-[#11142a]/85 backdrop-blur-xl", className)}>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-24 bg-violet-500/15 rounded-lg" />
            <Skeleton className="size-9 bg-violet-500/15 rounded-xl" />
          </div>
          <Skeleton className="h-8 w-32 bg-violet-500/20 rounded-lg" />
          <Skeleton className="h-3 w-40 bg-violet-500/10 rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      whileHover={onClick ? { scale: 1.01 } : undefined}
      whileTap={onClick ? { scale: 0.99 } : undefined}
      onClick={onClick}
      className={cn(onClick && "cursor-pointer")}
    >
      <Card
        className={cn(
          "group relative overflow-hidden border-violet-500/20 bg-[#11142a]/85 backdrop-blur-xl transition-all duration-300 hover:border-violet-500/40 hover:shadow-[0_8px_30px_rgba(139,92,246,0.12)]",
          className
        )}
      >
        {/* Top subtle gradient highlight bar */}
        <div
          className={cn(
            "absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r opacity-60 group-hover:opacity-100 transition-opacity",
            accent
          )}
        />

        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-violet-300/70">
                {title}
              </p>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-100">
                {value}
              </h3>
            </div>

            {Icon && (
              <div
                className={cn(
                  "grid size-10 place-items-center rounded-xl border border-violet-500/25 bg-[#17152e] text-cyan-400 shadow-sm shadow-black/40 group-hover:scale-105 group-hover:border-cyan-400/40 transition-all"
                )}
              >
                <Icon className="size-5" />
              </div>
            )}
          </div>

          {(description || trend) && (
            <div className="mt-3 flex items-center gap-2 pt-2 border-t border-violet-500/10 text-xs">
              {trend && (
                <span
                  className={cn(
                    "flex items-center gap-1 font-mono font-semibold text-[11px] px-1.5 py-0.5 rounded-md",
                    trend.direction === "up" || (!trend.direction && trend.value > 0)
                      ? "text-emerald-300 bg-emerald-500/15 border border-emerald-500/25"
                      : trend.direction === "down" || (!trend.direction && trend.value < 0)
                      ? "text-rose-300 bg-rose-500/15 border border-rose-500/25"
                      : "text-slate-300 bg-slate-500/15 border border-slate-500/25"
                  )}
                >
                  {trend.direction === "up" || (!trend.direction && trend.value > 0) ? (
                    <TrendingUp className="size-3" />
                  ) : trend.direction === "down" || (!trend.direction && trend.value < 0) ? (
                    <TrendingDown className="size-3" />
                  ) : (
                    <Minus className="size-3" />
                  )}
                  {Math.abs(trend.value)}%
                </span>
              )}

              {description && (
                <span className="text-violet-300/60 truncate">
                  {description}
                </span>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function StatsGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
        className
      )}
    >
      {children}
    </div>
  );
}
