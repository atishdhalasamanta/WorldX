"use client";

import { useCallback, useMemo, useState, useEffect } from "react";
import { startOfMonth, startOfWeek, startOfDay } from "date-fns";
import { toast } from "sonner";
import { Plus, RefreshCw, CalendarIcon, AlertTriangle, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCompanyCalendar } from "@/hooks/useCompanyCalendar";
import { AdminPageHeader } from "../components/AdminPageHeader";
import CalendarGrid from "./components/CalendarGrid";
import WeekView from "./components/WeekView";
import DayView from "./components/DayView";
import YearOverview from "./components/YearOverview";
import ListView from "./components/ListView";
import UpcomingEventsView from "./components/UpcomingEventsView";
import EnhancedUpcomingHolidays from "./components/EnhancedUpcomingHolidays";
import MonthlyCalendarStats from "./components/MonthlyCalendarStats";
import TodayCompanyStatus from "./components/TodayCompanyStatus";
import HolidayBanner from "./components/HolidayBanner";
import AddCalendarEventModal from "./components/AddCalendarEventModal";
import EventDetailsModal from "./components/EventDetailsModal";
import CalendarFilters from "./components/CalendarFilters";
import { searchEvents, detectConflicts } from "@/lib/calendar-utils";
import type { CompanyCalendarEvent, CalendarEventType, CalendarSearchParams } from "@/types";

export type CalendarViewMode = "month" | "week" | "day" | "year" | "list" | "upcoming";

