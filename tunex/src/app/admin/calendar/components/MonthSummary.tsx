"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sun, Umbrella, Clock3, Star } from "lucide-react";
import type { CompanyCalendarEvent } from "@/types";
import { getMonthSummary } from "@/lib/calendar-utils";

interface MonthSummaryProps {
  year: number;
  month: number;
  events: CompanyCalendarEvent[];
}

export default function MonthSummary({ year, month, events }: MonthSummaryProps) {
  const summary = useMemo(
    () => getMonthSummary(year, month, events),
    [year, month, events]
  );

  const items = [
    { label: "Working Days", value: summary.workingDays, icon: Sun, color: "text-cyan-400" },
    { label: "Holidays", value: summary.holidays, icon: Umbrella, color: "text-emerald-400" },
    { label: "Half Days", value: summary.halfDays, icon: Clock3, color: "text-amber-400" },
    { label: "Company Events", value: summary.companyEvents, icon: Star, color: "text-rose-400" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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
  );
}
