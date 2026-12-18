"use client";

import { addDays, format } from "date-fns";
import { ChevronLeft, ChevronRight, CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";
import { getEventsForDate, EVENT_TYPE_COLORS, COMPANY_TIMEZONE } from "@/lib/calendar-utils";

interface WeekViewProps {
  weekStart: Date;
  events: CompanyCalendarEvent[];
  onWeekChange: (date: Date) => void;
  onToday: () => void;
  onEventClick: (event: CompanyCalendarEvent, date: Date) => void;
  settings?: CompanyCalendarSettings | null;
}

const TIME_SLOTS = [
  "00:00", "01:00", "02:00", "03:00", "04:00", "05:00",
  "06:00", "07:00", "08:00", "09:00", "10:00", "11:00",
  "12:00", "13:00", "14:00", "15:00", "16:00", "17:00",
  "18:00", "19:00", "20:00", "21:00", "22:00", "23:00",
];

export default function WeekView({
  weekStart,
  events,
  onWeekChange,
  onToday,
  onEventClick,
  settings,
}: WeekViewProps) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const timezone = settings?.timezone ?? COMPANY_TIMEZONE;

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-tx-heading flex items-center gap-2">
              <CalendarIcon className="w-5 h-5" />
              Week View
            </CardTitle>
            <CardDescription className="text-violet-300/70">
              {format(weekStart, "MMM d")} - {format(addDays(weekStart, 6), "MMM d, yyyy")}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onToday}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => onWeekChange(addDays(weekStart, -7))}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => onWeekChange(addDays(weekStart, 7))}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-8 gap-px bg-violet-500/10 rounded-lg overflow-hidden border border-violet-500/20">
          <div className="bg-violet-950/60 p-2 text-center text-xs font-medium text-violet-300/70" />
          {days.map((day) => {
            const isToday = format(day, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
            return (
              <div
                key={day.toISOString()}
                className="bg-violet-950/60 p-2 text-center text-xs font-medium"
              >
                <p className="text-violet-300/70">{format(day, "EEE")}</p>
                <p className={isToday ? "text-cyan-400 font-bold" : "text-tx-primary"}>
                  {format(day, "MMM d")}
                </p>
              </div>
            );
          })}

          {TIME_SLOTS.map((slot) => (
            <>
              <div
                key={`slot-${slot}`}
                className="bg-violet-950/20 p-1 text-[10px] text-violet-300/50 border-t border-violet-500/10"
              >
                {slot}
              </div>
              {days.map((day) => {
                const dayEvents = getEventsForDate(day, events, timezone);
                const hasEventAtSlot = dayEvents.filter(
                  (e) => !e.is_full_day && e.start_time && e.start_time <= slot &&
                  (!e.end_time || e.end_time > slot)
                );

                return (
                  <div
                    key={`${day.toISOString()}-${slot}`}
                    className="bg-violet-950/10 p-1 border-t border-violet-500/10 relative"
                    onClick={() => {
                      if (dayEvents.length > 0) {
                        onEventClick(dayEvents[0]!, day);
                      }
                    }}
                  >
                    {hasEventAtSlot.length > 0 && (
                      <div className="space-y-0.5">
                        {hasEventAtSlot.map((e) => {
                          const colorClass = EVENT_TYPE_COLORS[e.event_type] || "";
                          return (
                            <div
                              key={e.id}
                              className={cn(
                                "rounded px-1 py-0.5 text-[9px] truncate cursor-pointer",
                                colorClass
                              )}
                            >
                              {e.title}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          ))}

          {days.map((day) => {
            const dayEvents = getEventsForDate(day, events, timezone);
            const allDayEvents = dayEvents.filter((e) => e.is_full_day);

            return (
              <div
                key={`bottom-${day.toISOString()}`}
                className="bg-violet-950/20 p-1 min-h-[40px]"
              >
                {allDayEvents.slice(0, 3).map((e) => {
                  const colorClass = EVENT_TYPE_COLORS[e.event_type] || "";
                  return (
                    <div
                      key={e.id}
                      className={cn(
                        "rounded px-1 py-0.5 text-[9px] truncate mb-0.5 cursor-pointer",
                        colorClass
                      )}
                      title={e.title}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onEventClick(e, day);
                      }}
                    >
                      {e.title}
                    </div>
                  );
                })}
                {allDayEvents.length > 3 && (
                  <div className="text-[8px] text-violet-300/50">
                    +{allDayEvents.length - 3} more
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function cn(...inputs: (string | false | undefined)[]) {
  return inputs.filter(Boolean).join(" ");
}
