"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface AdminChartCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  delay?: number;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}

export function AdminChartCard({
  title,
  description,
  children,
  className,
  delay = 0,
  loading,
  error,
  onRetry,
}: AdminChartCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={cn(
        "relative rounded-2xl border border-[#263451] bg-gradient-to-br from-[#17213B] to-[#111A32] backdrop-blur-xl p-5 sm:p-6 shadow-xl overflow-hidden",
        className
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/[0.02] to-transparent pointer-events-none" />
      <div className="relative">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-100 font-display uppercase tracking-wider">{title}</h3>
            {description && <p className="text-xs text-slate-400 mt-1 font-sans">{description}</p>}
          </div>
        </div>
        {loading ? (
          <div className="space-y-3">
            <div className="h-52 bg-cyan-500/[0.06] rounded-xl animate-pulse" />
            <div className="h-4 w-1/2 bg-cyan-500/[0.06] rounded-md animate-pulse" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-10 gap-3">
            <p className="text-xs text-rose-400 font-medium">{error}</p>
            {onRetry && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="gap-1.5 h-8 text-xs rounded-xl border-cyan-500/20 text-cyan-300 hover:bg-cyan-500/10"
              >
                <RefreshCw className="size-3" />
                <span>Retry</span>
              </Button>
            )}
          </div>
        ) : (
          children
        )}
      </div>
    </motion.div>
  );
}

export default AdminChartCard;