export default function AdminCalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));
  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const [query, setQuery] = useState("");
  const [selectedEventTypes, setSelectedEventTypes] = useState<CalendarEventType[]>([]);
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CompanyCalendarEvent | null>(null);
  const [detailsEvent, setDetailsEvent] = useState<CompanyCalendarEvent | null>(null);
  const [detailsDate, setDetailsDate] = useState<Date | null>(null);
  const [deleteEvent, setDeleteEvent] = useState<CompanyCalendarEvent | null>(null);
  const [_lastSynced, setLastSynced] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const {
    events,
    isLoading,
    error,
    refetch,
    upcomingHolidays,
  } = useCompanyCalendar();

  const hasActiveFilters = query.length > 0 || selectedEventTypes.length > 0 || !!dateRange.from;

  const filteredEvents = useMemo(() => {
    const params: CalendarSearchParams = {};
    if (query) params.query = query;
    if (selectedEventTypes.length > 0) params.eventTypes = selectedEventTypes;
    if (dateRange.from && dateRange.to) {
      params.startDate = dateRange.from.toISOString().split("T")[0];
      params.endDate = dateRange.to.toISOString().split("T")[0];
    }
    return searchEvents(events, params);
  }, [events, query, selectedEventTypes, dateRange]);

  const conflicts = useMemo(() => detectConflicts(events), [events]);

  const handleMonthChange = (date: Date) => {
    setCurrentMonth(startOfMonth(date));
  };

  const handleToday = () => {
    setCurrentMonth(startOfMonth(new Date()));
  };

  const handleSaved = () => {
    setEditingEvent(null);
    refetch();
  };

  const handleSyncFestivals = async () => {
    setIsSyncing(true);
    try {
      const year = new Date().getFullYear();
      const res = await fetch(`/api/admin/calendar?sync_festivals=true&year=${year}`, {
        method: "POST",
        credentials: "include",
      });
      const result = await res.json();
      if (res.ok && result.success) {
        toast.success(`Synced ${result.data.imported} festivals (updated ${result.data.updated})`);
        setLastSynced(result.data.lastSynced);
        refetch();
      } else {
        toast.error(result.error || "Failed to sync festivals");
      }
    } catch {
      toast.error("Failed to sync festivals");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRefresh = useCallback(async () => {
    await refetch();
    try {
      const res = await fetch("/api/admin/calendar?sync_info=true", { credentials: "include" });
      const result = await res.json();
      if (result.success && result.data?.lastSynced) {
        setLastSynced(result.data.lastSynced);
      }
    } catch {
      // ignore
    }
  }, [refetch]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void handleRefresh();
  }, [handleRefresh]);

  const handleEventClick = (event: CompanyCalendarEvent | undefined, date: Date) => {
    if (event) {
      setDetailsEvent(event);
      setDetailsDate(date);
    }
  };

  const handleEdit = (event: CompanyCalendarEvent) => {
    setDetailsEvent(null);
    setDetailsDate(null);
    setEditingEvent(event);
    setDialogOpen(true);
  };

  const handleDelete = async (event: CompanyCalendarEvent) => {
    try {
      const res = await fetch("/api/admin/calendar", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: event.id }),
        credentials: "include",
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        toast.error(result.error || "Failed to delete event");
        return;
      }

      toast.success("Calendar event deleted");
      refetch();
    } catch (err) {
      console.error("Failed to delete event:", err);
      toast.error("Failed to delete event");
    } finally {
      setDeleteEvent(null);
    }
  };

  const handleClearFilters = () => {
    setQuery("");
    setSelectedEventTypes([]);
    setDateRange({ from: undefined, to: undefined });
  };

  const handleEventTypeToggle = (type: CalendarEventType) => {
    setSelectedEventTypes((prev) =>
      prev.includes(type)
        ? prev.filter((t) => t !== type)
        : [...prev, type]
    );
  };

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Schedule & Observances"
        description="Manage company holidays, release events, work days, and employee observances."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Calendar" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              className="border-cyan-500/20 bg-[#090b18] text-slate-200 hover:bg-cyan-950/30 hover:text-cyan-300"
            >
              <RefreshCw className="size-3.5 mr-1.5 text-cyan-400" />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSyncFestivals}
              disabled={isSyncing}
              className="border-cyan-500/20 bg-[#090b18] text-slate-200 hover:bg-cyan-950/30 hover:text-cyan-300"
            >
              <CalendarDays className="size-3.5 mr-1.5 text-blue-400" />
              {isSyncing ? "Syncing..." : "Sync Festivals"}
            </Button>
            <Button
              onClick={() => {
                setEditingEvent(null);
                setDialogOpen(true);
              }}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs"
            >
              <Plus className="size-3.5 mr-1.5" />
              Add Event
            </Button>
          </div>
        }
      />

      <TodayCompanyStatus events={events} />

      <HolidayBanner upcomingHolidays={upcomingHolidays} />

      {conflicts.length > 0 && (
        <Card className="border-red-500/30 bg-red-500/10">
          <CardHeader>
            <CardTitle className="text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Calendar Conflicts Detected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-red-300/80">
              {conflicts.length} day(s) have conflicting work-blocking events:
            </p>
            <ul className="mt-2 list-disc list-inside text-sm text-red-300/80">
              {conflicts.slice(0, 5).map((c) => (
                <li key={c.date}>{c.date}: {c.conflictingEvents.map((e) => e.title).join(", ")}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <CalendarFilters
        query={query}
        onQueryChange={setQuery}
        selectedEventTypes={selectedEventTypes}
        onEventTypeToggle={handleEventTypeToggle}
        onClearFilters={handleClearFilters}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        hasActiveFilters={hasActiveFilters}
        resultCount={filteredEvents.length}
        viewMode={viewMode}
        onViewModeChange={(v) => {
          setViewMode(v);
          setCurrentMonth(startOfMonth(new Date()));
        }}
      />

      <AddCalendarEventModal
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        event={editingEvent}
        onSaved={handleSaved}
      />

      <EventDetailsModal
        open={!!detailsEvent}
        onOpenChange={() => {
          setDetailsEvent(null);
          setDetailsDate(null);
        }}
        event={detailsEvent}
        date={detailsDate}
        onEdit={handleEdit}
        onDelete={(e) => setDeleteEvent(e)}
        onClose={() => {
          setDetailsEvent(null);
          setDetailsDate(null);
        }}
      />

      <AlertDialog open={!!deleteEvent} onOpenChange={(open) => !open && setDeleteEvent(null)}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-tx-primary">
              Delete Calendar Event?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              This action cannot be undone. This will permanently delete:
              <strong className="text-tx-heading"> {deleteEvent?.title}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteEvent && handleDelete(deleteEvent)}
              className="bg-red-500/20 text-red-400 hover:bg-red-500/30"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : error ? (
        <Card className="border-red-500/30 bg-red-500/10">
          <CardContent className="p-6">
            <p className="text-red-400">{error}</p>
          </CardContent>
        </Card>
      ) : filteredEvents.length === 0 && !hasActiveFilters ? (
        <div className="text-center py-16 rounded-2xl border-2 border-dashed border-violet-500/30 bg-violet-950/10">
          <CalendarIcon className="w-12 h-12 mx-auto mb-3 text-violet-300/50" />
          <h3 className="text-lg font-semibold text-tx-heading mb-1">No calendar events</h3>
          <p className="text-sm text-violet-300/70 mb-4">
            Your calendar is empty. Click &quot;Sync Festivals&quot; to import Indian holidays,
            or add events manually.
          </p>
          <Button
            onClick={handleSyncFestivals}
            disabled={isSyncing}
            className="bg-cyan-600 hover:bg-cyan-700"
          >
            <CalendarDays className="w-4 h-4 mr-2" />
            {isSyncing ? "Syncing..." : "Sync Indian Festivals"}
          </Button>
        </div>
      ) : (
        <>
          {viewMode === "month" && (
            <CalendarGrid
              events={filteredEvents}
              currentMonth={currentMonth}
              onMonthChange={handleMonthChange}
              onToday={handleToday}
              onEventClick={handleEventClick}
            />
          )}

          {viewMode === "week" && (
            <WeekView
              weekStart={startOfWeek(currentMonth)}
              events={filteredEvents}
              onWeekChange={(d) => setCurrentMonth(d)}
              onToday={handleToday}
              onEventClick={handleEventClick}
            />
          )}

          {viewMode === "day" && (
            <DayView
              day={startOfDay(currentMonth)}
              events={filteredEvents}
              onDayChange={(d) => setCurrentMonth(d)}
              onToday={handleToday}
              onEventClick={handleEventClick}
            />
          )}

          {viewMode === "year" && (
            <YearOverview
              year={year}
              events={filteredEvents}
              onYearChange={(y) => setCurrentMonth(new Date(y, 0, 1))}
              onToday={handleToday}
            />
          )}

          {viewMode === "list" && (
            <ListView
              events={filteredEvents}
              onEdit={(e) => handleEdit(e)}
              onDelete={(e) => setDeleteEvent(e)}
              onExportCSV={async () => {
                try {
                  const res = await fetch("/api/admin/calendar?format=csv", { credentials: "include" });
                  const blob = await res.blob();
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = `company-calendar-${year}-${month + 1}.csv`;
                  a.click();
                } catch (err) {
                  console.error("Failed to export CSV:", err);
                  toast.error("Failed to export CSV");
                }
              }}
              onExportICS={async () => {
                try {
                  const res = await fetch("/api/admin/calendar?format=ics", { credentials: "include" });
                  const blob = await res.blob();
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = `company-calendar-${year}-${month + 1}.ics`;
                  a.click();
                } catch (err) {
                  console.error("Failed to export ICS:", err);
                  toast.error("Failed to export ICS");
                }
              }}
            />
          )}

          {viewMode === "upcoming" && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-tx-heading">Upcoming Events</h2>
              <UpcomingEventsView events={filteredEvents} onEdit={(e) => handleEdit(e)} />
            </div>
          )}

          <MonthlyCalendarStats
            year={year}
            month={month}
            events={events}
          />

          <EnhancedUpcomingHolidays events={events} />
        </>
      )}
    </div>
  );
}

