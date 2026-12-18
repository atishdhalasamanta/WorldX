"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AdminFilterBarProps {
  children: ReactNode;
  className?: string;
}

export function AdminFilterBar({ children, className }: AdminFilterBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 rounded-2xl border border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl mb-6 shadow-md",
        className
      )}
    >
      {children}
    </motion.div>
  );
}
