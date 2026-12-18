"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Compass,
  Flame,
  Heart,
  Moon,
  Zap,
  Film,
  Music,
  Radio,
  Sparkles,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

interface MoodCategory {
  id: string;
  name: string;
  description: string;
  href: string;
  icon: LucideIcon;
  gradient: string;
  border: string;
  iconColor: string;
}

const DISCOVERY_CATEGORIES: MoodCategory[] = [
  {
    id: "romantic",
    name: "Romantic",
    description: "Intimate melodies & heartstrings",
    href: "/discover?mood=Romantic",
    icon: Heart,
    gradient: "from-rose-500/20 via-pink-600/15 to-purple-900/10",
    border: "border-rose-500/25 group-hover:border-rose-400/50",
    iconColor: "text-rose-300",
  },
  {
    id: "chill",
    name: "Chill & Relax",
    description: "Ambient rhythms for peace of mind",
    href: "/discover?mood=Chill",
    icon: Moon,
    gradient: "from-cyan-500/20 via-blue-600/15 to-indigo-900/10",
    border: "border-cyan-500/25 group-hover:border-cyan-400/50",
    iconColor: "text-cyan-300",
  },
  {
    id: "energetic",
    name: "High Voltage",
    description: "Peak energy beats & driving tempo",
    href: "/discover?mood=Energetic",
    icon: Zap,
    gradient: "from-amber-500/20 via-orange-600/15 to-violet-900/10",
    border: "border-amber-500/25 group-hover:border-amber-400/50",
    iconColor: "text-amber-300",
  },
  {
    id: "cinematic",
    name: "Cinematic",
    description: "Epic soundtracks & spatial depth",
    href: "/discover?mood=Calm",
    icon: Film,
    gradient: "from-indigo-600/20 via-violet-700/15 to-blue-950/10",
    border: "border-indigo-500/25 group-hover:border-indigo-400/50",
    iconColor: "text-indigo-300",
  },
  {
    id: "trending",
    name: "Trending Now",
    description: "The viral frequencies of this week",
    href: "/discover?sort=plays",
    icon: Flame,
    gradient: "from-violet-600/20 via-fuchsia-600/15 to-cyan-500/10",
    border: "border-violet-500/25 group-hover:border-violet-400/50",
    iconColor: "text-fuchsia-300",
  },
  {
    id: "focus",
    name: "Deep Focus",
    description: "Flow state harmonies & pure clarity",
    href: "/discover?mood=Focus",
    icon: Music,
    gradient: "from-teal-500/20 via-emerald-600/15 to-cyan-950/10",
    border: "border-teal-500/25 group-hover:border-teal-400/50",
    iconColor: "text-teal-300",
  },
  {
    id: "synth",
    name: "Cyber & Synth",
    description: "Futuristic retrowave & electro pulse",
    href: "/discover?genre=Electronic",
    icon: Radio,
    gradient: "from-cyan-600/20 via-violet-600/15 to-purple-900/10",
    border: "border-cyan-500/25 group-hover:border-cyan-400/50",
    iconColor: "text-cyan-300",
  },
  {
    id: "night",
    name: "Late Night",
    description: "Velvet vocals & midnight vibrations",
    href: "/discover?mood=Chill",
    icon: Sparkles,
    gradient: "from-purple-600/20 via-indigo-700/15 to-blue-950/10",
    border: "border-purple-500/25 group-hover:border-purple-400/50",
    iconColor: "text-purple-300",
  },
];

export function GenreMoodSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="w-full">
      {/* Header */}
      <div className="flex items-end justify-between mb-4 sm:mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Compass className="size-4 text-[#06B6D4]" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]">
              Explore by Mood & Vibe
            </h2>
          </div>
          <p className="font-sans text-xs sm:text-sm text-[#8291AA] font-normal">
            Immerse yourself into curated states of sound and feeling
          </p>
        </div>

        <Link
          href="/discover"
          className="font-display text-xs font-semibold uppercase tracking-wider text-[#06B6D4] hover:text-cyan-200 transition-colors"
        >
          All Genres & Moods
        </Link>
      </div>

      {/* Grid of Gradient Tiles (8 items: 2 cols on mobile, 4 on tablet/desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {DISCOVERY_CATEGORIES.map((cat, index) => {
          const Icon = cat.icon;
          return (
            <Link key={cat.id} href={cat.href} className="group block select-none">
              <motion.div
                initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
                whileInView={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: index * 0.03 }}
                className={`relative flex flex-col justify-between h-34 sm:h-36 rounded-[22px] border ${cat.border} bg-gradient-to-br ${cat.gradient} p-4 backdrop-blur-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_12px_35px_rgba(139,92,246,0.18)] overflow-hidden`}
              >
                {/* Background ambient icon watermark */}
                <div className="pointer-events-none absolute -bottom-6 -right-6 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Icon className="size-24 text-white" strokeWidth={1} />
                </div>

                {/* Icon badge */}
                <div className="size-9 rounded-xl bg-white/[0.08] backdrop-blur-md flex items-center justify-center border border-white/10 group-hover:bg-white/[0.14] transition-colors">
                  <Icon className={`size-4.5 ${cat.iconColor}`} />
                </div>

                {/* Label & Description */}
                <div>
                  <h3 className="font-display text-sm font-bold tracking-tight text-tx-heading group-hover:text-cyan-200 transition-colors">
                    {cat.name}
                  </h3>
                  <p className="font-sans text-[11px] text-tx-muted/80 line-clamp-1 mt-0.5 font-normal">
                    {cat.description}
                  </p>
                </div>
              </motion.div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
