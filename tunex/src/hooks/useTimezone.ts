"use client";

import { useMemo, useState, useEffect } from "react";
import {
  getZonedTime,
  getLocationForTimezone,
  normalizeTimezone,
  isValidTimezone,
  getDetectedTimezone,
  TIMEZONE_CHANGE_EVENT,
  type ZonedTime,
  type TimezoneLocation,
  type Greeting,
  type DayPeriod,
} from "@/lib/timezone";

interface ServerTimezoneData {
  timezone: string;
  source: "profile" | "browser" | "fallback";
  persisted: boolean;
  userId: string | null;
  userName: string | null;
}

export interface UseTimezoneResult {
  timezone: string;
  zoned: ZonedTime;
  location: TimezoneLocation;
  greeting: string;
  greetingLabel: Greeting;
  dayPeriod: DayPeriod;
  userName: string | null;
  userId: string | null;
  source: "profile" | "browser" | "fallback";
  persisted: boolean;
  ready: boolean;
}

function getServerTimezoneData(): ServerTimezoneData | null {
  if (typeof window === "undefined") return null;
  const script = document.getElementById("tunex-timezone-data");
  if (!script) return null;
  try {
    return JSON.parse(script.textContent || "") as ServerTimezoneData;
  } catch {
    return null;
  }
}

/**
 * Reads server-injected timezone data (from the TimezoneProvider script tag)
 * and provides a live, ticking zoned time in that timezone.
 *
 * SSR-safe: returns ready=false on first render so components can show stable
 * placeholders and avoid hydration mismatches. After mount, the timezone is
 * hydrated from the server data (or browser detection as fallback), and the
 * clock ticks every second.
 *
 * Listens to TIMEZONE_CHANGE_EVENT so when the user updates their timezone
 * in /settings, all consumers instantly reflect the change.
 */
export function useTimezone(): UseTimezoneResult {
  const [serverData, setServerData] = useState<ServerTimezoneData | null>(() => {
    const data = getServerTimezoneData();
    if (data && isValidTimezone(data.timezone)) {
      if (data.source === "fallback" && data.timezone === "UTC") {
        const browserTz = getDetectedTimezone();
        if (browserTz !== "UTC") {
          return {
            ...data,
            timezone: browserTz,
            source: "browser",
          };
        }
      }
      return data;
    }
    return {
      timezone: getDetectedTimezone(),
      source: "browser",
      persisted: false,
      userId: null,
      userName: null,
    };
  });
  const [tick, setTick] = useState(0);

  // Listen for timezone changes dispatched from /settings
  useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<{ timezone: string }>;
      const next = customEvent.detail?.timezone;
      if (next && isValidTimezone(next)) {
        const tz = normalizeTimezone(next);
        setServerData((prev) =>
          prev
            ? { ...prev, timezone: tz, persisted: true, source: "profile" }
            : {
                timezone: tz,
                source: "profile",
                persisted: true,
                userId: null,
                userName: null,
              }
        );
        setTick((t) => t + 1);
      }
    };

    window.addEventListener(TIMEZONE_CHANGE_EVENT, handler);
    return () => window.removeEventListener(TIMEZONE_CHANGE_EVENT, handler);
  }, []);

  // Tick every second for live time updates
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const timezone = serverData?.timezone || "UTC";
  const safeTimezone = isValidTimezone(timezone) ? normalizeTimezone(timezone) : "UTC";

  // Force recompute on tick
  const zoned = useMemo(() => {
    void tick;
    return getZonedTime(new Date(), safeTimezone);
  }, [safeTimezone, tick]);

  const location = useMemo(
    () => getLocationForTimezone(safeTimezone),
    [safeTimezone]
  );

  return {
    timezone: safeTimezone,
    zoned,
    location,
    greeting: zoned.greeting,
    greetingLabel: zoned.greeting,
    dayPeriod: zoned.dayPeriod,
    userName: serverData?.userName ?? null,
    userId: serverData?.userId ?? null,
    source: serverData?.source ?? "fallback",
    persisted: serverData?.persisted ?? false,
    ready: serverData !== null,
  };
}
