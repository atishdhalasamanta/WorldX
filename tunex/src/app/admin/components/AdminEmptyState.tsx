"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

interface AdminEmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function AdminEmptyState({
  icon,
  title,
  description,
  action,
  className,
}: AdminEmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "flex flex-col items-center justify-center py-16 sm:py-20 px-4 text-center",
        className
      )}
    >
      <div className="mb-4 grid size-16 place-items-center rounded-2xl bg-cyan-500/10 border border-[#263451] text-cyan-300 shadow-[0_0_25px_rgba(6,182,212,0.15)]">
        {icon || <Sparkles className="size-7 text-cyan-400" />}
      </div>
      <h3 className="text-base sm:text-lg font-bold text-[#F8FAFC] font-display mb-1.5">
        {title}
      </h3>
      {description && (
        <p className="text-xs sm:text-sm text-[#8291AA] max-w-md mb-5 leading-relaxed font-sans">
          {description}
        </p>
      )}
      {action && <div className="mt-1">{action}</div>}
    </motion.div>
  );
}

export default AdminEmptyState;
