"use client";

import { format } from "date-fns";
import { CalendarDays, Clock, MapPin, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CompanyCalendarEvent } from "@/types";
import { EVENT_TYPE_COLORS, COMPANY_TIMEZONE, getUpcomingEvents, getDaysRemaining } from "@/lib/calendar-utils";

interface UpcomingEventsViewProps {
  events: CompanyCalendarEvent[];
  onEdit: (event: CompanyCalendarEvent) => void;
}

export default function UpcomingEventsView({ events, onEdit }: UpcomingEventsViewProps) {
  const upcomingList = getUpcomingEvents(events, 30, COMPANY_TIMEZONE);
  const upcoming = upcomingList.slice(0, 30);

  if (upcoming.length === 0) {
    return (
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardContent className="p-12 text-center">
          <CalendarDays className="w-12 h-12 mx-auto mb-3 text-violet-300/50" />
          <h3 className="text-lg font-semibold text-tx-heading mb-1">No upcoming events</h3>
          <p className="text-sm text-violet-300/70">Events scheduled for future dates will appear here.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader className="pb-3">
        <CardTitle className="text-tx-heading flex items-center gap-2">
          <CalendarDays className="w-5 h-5" />
          {upcoming.length} Upcoming {upcoming.length === 1 ? "Event" : "Events"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {upcoming.map((event) => {
            const colorClass = EVENT_TYPE_COLORS[event.event_type] || "";
            const daysUntil = getDaysRemaining(event.start_date);
            const eventDate = new Date(event.start_date);
            const isToday = daysUntil === 0;
            const isTomorrow = daysUntil === 1;
            const isThisWeek = daysUntil > 0 && daysUntil <= 7;

            return (
              <div
                key={event.id}
                className={`flex items-center gap-4 p-4 rounded-xl border-l-4 cursor-pointer transition-all hover:bg-violet-950/60 ${colorClass}`}
                onClick={() => onEdit(event)}
              >
                <div className="flex-shrink-0 text-center min-w-[50px]">
                  <p className="text-xs font-medium text-violet-300/70 uppercase">
                    {format(eventDate, "MMM")}
                  </p>
                  <p className="text-2xl font-bold text-tx-heading">{format(eventDate, "d")}</p>
                  <p className="text-xs text-violet-300/70">
                    {isToday ? "Today" : isTomorrow ? "Tomorrow" : isThisWeek ? `${daysUntil}d` : `${daysUntil}d`}
                  </p>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-tx-heading truncate">{event.title}</p>
                  <p className="text-sm text-violet-300/70 line-clamp-1">
                    {event.event_type}
                    {event.region && event.region !== "all-india" && ` · ${event.region}`}
                    {event.is_optional_holiday && " · Optional Holiday"}
                  </p>
                  {event.start_time && (
                    <div className="flex items-center gap-1 mt-1 text-xs text-violet-300/50">
                      <Clock className="w-3 h-3" />
                      <span>{event.start_time}</span>
                      {event.end_time && <span>- {event.end_time}</span>}
                    </div>
                  )}
                  {event.location && (
                    <div className="flex items-center gap-1 mt-1 text-xs text-violet-300/50">
                      <MapPin className="w-3 h-3" />
                      <span className="truncate">{event.location}</span>
                    </div>
                  )}
                </div>
                {(event.source === "api_import" || event.data_source_url) && (
                  <div className="flex-shrink-0">
                    {event.data_source_url && (
                      <a
                        href={event.data_source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-violet-300/50 hover:text-cyan-400"
                        onClick={(e) => e.stopPropagation()}
                        title={event.data_source_url}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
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
