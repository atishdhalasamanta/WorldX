"use client";

import { useMemo } from "react";
import { ChevronLeft, ChevronRight, CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";
import { getYearlyStats } from "@/lib/calendar-utils";

interface YearOverviewProps {
  year: number;
  events: CompanyCalendarEvent[];
  settings?: CompanyCalendarSettings | null;
  onYearChange: (year: number) => void;
  onToday: () => void;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function YearOverview({ year, events, settings, onYearChange, onToday }: YearOverviewProps) {
  const yearlyStats = useMemo(() => getYearlyStats(year, events, settings), [year, events, settings]);
  const currentYear = new Date().getFullYear();

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-tx-heading flex items-center gap-2">
              <CalendarIcon className="w-5 h-5" />
              Year Overview — {year}
            </CardTitle>
            <CardDescription className="text-violet-300/70">
              {yearlyStats.totalHolidays} holidays · {yearlyStats.totalHalfDays} half days · {yearlyStats.totalEvents} events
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
              onClick={() => onYearChange(year - 1)}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => onYearChange(year + 1)}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {yearlyStats.months.map((monthStats) => {
            const isCurrentMonth = monthStats.year === currentYear && monthStats.month === new Date().getMonth();
            const isHolidayHeavy = monthStats.holidays > 4;
            const workingPct = monthStats.workingDayPercentage;

            return (
              <Card
                key={monthStats.month}
                className={cn(
                  "border-violet-500/20 bg-violet-950/20 transition-all duration-200",
                  isCurrentMonth ? "ring-1 ring-cyan-500/50" : "",
                  isHolidayHeavy ? "border-emerald-500/30" : "",
                )}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-violet-200 flex items-center justify-between">
                    <span>{MONTH_NAMES[monthStats.month]}</span>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "text-xs",
                        workingPct >= 80
                          ? "bg-emerald-500/20 text-emerald-400"
                          : workingPct >= 50
                            ? "bg-amber-500/20 text-amber-400"
                            : "bg-red-500/20 text-red-400"
                      )}
                    >
                      {workingPct}%
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-violet-300/70">Holidays</span>
                      <span className="text-emerald-400">{monthStats.holidays}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-violet-300/70">Half Days</span>
                      <span className="text-amber-400">{monthStats.halfDays}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-violet-300/70">Events</span>
                      <span className="text-rose-400">{monthStats.events}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-violet-300/70">Working Days</span>
                      <span className="text-cyan-400">{monthStats.workingDays}</span>
                    </div>
                  </div>
                  <div className="mt-2 h-1 rounded-full bg-violet-500/10 overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        workingPct >= 80
                          ? "bg-emerald-500/50"
                          : workingPct >= 50
                            ? "bg-amber-500/50"
                            : "bg-red-500/50"
                      )}
                      style={{ width: `${workingPct}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-6 space-y-2">
          <h3 className="text-sm font-medium text-violet-200">
            Summary for {year}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-lg bg-violet-950/20">
              <p className="text-2xl font-bold text-cyan-400">{yearlyStats.totalWorkingDays}</p>
              <p className="text-xs text-violet-300/70">Working Days</p>
            </div>
            <div className="p-3 rounded-lg bg-violet-950/20">
              <p className="text-2xl font-bold text-emerald-400">{yearlyStats.totalHolidays}</p>
              <p className="text-xs text-violet-300/70">Holidays</p>
            </div>
            <div className="p-3 rounded-lg bg-violet-950/20">
              <p className="text-2xl font-bold text-amber-400">{yearlyStats.totalHalfDays}</p>
              <p className="text-xs text-violet-300/70">Half Days</p>
            </div>
            <div className="p-3 rounded-lg bg-violet-950/20">
              <p className="text-2xl font-bold text-rose-400">{yearlyStats.totalEvents}</p>
              <p className="text-xs text-violet-300/70">Events</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function cn(...inputs: (string | false | undefined)[]) {
  return inputs.filter(Boolean).join(" ");
}
