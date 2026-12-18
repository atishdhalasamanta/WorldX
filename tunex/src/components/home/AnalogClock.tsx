"use client";

import { useZonedTime } from "@/hooks/useZonedTime";
import { cn } from "@/lib/utils";

interface AnalogClockProps {
  timezone: string | null | undefined;
  size?: number;
  className?: string;
}

/**
 * Futuristic analog clock. Driven by the SAME `useZonedTime` source as the
 * digital clock, greeting, and date — so the two clocks are always in sync.
 *
 * Pure SVG + CSS variables. No external image assets.
 */
export function AnalogClock({ timezone, size = 220, className }: AnalogClockProps) {
  const { zoned, ready, dayPeriod } = useZonedTime(timezone, { tickIntervalMs: 1000 });

  const hourDeg = (zoned.hour % 12) * 30 + zoned.minute * 0.5;
  const minuteDeg = zoned.minute * 6 + zoned.second * 0.1;
  const secondDeg = zoned.second * 6;

  const isNight = dayPeriod === "night";
  const isEvening = dayPeriod === "evening";
  const isMorning = dayPeriod === "morning";

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center select-none",
        className
      )}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Analog clock showing ${zoned.formatted12} ${zoned.timezone}`}
    >
      {/* Outer ambient glow */}
      <div
        className="pointer-events-none absolute inset-0 rounded-full blur-2xl opacity-60"
        style={{
          background: isNight
            ? "radial-gradient(circle, rgba(99,102,241,0.35), transparent 65%)"
            : isEvening
              ? "radial-gradient(circle, rgba(244,114,182,0.30), transparent 65%)"
              : isMorning
                ? "radial-gradient(circle, rgba(251,191,36,0.28), transparent 65%)"
                : "radial-gradient(circle, rgba(34,211,238,0.30), transparent 65%)",
        }}
        aria-hidden
      />

      {/* Glassmorphism dial */}
      <div
        className="absolute inset-0 rounded-full border border-primary/30 bg-gradient-to-br from-surface/80 via-background/60 to-surface/80 backdrop-blur-xl"
        style={{
          boxShadow:
            "inset 0 0 30px rgba(6,182,212,0.15), 0 0 0 1px rgba(6,182,212,0.10), 0 8px 32px rgba(0,0,0,0.45)",
        }}
      >
        {/* Tick marks (12 hour + 60 minute) */}
        <svg
          className="absolute inset-0"
          viewBox="0 0 100 100"
          aria-hidden
        >
          {Array.from({ length: 60 }, (_, i) => {
            const isHour = i % 5 === 0;
            const angle = (i * 6 - 90) * (Math.PI / 180);
            const r1 = 46;
            const r2 = isHour ? 40 : 43;
            const x1 = 50 + Math.cos(angle) * r1;
            const y1 = 50 + Math.sin(angle) * r1;
            const x2 = 50 + Math.cos(angle) * r2;
            const y2 = 50 + Math.sin(angle) * r2;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isHour ? "rgba(165,243,252,0.85)" : "rgba(148,163,184,0.45)"}
                strokeWidth={isHour ? 0.9 : 0.35}
                strokeLinecap="round"
              />
            );
          })}

          {/* Hour numerals */}
          {Array.from({ length: 12 }, (_, i) => {
            const n = i === 0 ? 12 : i;
            const angle = (i * 30 - 90) * (Math.PI / 180);
            const r = 34;
            const x = 50 + Math.cos(angle) * r;
            const y = 50 + Math.sin(angle) * r;
            return (
              <text
                key={n}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="6"
                fontWeight="600"
                fill="rgba(165,243,252,0.95)"
                style={{ fontFamily: "var(--font-sans)" }}
              >
                {n}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Hands */}
      <svg
        className="absolute inset-0"
        viewBox="0 0 100 100"
        aria-hidden
      >
        {/* Hour hand */}
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="26"
          stroke="rgba(165,243,252,0.95)"
          strokeWidth="2.2"
          strokeLinecap="round"
          style={{
            transform: `rotate(${hourDeg}deg)`,
            transformOrigin: "50% 50%",
            transition: ready ? "transform 200ms cubic-bezier(0.4, 0, 0.2, 1)" : "none",
            filter: "drop-shadow(0 0 4px rgba(34,211,238,0.5))",
          }}
        />
        {/* Minute hand */}
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="14"
          stroke="rgba(34,211,238,0.95)"
          strokeWidth="1.4"
          strokeLinecap="round"
          style={{
            transform: `rotate(${minuteDeg}deg)`,
            transformOrigin: "50% 50%",
            transition: ready ? "transform 200ms cubic-bezier(0.4, 0, 0.2, 1)" : "none",
            filter: "drop-shadow(0 0 4px rgba(34,211,238,0.6))",
          }}
        />
        {/* Second hand */}
        <line
          x1="50"
          y1="58"
          x2="50"
          y2="10"
          stroke="rgba(244,114,182,0.95)"
          strokeWidth="0.6"
          strokeLinecap="round"
          style={{
            transform: `rotate(${secondDeg}deg)`,
            transformOrigin: "50% 50%",
            transition: ready ? "transform 120ms cubic-bezier(0.4, 0, 0.2, 1)" : "none",
          }}
        />
        {/* Center pivot */}
        <circle cx="50" cy="50" r="2.2" fill="rgba(34,211,238,1)" />
        <circle cx="50" cy="50" r="1" fill="rgba(255,255,255,0.9)" />
      </svg>

      {/* Subtle live pulse ring */}
      {ready && (
        <span
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            boxShadow: "inset 0 0 0 1px rgba(34,211,238,0.35)",
            animation: "tunex-pulse 2.4s ease-in-out infinite",
          }}
          aria-hidden
        />
      )}
    </div>
  );
}
