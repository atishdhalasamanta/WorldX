"use client";

import { motion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AdminErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export function AdminErrorState({
  title = "Telemetry connection interrupted",
  description = "Unable to fetch records from the platform database. Please check connection and retry.",
  onRetry,
  className,
}: AdminErrorStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex flex-col items-center justify-center py-16 px-4 text-center rounded-2xl border border-rose-500/20 bg-rose-950/[0.1] backdrop-blur-xl",
        className
      )}
    >
      <div className="mb-4 grid size-16 place-items-center rounded-2xl bg-[#111A32] border border-rose-500/30 text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.2)] p-2">
        <Logo variant="icon" size={40} glow alt="TuneX Logo" />
      </div>
      <h3 className="text-base font-bold text-slate-100 font-display mb-1.5">{title}</h3>
      {description && <p className="text-xs sm:text-sm text-slate-400 max-w-md mb-5 leading-relaxed">{description}</p>}
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="gap-2 rounded-xl border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs"
        >
          <RefreshCw className="size-3.5" />
          <span>Retry Operation</span>
        </Button>
      )}
    </motion.div>
  );
}

export default AdminErrorState;
