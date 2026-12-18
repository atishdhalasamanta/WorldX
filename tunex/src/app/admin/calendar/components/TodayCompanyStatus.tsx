"use client";

import { CalendarIcon, CalendarDays, Clock, PartyPopper, Calendar as WeekendIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CompanyCalendarEvent, CompanyWorkStatus } from "@/types";
import { getTodayCompanyStatus, formatDateRange } from "@/lib/calendar-utils";
import { COMPANY_TIMEZONE } from "@/lib/calendar-utils";

const WORK_STATUS_CONFIG: Record<
  Exclude<CompanyWorkStatus, "working">,
  {
    icon: React.ElementType;
    bgColor: string;
    iconColor: string;
    title: string;
    description: string;
    borderColor: string;
  }
> = {
  holiday: {
    icon: PartyPopper,
    bgColor: "bg-emerald-500/20",
    iconColor: "text-emerald-400",
    title: "Office Holiday",
    description: "Regular company work is paused today.",
    borderColor: "border-emerald-500/30",
  },
  weekend_off: {
    icon: WeekendIcon,
    bgColor: "bg-rose-500/20",
    iconColor: "text-rose-400",
    title: "Weekend Off",
    description: "Today is a non-working weekend day.",
    borderColor: "border-rose-500/30",
  },
  half_day: {
    icon: Clock,
    bgColor: "bg-amber-500/20",
    iconColor: "text-amber-400",
    title: "Half Day",
    description: "Reduced working hours today.",
    borderColor: "border-amber-500/30",
  },
  event: {
    icon: CalendarDays,
    bgColor: "bg-rose-500/20",
    iconColor: "text-rose-400",
    title: "Company Event",
    description: "The company is operating today.",
    borderColor: "border-rose-500/30",
  },
};

interface TodayCompanyStatusProps {
  events: CompanyCalendarEvent[];
}

export default function TodayCompanyStatus({ events }: TodayCompanyStatusProps) {
  const result = getTodayCompanyStatus(events, undefined, COMPANY_TIMEZONE);
  const { status, event } = result;

  if (!event && status === "working") {
    return (
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-cyan-500/20">
                <CalendarIcon className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-tx-primary">Working Day</p>
                <p className="text-xs text-violet-300/70">
                  Today is a regular company working day. Timezone: {COMPANY_TIMEZONE}
                </p>
              </div>
            </div>
            <Badge variant="outline" className="border-violet-500/30 text-violet-300/70">
              Working
            </Badge>
          </div>
        </CardContent>
      </Card>
    );
  }

  const config = status !== "working" ? WORK_STATUS_CONFIG[status] : null;

  if (!config) {
    return (
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-cyan-500/20">
              <CalendarIcon className="w-5 h-5 text-cyan-400" />
            </div>
            <p className="text-sm text-tx-primary">Working Day</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const Icon = config.icon;

  return (
    <Card className={`border bg-violet-950/40 backdrop-blur-xl ${config.borderColor}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`flex items-center justify-center w-10 h-10 rounded-full ${config.bgColor}`}>
              <Icon className={`w-5 h-5 ${config.iconColor}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-tx-heading">{config.title}</p>
                <Badge variant="outline" className={config.borderColor + " " + config.iconColor}>
                  {status.replace("_", " ")}
                </Badge>
              </div>
              <p className="text-xs text-violet-300/70 mt-0.5">
                {event ? `${event.title}. ${config.description}` : config.description}
                {event && (
                  <span className="block">
                    {formatDateRange(event.start_date, event.end_date, event.is_full_day)}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

