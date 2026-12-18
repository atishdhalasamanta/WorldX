"use client";

import { useMemo, useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, Cake, UserPlus, LogIn } from "lucide-react";
import { format, isValid } from "date-fns";
import { cn } from "@/lib/utils";

interface ImportantDatesCalendarProps {
  dateOfBirth: string | null;
  createdAt: string;
  lastLogin: string | null;
  lastActive: string | null;
  loginDates?: string[];
}

interface DateMarker {
  date: Date;
  label: string;
  type: "birthday" | "created" | "login" | "active";
}

export default function ImportantDatesCalendar({
  dateOfBirth,
  createdAt,
  lastLogin,
  lastActive,
  loginDates = [],
}: ImportantDatesCalendarProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);

  const safeFormat = (dateString: string | null | undefined, formatStr: string, fallback = "Unknown") => {
    if (!dateString) return fallback;
    const date = new Date(dateString);
    return isValid(date) ? format(date, formatStr) : fallback;
  };

  const markers = useMemo(() => {
    const result: DateMarker[] = [];

    if (dateOfBirth) {
      const dob = new Date(dateOfBirth);
      result.push({ date: dob, label: "Date of Birth", type: "birthday" });
    }

    result.push({ date: new Date(createdAt), label: "Account Created", type: "created" });

    if (lastLogin) {
      result.push({ date: new Date(lastLogin), label: "Last Login", type: "login" });
    }

    if (lastActive) {
      result.push({ date: new Date(lastActive), label: "Last Active", type: "active" });
    }

    loginDates.slice(0, 10).forEach((dateStr) => {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        result.push({ date: d, label: "Login", type: "login" });
      }
    });

    return result;
  }, [dateOfBirth, createdAt, lastLogin, lastActive, loginDates]);

  const selectedMarker = useMemo(() => {
    if (!selectedDate) return null;
    return markers.find((m) => {
      const d = new Date(m.date);
      return (
        d.getFullYear() === selectedDate.getFullYear() &&
        d.getMonth() === selectedDate.getMonth() &&
        d.getDate() === selectedDate.getDate()
      );
    });
  }, [selectedDate, markers]);

  const modifiers = useMemo(() => {
    const birthdays: Date[] = [];
    const created: Date[] = [];
    const logins: Date[] = [];
    const actives: Date[] = [];

    markers.forEach((marker) => {
      const d = new Date(marker.date);
      switch (marker.type) {
        case "birthday":
          birthdays.push(d);
          break;
        case "created":
          created.push(d);
          break;
        case "login":
          logins.push(d);
          break;
        case "active":
          actives.push(d);
          break;
      }
    });

    return { birthdays, created, logins, actives };
  }, [markers]);

  const modifiersClassNames = {
    birthdays: "bg-pink-500/20 text-pink-400 rounded-full",
    created: "bg-cyan-500/20 text-cyan-400 rounded-full",
    logins: "bg-violet-500/20 text-violet-400 rounded-full",
    actives: "bg-emerald-500/20 text-emerald-400 rounded-full",
  };

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-tx-heading flex items-center gap-2">
          <CalendarIcon className="w-5 h-5" />
          Important Dates
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Key dates from your profile and activity
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 lg:grid-cols-2">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            modifiers={modifiers}
            modifiersClassNames={modifiersClassNames}
            className="rounded-md border border-violet-500/20 bg-violet-950/20"
            classNames={{
              day: cn(
                "h-9 w-9 text-sm rounded-full flex items-center justify-center",
                "hover:bg-violet-500/20 transition-colors"
              ),
              selected:
                "bg-cyan-600 text-tx-primary hover:bg-cyan-700 hover:text-tx-hover focus:bg-cyan-700 focus:text-tx-hover",
              today: "bg-violet-500/20 text-tx-primary font-bold",
              outside: "text-violet-300/30",
              weekday: "text-violet-300/70 rounded-md w-9 font-normal text-[0.8rem]",
              month_caption: "flex justify-between items-center px-2 py-1",
              caption_label: "text-sm font-medium text-tx-primary",
              button_next: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
              button_previous: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
              month_grid: "w-full border-collapse",
            }}
          />

          <div className="space-y-4">
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-tx-heading">Legend</h3>
              <div className="flex flex-wrap gap-2">
                {dateOfBirth && (
                  <Badge variant="outline" className="border-pink-500/30 text-pink-400">
                    <Cake className="w-3 h-3 mr-1" />
                    Birthday
                  </Badge>
                )}
                <Badge variant="outline" className="border-cyan-500/30 text-cyan-400">
                  <UserPlus className="w-3 h-3 mr-1" />
                  Account Created
                </Badge>
                <Badge variant="outline" className="border-violet-500/30 text-violet-400">
                  <LogIn className="w-3 h-3 mr-1" />
                  Login
                </Badge>
              </div>
            </div>

            {selectedMarker && (
              <div className="p-4 rounded-lg bg-violet-950/40 border border-violet-500/20">
                <h4 className="text-sm font-medium text-tx-heading mb-1">
                  {selectedMarker.label}
                </h4>
                <p className="text-xs text-violet-300/70">
                  {format(selectedMarker.date, "MMMM dd, yyyy")}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-medium text-tx-heading">Upcoming</h3>
              <div className="space-y-2">
                {dateOfBirth && (
                  <div className="flex items-center gap-2 p-2 rounded-md bg-violet-950/20 border border-violet-500/10">
                    <Cake className="w-4 h-4 text-pink-400" />
                    <div>
                      <p className="text-xs font-medium text-tx-heading">Next Birthday</p>
                      <p className="text-[10px] text-violet-300/70">
                         {safeFormat(dateOfBirth, "MMMM dd")}
                      </p>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-2 p-2 rounded-md bg-violet-950/20 border border-violet-500/10">
                  <UserPlus className="w-4 h-4 text-cyan-400" />
                  <div>
                    <p className="text-xs font-medium text-tx-primary">Account Created</p>
                    <p className="text-[10px] text-violet-300/70">
                       {safeFormat(createdAt, "MMMM dd, yyyy")}
                    </p>
                  </div>
                </div>
                {lastLogin && (
                  <div className="flex items-center gap-2 p-2 rounded-md bg-violet-950/20 border border-violet-500/10">
                    <LogIn className="w-4 h-4 text-violet-400" />
                    <div>
                      <p className="text-xs font-medium text-tx-primary">Last Login</p>
                      <p className="text-[10px] text-violet-300/70">
                         {safeFormat(lastLogin, "MMM dd, yyyy HH:mm")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
