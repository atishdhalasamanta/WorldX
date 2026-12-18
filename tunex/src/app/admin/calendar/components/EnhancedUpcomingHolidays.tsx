"use client";

import { useMemo } from "react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, Clock } from "lucide-react";
import type { CompanyCalendarEvent } from "@/types";
import { EVENT_TYPE_COLORS, EVENT_TYPE_ICONS, getDaysRemaining } from "@/lib/calendar-utils";
import { COMPANY_TIMEZONE } from "@/lib/calendar-utils";

interface EnhancedUpcomingHolidaysProps {
  events: CompanyCalendarEvent[];
}

export default function EnhancedUpcomingHolidays({ events }: EnhancedUpcomingHolidaysProps) {
  const { holidays, otherEvents } = useMemo(() => {
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];

    const upcoming = events
      .filter((e) => e.status === "active" && e.start_date >= todayStr)
      .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());

    const holidays = upcoming.filter((e) =>
      ["Public Holiday", "Company Holiday", "Festival Holiday", "National Holiday"].includes(e.event_type)
    );

    const otherEvents = upcoming.filter(
      (e) => !["Public Holiday", "Company Holiday", "Festival Holiday", "National Holiday"].includes(e.event_type) &&
      !["Half Day"].includes(e.event_type)
    );

    return { holidays, otherEvents };
  }, [events]);

  return (
    <div className="space-y-4">
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <CalendarIcon className="w-5 h-5" />
            Upcoming Holidays
          </CardTitle>
        </CardHeader>
        <CardContent>
          {holidays.length === 0 ? (
            <p className="text-sm text-violet-300/70">No upcoming holidays</p>
          ) : (
            <div className="space-y-3">
              {holidays.slice(0, 5).map((event) => {
                const daysRemaining = getDaysRemaining(event.start_date, COMPANY_TIMEZONE);
                const colorClass = EVENT_TYPE_COLORS[event.event_type] || "";
                const icon = EVENT_TYPE_ICONS[event.event_type] || "📅";

                return (
                  <div
                    key={event.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-violet-950/40 border border-violet-500/20 hover:border-violet-500/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{icon}</span>
                      <div>
                        <p className="text-sm font-medium text-tx-heading">{event.title}</p>
                        <p className="text-xs text-violet-300/70">
                          {format(new Date(`${event.start_date}T00:00:00`), "MMM dd, yyyy")}
                          {event.end_date && event.end_date !== event.start_date && (
                            <span> - {format(new Date(`${event.end_date}T00:00:00`), "MMM dd")}</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={colorClass}>
                        {event.event_type}
                      </Badge>
                      <div className="flex items-center gap-1 text-xs text-violet-300/70">
                        <Clock className="w-3 h-3" />
                        in {daysRemaining} {daysRemaining === 1 ? "day" : "days"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {otherEvents.length > 0 && (
        <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-tx-heading flex items-center gap-2">
            <CalendarIcon className="w-5 h-5" />
            Upcoming Events & Observances
          </CardTitle>
        </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {otherEvents.slice(0, 5).map((event: CompanyCalendarEvent) => {
                const daysRemaining = getDaysRemaining(event.start_date, COMPANY_TIMEZONE);
                const colorClass = EVENT_TYPE_COLORS[event.event_type] || "";
                const icon = EVENT_TYPE_ICONS[event.event_type] || "📅";

                return (
                  <div
                    key={event.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-violet-950/40 border border-violet-500/20 hover:border-violet-500/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{icon}</span>
                      <div>
                        <p className="text-sm font-medium text-tx-heading">{event.title}</p>
                        <p className="text-xs text-violet-300/70">
                          {format(new Date(`${event.start_date}T00:00:00`), "MMM dd, yyyy")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={colorClass}>
                        {event.event_type}
                      </Badge>
                      <div className="flex items-center gap-1 text-xs text-violet-300/70">
                        <Clock className="w-3 h-3" />
                        in {daysRemaining} {daysRemaining === 1 ? "day" : "days"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
