"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getEventsForDate,
  getCompanyWorkStatus,
  getUpcomingEvents,
  getUpcomingHolidays,
  getMonthSummary,
  getYearlyStats,
  getTodayCompanyStatus,
  detectConflicts,
  searchEvents,
  getCalendarDays,
} from "@/lib/calendar-utils";
import type {
  CompanyCalendarEvent,
  CompanyCalendarSettings,
  CompanyWorkStatusResult,
  CalendarSearchParams,
  YearlyStats,
} from "@/types";
import { COMPANY_TIMEZONE } from "@/lib/calendar-utils";

export function useCompanyCalendar(options?: {
  startDate?: string;
  endDate?: string;
  refreshInterval?: number;
}) {
  const { startDate, endDate, refreshInterval = 60000 } = options ?? {};
  const [events, setEvents] = useState<CompanyCalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  const params = useMemo(() => {
    const search = new URLSearchParams();
    if (startDate) search.set("start_date", startDate);
    if (endDate) search.set("end_date", endDate);
    const qs = search.toString();
    return qs ? `?${qs}` : "";
  }, [startDate, endDate]);

  const fetchEvents = useCallback(async () => {
    try {
      setError(null);
      setIsValidating(true);
      const res = await fetch("/api/admin/calendar" + params, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        const result = await res.json().catch(() => ({}));
        setError(result.error || "Failed to load calendar events");
        return;
      }

      const result = await res.json();
      if (result.success) {
        setEvents(result.data || []);
      } else {
        setError(result.error || "Failed to load calendar events");
      }
    } catch (err) {
      setError("Failed to load calendar events");
      console.error("Failed to load calendar events:", err);
    } finally {
      setIsLoading(false);
      setIsValidating(false);
    }
  }, [params]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    if (refreshInterval <= 0) return;
    const interval = setInterval(fetchEvents, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchEvents, refreshInterval]);

  const getEventsForDay = useCallback(
    (date: Date) => getEventsForDate(date, events, COMPANY_TIMEZONE),
    [events]
  );

  const getWorkStatus = useCallback(
    (date: Date, settings?: CompanyCalendarSettings | null) =>
      getCompanyWorkStatus(date, events, settings, COMPANY_TIMEZONE),
    [events]
  );

  const todayStatus = useMemo(
    () => getTodayCompanyStatus(events),
    [events]
  );

  const upcomingEvents = useMemo(
    () => getUpcomingEvents(events, 5, COMPANY_TIMEZONE),
    [events]
  );

  const upcomingHolidays = useMemo(
    () => getUpcomingHolidays(events, 5, COMPANY_TIMEZONE),
    [events]
  );

  const conflicts = useMemo(
    () => detectConflicts(events),
    [events]
  );

  const search = useCallback(
    (params: CalendarSearchParams): CompanyCalendarEvent[] =>
      searchEvents(events, params, COMPANY_TIMEZONE),
    [events]
  );

  const getMonthSummaries = useCallback(
    (year: number, month: number) => getMonthSummary(year, month, events),
    [events]
  );

  const getYearlyStatsCallback = useCallback(
    (year: number) => getYearlyStats(year, events),
    [events]
  );

  const getCalendarDaysCallback = useCallback(
    (year: number, month: number) => getCalendarDays(year, month, COMPANY_TIMEZONE),
    []
  );

  return {
    events,
    isLoading,
    error,
    isValidating,
    refetch: fetchEvents,
    getEventsForDay,
    getWorkStatus,
    todayStatus,
    upcomingEvents,
    upcomingHolidays,
    conflicts,
    search,
    getMonthSummary: getMonthSummaries,
    getYearlyStats: getYearlyStatsCallback,
    getCalendarDays: getCalendarDaysCallback,
    totalEvents: events.length,
  };
}

export function useTodayCompanyStatus() {
  const { todayStatus, isLoading } = useCompanyCalendar();
  return { status: todayStatus, isLoading };
}

export function useCalendarSettings() {
  const [settings, setSettings] = useState<CompanyCalendarSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/admin/calendar/settings", {
          credentials: "include",
          cache: "no-store",
        });

        if (!res.ok) {
          setError("Failed to load settings");
          return;
        }

        const result = await res.json();
        if (result.success) {
          setSettings(result.data ?? null);
        }
      } catch (err) {
        setError("Failed to load settings");
        console.error("Failed to load calendar settings:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, []);

  return { settings, isLoading, error };
}

export type {
  CompanyCalendarEvent,
  CompanyCalendarSettings,
  CompanyWorkStatusResult,
  CalendarSearchParams,
  YearlyStats,
};
