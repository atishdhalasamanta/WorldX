"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface AdminQuickAction {
  label: string;
  href?: string;
  onClick?: () => void;
  icon: ReactNode;
  accent?: "violet" | "cyan" | "blue" | "emerald" | "pink";
}

const accentStyles = {
  violet: "from-violet-500/15 to-violet-600/5 border-violet-500/20 text-violet-300 hover:border-violet-500/40 hover:bg-violet-500/20",
  cyan: "from-cyan-500/15 to-cyan-600/5 border-cyan-500/20 text-cyan-300 hover:border-cyan-500/40 hover:bg-cyan-500/20",
  blue: "from-blue-500/15 to-blue-600/5 border-blue-500/20 text-blue-300 hover:border-blue-500/40 hover:bg-blue-500/20",
  emerald: "from-emerald-500/15 to-emerald-600/5 border-emerald-500/20 text-emerald-300 hover:border-emerald-500/40 hover:bg-emerald-500/20",
  pink: "from-pink-500/15 to-pink-600/5 border-pink-500/20 text-pink-300 hover:border-pink-500/40 hover:bg-pink-500/20",
};

interface AdminQuickActionsProps {
  actions: AdminQuickAction[];
  title?: string;
  className?: string;
}

export function AdminQuickActions({ actions, title = "Quick Actions", className }: AdminQuickActionsProps) {
  return (
    <div className={cn("rounded-2xl border border-[#263451] bg-[#111A32]/90 backdrop-blur-xl p-5 shadow-xl", className)}>
      <h3 className="text-sm font-bold text-[#F8FAFC] font-display uppercase tracking-wider mb-4">{title}</h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {actions.map((action, idx) => {
          const content = (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              whileHover={{ y: -2, transition: { duration: 0.15 } }}
              className={cn(
                "flex flex-col items-center gap-2.5 p-4 rounded-xl border bg-gradient-to-br cursor-pointer transition-all duration-200",
                accentStyles[action.accent || "cyan"]
              )}
              onClick={action.onClick}
            >
              <div className="grid size-10 place-items-center rounded-xl bg-white/5 border border-white/5">
                {action.icon}
              </div>
              <span className="text-xs font-semibold text-center leading-tight">{action.label}</span>
            </motion.div>
          );

          if (action.href) {
            return (
              <Link key={action.label} href={action.href} className="block no-underline">
                {content}
              </Link>
            );
          }

          return <div key={action.label}>{content}</div>;
        })}
      </div>
    </div>
  );
}

export default AdminQuickActions;
