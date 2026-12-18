"use client";

import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, isSameMonth, isSameDay } from "date-fns";
import { cn } from "@/lib/utils";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";
import { EVENT_TYPE_COLORS, getEventForDate, COMPANY_TIMEZONE } from "@/lib/calendar-utils";

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CalendarPreview() {
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));
  const [events, setEvents] = useState<CompanyCalendarEvent[]>([]);
  const [settings, setSettings] = useState<CompanyCalendarSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const fetchWithRetry = async (url: string, retries = 1): Promise<Response | null> => {
      for (let attempt = 0; attempt <= retries; attempt++) {
        if (controller.signal.aborted || !active) return null;
        try {
          return await fetch(url, {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          });
        } catch (err) {
          if (controller.signal.aborted || !active) return null;
          if (err instanceof DOMException && err.name === "AbortError") return null;
          if (attempt < retries) {
            await new Promise((resolve) => setTimeout(resolve, 350));
            continue;
          }
          return null;
        }
      }
      return null;
    };

    const loadEvents = async () => {
      try {
        setLoading(true);
        const monthStart = format(startOfMonth(currentMonth), "yyyy-MM-dd");
        const monthEnd = format(endOfMonth(currentMonth), "yyyy-MM-dd");

        const [eventsRes, settingsRes] = await Promise.all([
          fetchWithRetry(`/api/admin/calendar?start_date=${monthStart}&end_date=${monthEnd}`),
          fetchWithRetry(`/api/admin/calendar?settings=true`),
        ]);

        if (!active || controller.signal.aborted) return;

        if (eventsRes?.ok) {
          const result = await eventsRes.json().catch(() => null);
          if (active && result?.success) {
            setEvents(result.data || []);
          }
        }

        if (settingsRes?.ok) {
          const result = await settingsRes.json().catch(() => null);
          if (active && result?.success) {
            setSettings(result.data ?? null);
          }
        }
      } finally {
        if (active && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadEvents();

    return () => {
      active = false;
      controller.abort();
    };
  }, [currentMonth]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const today = new Date();

  const workingDaysSet = useMemo(
    () => new Set(settings?.working_days ?? [1, 2, 3, 4, 5]),
    [settings?.working_days]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
    >
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-tx-heading flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-cyan-400" />
                Company Calendar
              </CardTitle>
              <CardDescription className="text-violet-300/70">
                {format(currentMonth, "MMMM yyyy")}
              </CardDescription>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="w-7 h-7 p-0 text-violet-300/70 hover:text-tx-hover"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="w-7 h-7 p-0 text-violet-300/70 hover:text-tx-hover"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentMonth(startOfMonth(new Date()))}
                className="text-violet-300/70 hover:text-tx-hover"
              >
                Today
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-px bg-violet-500/10 rounded-lg overflow-hidden border border-violet-500/20">
            {WEEK_DAYS.map((day) => (
              <div
                key={day}
                className="bg-violet-950/60 p-1.5 text-center text-[10px] font-medium text-violet-300/70"
              >
                {day}
              </div>
            ))}
            {days.map((day) => {
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isToday = isSameDay(day, today);
              const dateKey = format(day, "yyyy-MM-dd");
              const event = getEventForDate(day, events, COMPANY_TIMEZONE);
              const isWeekendDay = !workingDaysSet.has(day.getDay());

              const eventColor = event ? EVENT_TYPE_COLORS[event.event_type] || "" : "";

              return (
                <div
                  key={dateKey}
                  className={cn(
                    "relative flex flex-col items-center justify-center p-1 min-h-[50px] text-xs transition-colors",
                    isCurrentMonth
                      ? isWeekendDay
                        ? "text-violet-300/40 bg-violet-950/20"
                        : "text-tx-primary bg-violet-950/10"
                      : "text-violet-300/30 bg-violet-950/5"
                  )}
                >
                  <span
                    className={cn(
                      "flex items-center justify-center w-6 h-6 rounded-full",
                      isToday
                        ? "bg-cyan-600 text-tx-primary font-bold"
                        : isCurrentMonth
                          ? "text-tx-primary"
                          : "text-violet-300/30"
                    )}
                  >
                    {format(day, "d")}
                  </span>
                  {event && isCurrentMonth && (
                    <div
                      className={cn(
                        "mt-0.5 h-1 w-1 rounded-full",
                        eventColor.split(" ").find((c) => c.startsWith("bg-"))?.replace("/20", "/50") || "bg-rose-500/50"
                      )}
                      title={event.title}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {loading ? (
            <div className="mt-3 space-y-1">
              <Skeleton className="h-3 w-full bg-violet-500/10" />
              <Skeleton className="h-3 w-3/4 bg-violet-500/10" />
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {events
                .filter((e) => e.status === "active")
                .slice(0, 4)
                .map((event) => {
                  const colorClass = EVENT_TYPE_COLORS[event.event_type] || "";
                  const isThisMonth =
                    event.start_date.slice(0, 7) === format(currentMonth, "yyyy-MM");
                  if (!isThisMonth) return null;

                  return (
                    <Badge
                      key={event.id}
                      variant="outline"
                      className={cn("text-[10px] truncate max-w-[120px]", colorClass)}
                      title={event.title}
                    >
                      {event.title}
                    </Badge>
                  );
                })}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
