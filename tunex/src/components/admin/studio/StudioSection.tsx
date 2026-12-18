"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";

interface StudioSectionProps {
  title: string;
  icon?: ReactNode;
  description?: string;
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
}

export function StudioSection({
  title,
  icon,
  description,
  children,
  className = "",
  defaultOpen: _defaultOpen = true,
}: StudioSectionProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6 backdrop-blur-sm ${className}`}
    >
      <div className="mb-6 flex items-center gap-3">
        {icon && (
          <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
            <div className="text-tx-primary">{icon}</div>
          </div>
        )}
        <div>
          <h2 className="text-lg font-semibold text-tx-heading">{title}</h2>
          {description && (
            <p className="text-xs text-violet-300/70">{description}</p>
          )}
        </div>
      </div>
      {children}
    </motion.section>
  );
}
