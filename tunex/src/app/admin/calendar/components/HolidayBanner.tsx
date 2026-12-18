"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarCheck, Clock } from "lucide-react";
import type { CompanyCalendarEvent, Announcement } from "@/types";
import { EVENT_TYPE_COLORS, getDaysRemaining, formatDateRange, COMPANY_TIMEZONE } from "@/lib/calendar-utils";

interface HolidayBannerProps {
  upcomingHolidays: CompanyCalendarEvent[];
  announcements?: Announcement[];
  todayEvent?: CompanyCalendarEvent | null;
}

export default function HolidayBanner({ upcomingHolidays, announcements, todayEvent }: HolidayBannerProps) {
  if (!todayEvent && upcomingHolidays.length === 0 && (!announcements || announcements.length === 0)) {
    return null;
  }

  if (todayEvent) {
    const colorClass = EVENT_TYPE_COLORS[todayEvent.event_type] || "border-rose-500/30";
    const iconColor = colorClass.split(" ").find((c) => c.startsWith("text-")) || "text-rose-400";
    const bgColor = colorClass.split(" ").find((c) => c.startsWith("bg-")) || "bg-rose-500/20";
    const borderColor = colorClass.split(" ").find((c) => c.startsWith("border-")) || "border-rose-500/30";

    return (
      <Card className={`border ${borderColor} bg-violet-950/40 backdrop-blur-xl overflow-hidden`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full ${bgColor}`}>
                {todayEvent.event_type === "Half Day" ? (
                  <Clock className={`w-5 h-5 ${iconColor}`} />
                ) : (
                  <CalendarCheck className={`w-5 h-5 ${iconColor}`} />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-tx-primary">
                    Today: {todayEvent.title}
                  </p>
                  <Badge variant="outline" className={colorClass + " text-[10px]"}>
                    {todayEvent.event_type}
                  </Badge>
                </div>
                <p className="text-xs text-violet-300/70 mt-0.5">
                  {formatDateRange(todayEvent.start_date, todayEvent.end_date, todayEvent.is_full_day)}
                  {todayEvent.description && (
                    <span className="block mt-0.5">
                      {todayEvent.description.slice(0, 100)}
                      {todayEvent.description.length > 100 && "..."}
                    </span>
                  )}
                </p>
              </div>
            </div>
            {upcomingHolidays.length > 0 && (
              <div className="text-right">
                <p className="text-xs text-violet-300/70">Next holiday</p>
                <p className="text-sm font-medium text-tx-primary">
                  {upcomingHolidays[0].title}
                </p>
                <p className="text-xs text-violet-300/70">
                  in {getDaysRemaining(upcomingHolidays[0].start_date, COMPANY_TIMEZONE)} days
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return null;
}
