"use client";

import { useZonedTime } from "@/hooks/useZonedTime";
import { cn } from "@/lib/utils";

interface DigitalClockProps {
  timezone: string | null | undefined;
  showSeconds?: boolean;
  showAmPm?: boolean;
  className?: string;
}

const DAY_PERIOD_GLOW: Record<string, string> = {
  morning: "shadow-[0_0_28px_-8px_rgba(251,191,36,0.45)]",
  afternoon: "shadow-[0_0_28px_-8px_rgba(34,211,238,0.5)]",
  evening: "shadow-[0_0_28px_-8px_rgba(244,114,182,0.45)]",
  night: "shadow-[0_0_28px_-8px_rgba(99,102,241,0.55)]",
};

export function DigitalClock({
  timezone,
  showSeconds = false,
  showAmPm = true,
  className,
}: DigitalClockProps) {
  const { zoned, ready, dayPeriod } = useZonedTime(timezone, { tickIntervalMs: 1000 });
  const glowClass = DAY_PERIOD_GLOW[dayPeriod] || DAY_PERIOD_GLOW.afternoon;

  return (
    <div className={cn("flex items-baseline gap-1.5 md:gap-2", className)}>
      <time
        dateTime={zoned.iso}
        suppressHydrationWarning
        className={cn(
          "font-mono font-bold tracking-tight tabular-nums",
          "text-4xl sm:text-5xl md:text-6xl lg:text-7xl",
          "bg-gradient-to-r from-primary-text via-accent to-highlight bg-clip-text text-transparent",
          "drop-shadow-[0_0_18px_rgba(34,211,238,0.25)]",
          "rounded-md px-1",
          glowClass
        )}
        aria-label={`Current time ${zoned.formatted12} ${zoned.timezone}`}
      >
        {ready ? zoned.formatted12 : "--:--"}
        {showSeconds && ready && (
          <span className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl opacity-70">
            :{String(zoned.second).padStart(2, "0")}
          </span>
        )}
        {showAmPm && ready && (
          <span className="ml-1.5 md:ml-2 text-base sm:text-lg md:text-xl lg:text-2xl text-muted-text font-medium">
            {zoned.hour >= 12 ? "PM" : "AM"}
          </span>
        )}
      </time>
    </div>
  );
}
