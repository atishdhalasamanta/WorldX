"use client";

import { motion } from "framer-motion";
import { Cloud, CloudMoon, MapPin, Sunrise, Sunset } from "lucide-react";
import { useZonedTime } from "@/hooks/useZonedTime";
import { DigitalClock } from "./DigitalClock";
import { AnalogClock } from "./AnalogClock";
import { WeatherPanel } from "./WeatherPanel";
import { cn } from "@/lib/utils";

interface TimeWeatherDashboardProps {
  timezone: string | null | undefined;
  lat?: number | null;
  lon?: number | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  userName?: string;
  className?: string;
}

const DAY_PERIOD_BG: Record<
  string,
  { gradient: string; borderTint: string; label: string; iconBg: string; iconColor: string }
> = {
  morning: {
    gradient:
      "from-amber-500/15 via-orange-500/5 to-cyan-500/10",
    borderTint: "border-amber-400/25",
    label: "text-amber-200",
    iconBg: "bg-amber-400/15",
    iconColor: "text-amber-300",
  },
  afternoon: {
    gradient: "from-cyan-500/15 via-blue-500/5 to-violet-500/10",
    borderTint: "border-cyan-400/25",
    label: "text-cyan-200",
    iconBg: "bg-cyan-400/15",
    iconColor: "text-cyan-300",
  },
  evening: {
    gradient: "from-pink-500/15 via-violet-500/10 to-indigo-500/10",
    borderTint: "border-pink-400/25",
    label: "text-pink-200",
    iconBg: "bg-pink-400/15",
    iconColor: "text-pink-300",
  },
  night: {
    gradient: "from-indigo-500/20 via-blue-500/10 to-violet-500/10",
    borderTint: "border-indigo-400/30",
    label: "text-indigo-200",
    iconBg: "bg-indigo-400/15",
    iconColor: "text-indigo-200",
  },
};

export function TimeWeatherDashboard({
  timezone,
  lat,
  lon,
  city,
  state: stateOverride,
  country: countryOverride,
  userName,
  className,
}: TimeWeatherDashboardProps) {
  const { greeting, dayPeriod, zoned, location, ready } = useZonedTime(timezone, { tickIntervalMs: 1000 });
  const palette = DAY_PERIOD_BG[dayPeriod] || DAY_PERIOD_BG.afternoon;
  const GreetingIcon =
    dayPeriod === "morning"
      ? Sunrise
      : dayPeriod === "evening"
        ? Sunset
        : dayPeriod === "night"
          ? CloudMoon
          : Cloud;

  const displayCity = city ?? location.city;
  const displayState = stateOverride ?? null;
  const displayCountry = countryOverride ?? location.country;
  const locationLabel = displayState && displayCountry
    ? `${displayCity}, ${displayState}, ${displayCountry}`
    : displayCity && displayCountry
      ? `${displayCity}, ${displayCountry}`
      : displayCity || `${location.city}, ${location.country}`;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={cn(
        "relative overflow-hidden rounded-2xl md:rounded-3xl",
        "border bg-gradient-to-br backdrop-blur-xl",
        "p-4 sm:p-5 md:p-6 lg:p-7",
        "tunex-dashboard",
        palette.gradient,
        palette.borderTint,
        className
      )}
      aria-label="Time and weather dashboard"
    >
      {/* Decorative ambient glow */}
      <div
        className="pointer-events-none absolute -top-20 -left-20 size-64 rounded-full blur-3xl opacity-50"
        style={{
          background: `radial-gradient(circle, ${
            dayPeriod === "night"
              ? "rgba(99,102,241,0.35)"
              : dayPeriod === "evening"
                ? "rgba(244,114,182,0.30)"
                : dayPeriod === "morning"
                  ? "rgba(251,191,36,0.30)"
                  : "rgba(34,211,238,0.30)"
          }, transparent 70%)`,
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-20 -right-20 size-64 rounded-full blur-3xl opacity-40"
        style={{
          background:
            "radial-gradient(circle, rgba(59,130,246,0.30), transparent 70%)",
        }}
        aria-hidden
      />

      {/* Header row: Greeting + Location */}
      <header className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={cn(
              "flex items-center justify-center size-10 md:size-11 rounded-xl shrink-0",
              palette.iconBg,
              "border border-white/5"
            )}
            aria-hidden
          >
            <GreetingIcon className={cn("size-5 md:size-6", palette.iconColor)} strokeWidth={1.6} />
          </div>
          <div className="min-w-0">
            <h1
              className="text-2xl sm:text-3xl md:text-4xl font-bold gradient-text leading-tight"
              suppressHydrationWarning
            >
              {ready ? greeting : "\u00A0"}
              {userName ? <span className="text-primary-text">, {userName}</span> : null}
            </h1>
            <p
              className={cn(
                "text-xs md:text-sm font-medium uppercase tracking-wider",
                palette.label
              )}
              suppressHydrationWarning
            >
              {ready ? dayPeriod : "\u00A0"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-right min-w-0">
          <MapPin className="size-4 md:size-5 text-accent shrink-0" aria-hidden />
          <div className="min-w-0">
            <p
              className="text-sm md:text-base font-semibold text-primary-text truncate"
              suppressHydrationWarning
            >
              {ready ? locationLabel : "\u00A0"}
            </p>
            <p
              className="text-[10px] md:text-xs text-muted-text font-mono truncate"
              suppressHydrationWarning
            >
              {ready ? `${zoned.timezone} · ${zoned.utcOffset}` : "\u00A0"}
            </p>
          </div>
        </div>
      </header>

      {/* Main content grid */}
      <div className="relative mt-5 md:mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5">
        {/* Digital clock + date column */}
        <div className="lg:col-span-1 flex flex-col justify-center gap-2 min-w-0">
          <DigitalClock
            timezone={timezone}
            showSeconds
            showAmPm
          />
          <p
            className="text-sm md:text-base lg:text-lg text-secondary-text font-medium"
            suppressHydrationWarning
          >
            {ready ? zoned.dateLong : "\u00A0"}
          </p>
          <p
            className="text-xs md:text-sm text-muted-text font-mono"
            suppressHydrationWarning
          >
            {ready ? `${zoned.timezone} · ${zoned.utcOffset}` : "\u00A0"}
          </p>
        </div>

        {/* Analog clock column */}
        <div className="lg:col-span-1 flex items-center justify-center min-w-0">
          <div className="tunex-analog-wrap">
            <AnalogClock
              timezone={timezone}
              size={typeof window !== "undefined" && window.innerWidth < 640 ? 180 : 220}
              className="mx-auto"
            />
          </div>
        </div>

        {/* Weather column */}
        <div className="lg:col-span-1 min-w-0">
          <WeatherPanel timezone={timezone} lat={lat} lon={lon} />
        </div>
      </div>
    </motion.section>
  );
}
