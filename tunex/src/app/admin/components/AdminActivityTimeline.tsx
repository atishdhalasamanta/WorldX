"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AdminActivityTimelineProps {
  items: {
    id: string;
    title: string;
    description?: string;
    timestamp: string;
    icon?: ReactNode;
    color?: "violet" | "cyan" | "emerald" | "amber" | "red";
  }[];
  className?: string;
}

const colorMap = {
  violet: "bg-violet-500/15 border-violet-500/30 text-violet-300",
  cyan: "bg-cyan-500/15 border-cyan-500/30 text-cyan-300",
  emerald: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
  amber: "bg-amber-500/15 border-amber-500/30 text-amber-400",
  red: "bg-rose-500/15 border-rose-500/30 text-rose-400",
};

export function AdminActivityTimeline({ items, className }: AdminActivityTimelineProps) {
  return (
    <div className={cn("space-y-4", className)}>
      {items.map((item, idx) => (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: idx * 0.05 }}
          className="flex gap-3"
        >
          <div className="flex flex-col items-center">
            <div className={cn("grid size-8 place-items-center rounded-xl border shrink-0", colorMap[item.color || "cyan"])}>
              {item.icon}
            </div>
            {idx < items.length - 1 && <div className="w-px flex-1 bg-[#263451] mt-2" />}
          </div>
          <div className="flex-1 pb-4 min-w-0">
            <p className="text-xs font-semibold text-[#F8FAFC]">{item.title}</p>
            {item.description && <p className="text-xs text-[#8291AA] mt-1 leading-relaxed">{item.description}</p>}
            <p className="text-[10px] text-[#06B6D4] mt-1.5 font-mono">{item.timestamp}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export default AdminActivityTimeline;
