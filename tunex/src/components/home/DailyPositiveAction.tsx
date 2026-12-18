"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  TreePine,
  Trees,
  Sprout,
  Flower,
  Apple,
  Sun,
  Droplets,
  Waves,
  Fish,
  PawPrint,
  Globe,
  Leaf,
  Recycle,
  Cloud,
  CloudFog,
  Wind,
  Building,
  CloudRain,
  Moon,
  Battery,
  Shield,
  Bird,
  BugPlay,
  Lightbulb,
} from "lucide-react";
import { useTimeBasedEnvironmentalAction } from "@/hooks/useTimeBasedEnvironmentalAction";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<string, React.ElementType> = {
  TreePine,
  Trees,
  Sprout,
  Flower,
  Apple,
  Sun,
  Droplets,
  Waves,
  Fish,
  PawPrint,
  Globe,
  Leaf,
  Recycle,
  Cloud,
  CloudFog,
  Wind,
  Building,
  CloudRain,
  Moon,
  Battery,
  Shield,
  Bird,
  BugPlay,
  Lightbulb,
};

const ACCENT_MAP = {
  green: {
    bg: "bg-emerald-600/[0.08]",
    border: "border-emerald-500/25",
    glow: "shadow-[0_0_50px_rgba(16,185,129,0.12)]",
    iconGlow: "shadow-[0_0_35px_rgba(16,185,129,0.35)]",
    radial: "radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.08),transparent_50%)",
    iconColor: "text-emerald-300",
    iconBg: "bg-emerald-400/15",
    label: "text-emerald-200",
  },
  blue: {
    bg: "bg-cyan-600/[0.08]",
    border: "border-cyan-500/25",
    glow: "shadow-[0_0_50px_rgba(6,182,212,0.12)]",
    iconGlow: "shadow-[0_0_35px_rgba(6,182,212,0.35)]",
    radial: "radial-gradient(ellipse_at_top_right,rgba(6,182,212,0.08),transparent_50%)",
    iconColor: "text-cyan-300",
    iconBg: "bg-cyan-400/15",
    label: "text-cyan-200",
  },
  amber: {
    bg: "bg-amber-600/[0.08]",
    border: "border-amber-500/25",
    glow: "shadow-[0_0_50px_rgba(217,119,6,0.12)]",
    iconGlow: "shadow-[0_0_35px_rgba(217,119,6,0.35)]",
    radial: "radial-gradient(ellipse_at_top_right,rgba(217,119,6,0.08),transparent_50%)",
    iconColor: "text-amber-300",
    iconBg: "bg-amber-400/15",
    label: "text-amber-200",
  },
  cyan: {
    bg: "bg-sky-600/[0.08]",
    border: "border-sky-500/25",
    glow: "shadow-[0_0_50px_rgba(14,165,233,0.12)]",
    iconGlow: "shadow-[0_0_35px_rgba(14,165,233,0.35)]",
    radial: "radial-gradient(ellipse_at_top_right,rgba(14,165,233,0.08),transparent_50%)",
    iconColor: "text-sky-300",
    iconBg: "bg-sky-400/15",
    label: "text-sky-200",
  },
  teal: {
    bg: "bg-teal-600/[0.08]",
    border: "border-teal-500/25",
    glow: "shadow-[0_0_50px_rgba(20,184,166,0.12)]",
    iconGlow: "shadow-[0_0_35px_rgba(20,184,166,0.35)]",
    radial: "radial-gradient(ellipse_at_top_right,rgba(20,184,166,0.08),transparent_50%)",
    iconColor: "text-teal-300",
    iconBg: "bg-teal-400/15",
    label: "text-teal-200",
  },
  indigo: {
    bg: "bg-indigo-600/[0.08]",
    border: "border-indigo-500/25",
    glow: "shadow-[0_0_50px_rgba(99,102,241,0.12)]",
    iconGlow: "shadow-[0_0_35px_rgba(99,102,241,0.35)]",
    radial: "radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.08),transparent_50%)",
    iconColor: "text-indigo-300",
    iconBg: "bg-indigo-400/15",
    label: "text-indigo-200",
  },
  rose: {
    bg: "bg-rose-600/[0.08]",
    border: "border-rose-500/25",
    glow: "shadow-[0_0_50px_rgba(244,63,94,0.12)]",
    iconGlow: "shadow-[0_0_35px_rgba(244,63,94,0.35)]",
    radial: "radial-gradient(ellipse_at_top_right,rgba(244,63,94,0.08),transparent_50%)",
    iconColor: "text-rose-300",
    iconBg: "bg-rose-400/15",
    label: "text-rose-200",
  },
} as const;

