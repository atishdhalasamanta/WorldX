"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CalendarIcon,
  PartyPopper,
  Clock,
  ClipboardList,
  RefreshCw,
  Calendar as WeekendIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";
import { formatDateRange } from "@/lib/calendar-utils";

interface WorkStatusResult {
  status: "working" | "holiday" | "weekend_off" | "half_day" | "event";
  event: CompanyCalendarEvent | null;
  settings: CompanyCalendarSettings | null;
  halfDaySession?: "morning" | "afternoon" | null;
}

const STATUS_CONFIG: Record<
  Exclude<WorkStatusResult["status"], "working">,
  {
    icon: React.ElementType;
    bgColor: string;
    iconColor: string;
    title: string;
    description: string;
    borderColor: string;
    badgeColor: string;
  }
> = {
  holiday: {
    icon: PartyPopper,
    bgColor: "bg-emerald-500/20",
    iconColor: "text-emerald-400",
    title: "Office Holiday",
    description: "Regular company work is paused today.",
    borderColor: "border-emerald-500/30",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  },
  weekend_off: {
    icon: WeekendIcon,
    bgColor: "bg-rose-500/20",
    iconColor: "text-rose-400",
    title: "Weekend Off",
    description: "Today is a non-working weekend day.",
    borderColor: "border-rose-500/30",
    badgeColor: "bg-rose-500/20 text-rose-400 border-rose-500/30",
  },
  half_day: {
    icon: Clock,
    bgColor: "bg-amber-500/20",
    iconColor: "text-amber-400",
    title: "Half Day",
    description: "Reduced working hours today.",
    borderColor: "border-amber-500/30",
    badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  },
  event: {
    icon: ClipboardList,
    bgColor: "bg-rose-500/20",
    iconColor: "text-rose-400",
    title: "Company Event",
    description: "The company is operating today.",
    borderColor: "border-rose-500/30",
    badgeColor: "bg-rose-500/20 text-rose-400 border-rose-500/30",
  },
};

export default function DashboardCalendarBanner() {
  const [status, setStatus] = useState<WorkStatusResult | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStatus = useCallback(() => {
    const controller = new AbortController();
    let cancelled = false;

    const run = async () => {
      for (let attempt = 0; attempt <= 1; attempt++) {
        if (cancelled || controller.signal.aborted) return;
        try {
          const res = await fetch("/api/admin/calendar/work-status", {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          });
          const result = res.ok ? await res.json().catch(() => null) : null;
          if (!cancelled && result?.success) {
            setStatus({
              status: result.status,
              event: result.event || null,
              settings: result.settings || null,
              halfDaySession: result.halfDaySession || null,
            });
          }
          return;
        } catch (err) {
          if (cancelled || controller.signal.aborted) return;
          if (err instanceof DOMException && err.name === "AbortError") return;
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 350));
          }
        }
      }
    };

    void run().finally(() => {
      if (!cancelled && !controller.signal.aborted) {
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const cleanup = loadStatus();
    return cleanup;
  }, [loadStatus]);

  if (loading) {
    return (
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full bg-violet-500/10" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-32 bg-violet-500/10" />
              <Skeleton className="h-3 w-48 bg-violet-500/10" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!status) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-500/20">
                  <AlertCircle className="w-5 h-5 text-gray-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-tx-primary">Working Day</p>
                  <p className="text-xs text-violet-300/70">Unable to determine today&apos;s status.</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={loadStatus}
                className="text-violet-300/70 hover:text-tx-hover"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  if (status.status === "working") {
    return (
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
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
                    Today is a regular company working day.
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={loadStatus}
                className="text-violet-300/70 hover:text-tx-hover"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  const config = STATUS_CONFIG[status.status];
  if (!config) return null;
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Card className={cn("border bg-violet-950/40 backdrop-blur-xl", config.borderColor)}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full ${config.bgColor}`}>
                <Icon className={`w-5 h-5 ${config.iconColor}`} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-tx-heading">{config.title}</p>
                  <Badge variant="outline" className={config.badgeColor + " text-[10px]"}>
                    {status.status.replace("_", " ")}
                  </Badge>
                </div>
                <p className="text-xs text-violet-300/70 mt-0.5">
                  {status.event ? `${status.event.title}. ${config.description}` : config.description}
                  {status.event && (
                    <span className="block">
                      {formatDateRange(status.event.start_date, status.event.end_date, status.event.is_full_day)}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={loadStatus}
              className="text-violet-300/70 hover:text-tx-hover"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
