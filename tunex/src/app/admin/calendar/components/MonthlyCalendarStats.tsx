"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sun,
  Umbrella,
  Clock3,
  Star,
} from "lucide-react";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";
import { getMonthSummary, getCalendarDays, getEventsForDate, COMPANY_TIMEZONE } from "@/lib/calendar-utils";

interface MonthlyCalendarStatsProps {
  year: number;
  month: number;
  events: CompanyCalendarEvent[];
  settings?: CompanyCalendarSettings | null;
}

export default function MonthlyCalendarStats({
  year,
  month,
  events,
  settings,
}: MonthlyCalendarStatsProps) {
  const summary = useMemo(
    () => getMonthSummary(year, month, events, settings, settings?.timezone ?? COMPANY_TIMEZONE),
    [year, month, events, settings]
  );

  const days = useMemo(() => getCalendarDays(year, month, settings?.timezone ?? COMPANY_TIMEZONE), [year, month, settings?.timezone]);

  const monthName = new Date(year, month, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const items = [
    { label: "Working Days", value: summary.workingDays, icon: Sun, color: "text-cyan-400", bg: "bg-cyan-500/20" },
    { label: "Holidays", value: summary.holidays, icon: Umbrella, color: "text-emerald-400", bg: "bg-emerald-500/20" },
    { label: "Half Days", value: summary.halfDays, icon: Clock3, color: "text-amber-400", bg: "bg-amber-500/20" },
    { label: "Events", value: summary.companyEvents, icon: Star, color: "text-rose-400", bg: "bg-rose-500/20" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-tx-heading">{monthName}</h2>
        <Badge variant="secondary" className="bg-cyan-500/20 text-cyan-400">
          {summary.workingDayPercentage}% working days
        </Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {items.map((item) => (
          <Card key={item.label} className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-violet-300/70 flex items-center gap-1.5">
                <item.icon className={`w-3.5 h-3.5 ${item.color}`} />
                {item.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-violet-300/70">
            Calendar Heatmap
          </CardTitle>
          <CardDescription className="text-xs">
            {summary.totalDays} days total · {summary.workingDays} working days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1 text-xs">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="text-center text-violet-300/50 font-medium">
                {d}
              </div>
            ))}
            {days.map((day, idx) => {
              const dayEvents = getEventsForDate(day, events, settings?.timezone ?? COMPANY_TIMEZONE);
              const event = dayEvents[0];
              const isCurrentMonth = day.getMonth() === month;
              const isToday =
                day.getDate() === new Date().getDate() &&
                day.getMonth() === new Date().getMonth() &&
                day.getFullYear() === new Date().getFullYear();

              const isHoliday = event?.event_type ? ["Public Holiday", "Company Holiday", "Festival Holiday", "National Holiday"].includes(event.event_type) : false;
              const isHalfDay = event?.event_type === "Half Day";

              let dayColor = "text-violet-300/30";
              let dayBg = "";
              if (isCurrentMonth) {
                dayColor = isToday ? "text-cyan-400 font-bold" : "text-tx-primary";
              }
              if (isHoliday) {
                dayBg = "bg-emerald-500/20";
              } else if (isHalfDay) {
                dayBg = "bg-amber-500/20";
              } else if (event) {
                dayBg = "bg-rose-500/20";
              }

              return (
                <div
                  key={idx}
                  className={`h-8 w-8 flex items-center justify-center rounded-md text-xs transition-colors ${dayColor} ${dayBg}`}
                >
                  {day.getDate()}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