interface DailyPositiveActionProps {
  timezone?: string | null | undefined;
  showFact?: boolean;
}

export function DailyPositiveAction({ timezone, showFact = false }: DailyPositiveActionProps) {
  const shouldReduceMotion = useReducedMotion();
  const { action, ready } = useTimeBasedEnvironmentalAction(timezone);
  const accent = ACCENT_MAP[action.accent] || ACCENT_MAP.green;
  const Icon = ICON_MAP[action.icon] || TreePine;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      whileHover={shouldReduceMotion ? {} : { y: -2 }}
      className={cn(
        "group relative w-full rounded-[20px] md:rounded-[24px] border bg-surface/80 backdrop-blur-xl overflow-hidden transition-all duration-300",
        accent.border,
        accent.glow
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 pointer-events-none" />
      <div
        className="absolute inset-0 pointer-events-none opacity-60 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: accent.radial }}
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-primary/10 to-secondary/10 opacity-0 pointer-events-none transition-opacity duration-300 group-hover:opacity-100"
      />
      <div
        className="absolute -top-24 -right-24 w-64 h-64 rounded-full blur-[80px] pointer-events-none opacity-40 transition-opacity duration-500 group-hover:opacity-60"
        style={{ background: "rgba(6,182,212,0.06)" }}
      />
      <div
        className="absolute -bottom-24 -left-24 w-48 h-48 rounded-full blur-[60px] pointer-events-none opacity-40 transition-opacity duration-500 group-hover:opacity-60"
        style={{ background: "rgba(59,130,246,0.04)" }}
      />

      <div className="relative flex items-center justify-between px-5 py-5 md:px-8 md:py-6">
        <div className="flex-1 min-w-0 pr-4">
          <p className="text-[10px] md:text-[11px] font-semibold uppercase tracking-wider mb-1.5 md:mb-2 text-accent">
            Daily Positive Action
          </p>
          <h3
            className="text-[17px] md:text-[20px] font-bold text-primary-text leading-tight mb-1 md:mb-1.5 line-clamp-2"
            suppressHydrationWarning
          >
            {ready ? action.title : "\u00A0"}
          </h3>
          <p
            className="text-xs md:text-[13px] text-muted-text leading-relaxed line-clamp-2"
            suppressHydrationWarning
          >
            {ready ? action.description : "\u00A0"}
          </p>
          {showFact && ready && action.fact ? (
            <p
              className="mt-1.5 md:mt-2 text-[10px] md:text-[11px] italic text-muted-text/60 leading-relaxed line-clamp-2"
              suppressHydrationWarning
            >
              {action.fact}
            </p>
          ) : null}
        </div>

        <motion.div
          animate={
            shouldReduceMotion
              ? {}
              : {
                  rotate: [0, 2, -2, 0],
                }
          }
          transition={
            shouldReduceMotion
              ? {}
              : {
                  duration: 5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }
          }
          whileHover={shouldReduceMotion ? {} : { scale: 1.05 }}
          className={cn(
            "shrink-0 w-[52px] h-[52px] md:w-[64px] md:h-[64px] rounded-2xl md:rounded-[20px] flex items-center justify-center transition-all duration-300",
            accent.iconBg,
            accent.border,
            accent.iconGlow
          )}
          aria-hidden="true"
        >
          <Icon
            className={cn("w-[22px] h-[22px] md:w-[30px] md:h-[30px]", accent.iconColor)}
            strokeWidth={1.5}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}
