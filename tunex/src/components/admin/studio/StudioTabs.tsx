"use client";

import { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

export interface StudioTab {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  count?: string | number;
}

export interface StudioTabsProps {
  tabs: StudioTab[];
  activeTab: string;
  onChange: (tabId: string) => void;
  children: ReactNode;
  defaultOpenTab?: string;
}

export function StudioTabs({ tabs, activeTab, onChange, children }: StudioTabsProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-violet-500/20">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                "relative flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-all whitespace-nowrap",
                isActive
                  ? "text-cyan-300 border-b-2 border-cyan-400"
                  : "text-violet-300/70 hover:text-tx-hover hover:border-b-2 hover:border-violet-500/30"
              )}
            >
              {tab.icon && <tab.icon className="size-4" />}
              {tab.label}
              {tab.count !== undefined && (
                <span className="inline-flex items-center justify-center size-5 rounded-full text-[10px] font-medium bg-violet-950/40 text-violet-300/70">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
