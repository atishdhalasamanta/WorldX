"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AdminSectionProps {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  delay?: number;
}

export function AdminSection({
  title,
  description,
  children,
  className,
  contentClassName,
  delay = 0,
}: AdminSectionProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className={cn("mb-8", className)}
    >
      {(title || description) && (
        <div className="mb-4">
          {title && (
            <h2 className="text-lg font-bold font-display tracking-tight text-slate-100">
              {title}
            </h2>
          )}
          {description && (
            <p className="text-xs sm:text-sm text-slate-400 mt-1 font-sans leading-relaxed">
              {description}
            </p>
          )}
        </div>
      )}
      <div
        className={cn(
          "relative rounded-2xl border border-[#263451] bg-[#111A32]/85 p-4 sm:p-6 backdrop-blur-xl shadow-xl min-w-0 max-w-full overflow-hidden",
          contentClassName
        )}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/[0.02] to-transparent pointer-events-none" />
        <div className="relative min-w-0 max-w-full">{children}</div>
      </div>
    </motion.section>
  );
}

export default AdminSection;
