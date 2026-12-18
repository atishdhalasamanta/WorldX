"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getZonedTime,
  isValidTimezone,
  normalizeTimezone,
  TIMEZONE_CHANGE_EVENT,
} from "@/lib/timezone";
import {
  getTimePeriodFromHour,
  getDailyActionForPeriod,
  getNextBoundaryMsForTimezone,
  type EnvironmentalAction,
  type TimePeriod,
} from "@/lib/time-based-environmental-action";

export interface UseTimeBasedEnvironmentalActionResult {
  action: EnvironmentalAction;
  period: TimePeriod;
  ready: boolean;
  zoned: ReturnType<typeof getZonedTime>;
}

export function useTimeBasedEnvironmentalAction(
  timezone: string | null | undefined
): UseTimeBasedEnvironmentalActionResult {
  const safeTimezone = useMemo(
    () => (isValidTimezone(timezone || "") ? normalizeTimezone(timezone as string) : "UTC"),
    [timezone]
  );

  // `tick` forces a re-derivation of zoned time / period / action.
  // Initialized to 0 (not hydrated yet) → first tick makes it 1 (hydrated).
  const [tick, setTick] = useState(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const zoned = useMemo(() => getZonedTime(new Date(), safeTimezone), [safeTimezone, tick]);
  const period = useMemo(() => getTimePeriodFromHour(zoned.hour), [zoned.hour]);
  const action = useMemo(() => getDailyActionForPeriod(period, zoned.date), [period, zoned.date]);

  const ready = tick > 0;

  useEffect(() => {
    // Hydrate after mount: schedule the first tick so the clock transitions
    // from SSR-safe placeholder to live time.
    const hydrateTimer = setTimeout(() => {
      setTick((t) => t + 1);
    }, 0);

    // 1. Regular interval to catch sub-minute changes (hour rollover etc.).
    const intervalId = setInterval(() => {
      setTick((t) => t + 1);
    }, 60000);

    // 2. One-shot timeout that fires precisely at the next day-period boundary,
    //    so the environmental action refreshes immediately at sunrise, noon,
    //    sunset, and midnight in the active timezone.
    let boundaryTimer: ReturnType<typeof setTimeout> | null = null;

    function scheduleBoundary() {
      const z = getZonedTime(new Date(), safeTimezone);
      const delay = getNextBoundaryMsForTimezone(z.hour, safeTimezone);
      if (boundaryTimer) clearTimeout(boundaryTimer);
      boundaryTimer = setTimeout(() => {
        setTick((t) => t + 1);
        scheduleBoundary(); // re-schedule for the next boundary
      }, delay);
    }

    scheduleBoundary();

    return () => {
      clearTimeout(hydrateTimer);
      clearInterval(intervalId);
      if (boundaryTimer) clearTimeout(boundaryTimer);
    };
  }, [safeTimezone]);

  // Listen for timezone changes dispatched from /settings
  useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<{ timezone: string }>;
      const next = customEvent.detail?.timezone;
      if (next && isValidTimezone(next)) {
        setTick((t) => t + 1);
      }
    };

    window.addEventListener(TIMEZONE_CHANGE_EVENT, handler);
    return () => window.removeEventListener(TIMEZONE_CHANGE_EVENT, handler);
  }, []);

  return { action, period, ready, zoned };
}
