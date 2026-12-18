"use client";

import { useEffect, useRef, useState } from "react";
import {
  getZonedTime,
  normalizeTimezone,
  isValidTimezone,
  getLocationForTimezone,
  TIMEZONE_CHANGE_EVENT,
  type ZonedTime,
  type TimezoneLocation,
  type Greeting,
  type DayPeriod,
} from "@/lib/timezone";

export interface UseZonedTimeOptions {
  /** Whether the clock should tick. Defaults to true. */
  enabled?: boolean;
  /** Update interval in ms. Defaults to 1000 (1s). */
  tickIntervalMs?: number;
}

export interface UseZonedTimeResult {
  zoned: ZonedTime;
  location: TimezoneLocation;
  greeting: Greeting;
  dayPeriod: DayPeriod;
  timezone: string;
  ready: boolean;
}

function safeTimezone(tz: string | null | undefined): string {
  if (tz && isValidTimezone(tz)) return normalizeTimezone(tz);
  return "UTC";
}

/**
 * Single-source-of-truth hook: live local time in the user's selected timezone.
 *
 * - One interval per consumer (one per component instance).
 * - Listens to TIMEZONE_CHANGE_EVENT so the clock instantly updates when the
 *   user picks a new timezone in /settings.
 * - Safe for SSR: returns ready=false on the first render so the consuming
 *   component can render a stable placeholder and avoid hydration mismatches.
 */
export function useZonedTime(
  timezone: string | null | undefined,
  options: UseZonedTimeOptions = {}
): UseZonedTimeResult {
  const { enabled = true, tickIntervalMs = 1000 } = options;

  // `now` is null on the first render (server + first client render) so SSR
  // markup matches. The interval below hydrates it on the next tick.
  const [now, setNow] = useState<Date | null>(null);

  // The active timezone is owned by this hook once mounted; `timezone` prop
  // changes flow through this state via the derived snapshot in render.
  const [eventTimezone, setEventTimezone] = useState<string | null>(null);
  const activeTimezone = eventTimezone ?? safeTimezone(timezone);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Tick — start a single interval. The first tick hydrates `now`, which
  // transitions `ready` to true.
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      setNow(new Date());
    }, tickIntervalMs);
    intervalRef.current = id;
    return () => {
      clearInterval(id);
      if (intervalRef.current === id) intervalRef.current = null;
    };
  }, [enabled, tickIntervalMs]);

  // Listen for cross-app timezone changes (e.g. user updates /settings).
  useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<{ timezone: string }>;
      const next = customEvent.detail?.timezone;
      if (next && isValidTimezone(next)) {
        setEventTimezone(normalizeTimezone(next));
        setNow(new Date());
      }
    };
    window.addEventListener(TIMEZONE_CHANGE_EVENT, handler);
    return () => window.removeEventListener(TIMEZONE_CHANGE_EVENT, handler);
  }, []);

  const fallbackZoned: ZonedTime = getZonedTime(new Date(0), activeTimezone);
  const zoned = now ? getZonedTime(now, activeTimezone) : fallbackZoned;
  const location = getLocationForTimezone(activeTimezone);

  return {
    zoned,
    location,
    greeting: zoned.greeting,
    dayPeriod: zoned.dayPeriod,
    timezone: activeTimezone,
    ready: now !== null,
  };
}
