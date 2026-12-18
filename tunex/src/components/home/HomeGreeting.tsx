"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sun, Sunset, Moon, Sparkles } from "lucide-react";

interface HomeGreetingProps {
  greeting?: string;
  userName?: string;
  subtitle?: string;
}

const DEFAULT_SUBTITLES: Record<string, string> = {
  "Good Morning": "Start your day with high-fidelity sound.",
  "Good Afternoon": "Keep your sonic flow going strong.",
  "Good Evening": "Relax and immerse in your audio universe.",
  "Good Night": "Wind down with ambient nighttime frequencies.",
  "Welcome back": "Your personalized sound universe awaits.",
  "Welcome to TuneX": "Discover original artists, lossless sound, and infinite music.",
};

export function HomeGreeting({ greeting: customGreeting, userName, subtitle }: HomeGreetingProps) {
  const shouldReduceMotion = useReducedMotion();

  const { greeting, icon: TimeIcon } = useMemo(() => {
    if (customGreeting && customGreeting !== "Welcome back" && customGreeting !== "Welcome to TuneX") {
      return { greeting: customGreeting, icon: Sparkles };
    }
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return { greeting: "Good Morning", icon: Sun };
    } else if (hour >= 12 && hour < 17) {
      return { greeting: "Good Afternoon", icon: Sun };
    } else if (hour >= 17 && hour < 22) {
      return { greeting: "Good Evening", icon: Sunset };
    } else {
      return { greeting: "Good Night", icon: Moon };
    }
  }, [customGreeting]);

  const displaySubtitle =
    subtitle || DEFAULT_SUBTITLES[greeting] || "Immerse yourself into the music.";

  return (
    <motion.div
      initial={shouldReduceMotion ? {} : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="space-y-1.5 select-none"
    >
      <div className="flex items-center gap-2.5">
        <div className="size-8 rounded-xl bg-[#111A32] border border-[#263451] flex items-center justify-center text-[#06B6D4] shadow-[0_0_12px_rgba(6,182,212,0.25)]">
          <TimeIcon className="size-4" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-slate-100 via-white to-[#06B6D4] bg-clip-text text-transparent">
          {greeting}
          {userName ? `, ${userName}` : ""}
        </h1>
      </div>
      {displaySubtitle && (
        <p className="text-xs sm:text-sm text-[#8291AA] font-sans tracking-normal leading-relaxed pl-10.5">
          {displaySubtitle}
        </p>
      )}
    </motion.div>
  );
}

