"use client";

import { Search, Filter, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import type { CalendarEventType } from "@/types";
import { format } from "date-fns";

interface CalendarFiltersProps {
  query: string;
  onQueryChange: (query: string) => void;
  selectedEventTypes: CalendarEventType[];
  onEventTypeToggle: (type: CalendarEventType) => void;
  onClearFilters: () => void;
  dateRange: { from: Date | undefined; to: Date | undefined };
  onDateRangeChange: (range: { from: Date | undefined; to: Date | undefined }) => void;
  hasActiveFilters: boolean;
  resultCount: number;
  viewMode: "month" | "week" | "day" | "year" | "list" | "upcoming";
  onViewModeChange: (view: "month" | "week" | "day" | "year" | "list" | "upcoming") => void;
}

const ALL_EVENT_TYPES: CalendarEventType[] = [
  "Public Holiday",
  "Company Holiday",
  "Festival Holiday",
  "National Holiday",
  "Optional Holiday",
  "Half Day",
  "Company Event",
  "Birthday",
  "Work Anniversary",
  "Announcement",
  "Leave",
  "Regional Festival",
  "Religious Festival",
  "Important Reminder",
];

export default function CalendarFilters({
  query,
  onQueryChange,
  selectedEventTypes,
  onEventTypeToggle,
  onClearFilters,
  dateRange,
  onDateRangeChange,
  hasActiveFilters,
  resultCount,
  viewMode,
  onViewModeChange,
}: CalendarFiltersProps) {
  const activeEventTypeCount = selectedEventTypes.length;

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardContent className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-violet-300/50" />
            <Input
              type="text"
              placeholder="Search events..."
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              className="pl-10 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder-violet-300/50"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Select value={viewMode} onValueChange={(v) => onViewModeChange(v as "month" | "week" | "day" | "year" | "list" | "upcoming")}>
              <SelectTrigger className="w-32 bg-violet-950/40 border-violet-500/20 text-tx-primary">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-violet-500/20">
                <SelectItem value="month">Month</SelectItem>
                <SelectItem value="week">Week</SelectItem>
                <SelectItem value="day">Day</SelectItem>
                <SelectItem value="year">Year</SelectItem>
                <SelectItem value="list">List</SelectItem>
                <SelectItem value="upcoming">Upcoming</SelectItem>
              </SelectContent>
            </Select>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "border-violet-500/20 text-violet-300/70 hover:bg-violet-950/30",
                    dateRange.from && dateRange.to && "border-cyan-500/30 text-cyan-400"
                  )}
                >
                  <span className="text-xs">
                    {dateRange.from && dateRange.to
                      ? `${format(dateRange.from, "MMM d")} - ${format(dateRange.to, "MMM d")}`
                      : "Date Range"}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-[#111A32] border-violet-500/20" align="end">
                <Calendar
                  mode="range"
                  selected={{
                    from: dateRange.from,
                    to: dateRange.to,
                  }}
                  onSelect={(range) =>
                    onDateRangeChange({
                      from: range?.from,
                      to: range?.to,
                    })
                  }
                  numberOfMonths={1}
                />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "border-violet-500/20 text-violet-300/70 hover:bg-violet-950/30",
                    activeEventTypeCount > 0 && "border-cyan-500/30 text-cyan-400"
                  )}
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Filter
                  {activeEventTypeCount > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-1 h-5 w-5 rounded-full p-0 text-xs bg-cyan-500/20 text-cyan-400"
                    >
                      {activeEventTypeCount}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-3 bg-[#111A32] border-violet-500/20" align="end">
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-violet-300/70">
                    Event Types
                  </p>
                  <div className="space-y-1 max-h-72 overflow-y-auto">
                    {ALL_EVENT_TYPES.map((type) => {
                      const isSelected = selectedEventTypes.includes(type);
                      return (
                        <button
                          key={type}
                          onClick={() => onEventTypeToggle(type)}
                          className={cn(
                            "w-full text-left px-2 py-1.5 rounded-md text-sm transition-colors",
                            isSelected
                              ? "bg-cyan-500/20 text-cyan-300"
                              : "text-violet-300/70 hover:bg-violet-950/30 hover:text-tx-hover"
                          )}
                        >
                          <span>{type}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearFilters}
                className="text-violet-300/70 hover:text-tx-hover"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>

          <div className="text-sm text-violet-300/70">
            {resultCount} result{resultCount !== 1 ? "s" : ""}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
