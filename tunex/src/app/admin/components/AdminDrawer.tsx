"use client";

import { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  width?: string;
}

export function AdminDrawer({ open, onClose, title, description, children, className, width = "480px" }: AdminDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className={cn("fixed inset-y-0 right-0 z-50 flex flex-col border-l border-violet-500/25 bg-[#080b16]/95 backdrop-blur-2xl shadow-2xl", className)}
            style={{ width }}
          >
            <div className="flex items-center justify-between p-6 border-b border-violet-500/15 bg-[#111A32]/60">
              <div>
                <h2 className="text-lg font-bold font-display tracking-tight text-[#f8fafc]">{title}</h2>
                {description && <p className="text-xs text-[#8291aa] mt-1 font-sans">{description}</p>}
              </div>
              <button onClick={onClose} className="size-8 flex items-center justify-center rounded-xl hover:bg-violet-500/15 text-cyan-300 transition-colors" aria-label="Close drawer">
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
