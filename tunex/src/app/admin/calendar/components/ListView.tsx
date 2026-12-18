"use client";

import { useMemo, useState } from "react";
import { Search, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CompanyCalendarEvent } from "@/types";
import { EVENT_TYPE_COLORS, EVENT_TYPE_ICONS, formatDateRange } from "@/lib/calendar-utils";

interface ListViewProps {
  events: CompanyCalendarEvent[];
  onEdit: (event: CompanyCalendarEvent) => void;
  onDelete: (event: CompanyCalendarEvent) => void;
  onExportCSV: () => void;
  onExportICS: () => void;
}

export default function ListView({
  events,
  onEdit,
  onDelete,
  onExportCSV,
  onExportICS,
}: ListViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return events;
    const q = searchQuery.toLowerCase();
    return events.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        (e.description?.toLowerCase().includes(q) ?? false) ||
        e.event_type.toLowerCase().includes(q) ||
        (e.location?.toLowerCase().includes(q) ?? false)
    );
  }, [events, searchQuery]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginated = filtered.slice(startIndex, startIndex + itemsPerPage);

  const activeCount = events.filter((e) => e.status === "active").length;
  const inactiveCount = events.filter((e) => e.status === "inactive").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-tx-heading">Event List</h2>
          <p className="text-sm text-violet-300/70">
            {events.length} total events · {activeCount} active · {inactiveCount} inactive
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onExportCSV}
            className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onExportICS}
            className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
          >
            <Download className="w-4 h-4 mr-2" />
            Export ICS
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-violet-300/50" />
        <Input
          type="text"
          placeholder="Search events by title, description, type, or location..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder-violet-300/50"
        />
      </div>

      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-violet-500/20 hover:bg-violet-950/60">
                <TableHead className="text-violet-300/70">Event</TableHead>
                <TableHead className="text-violet-300/70">Type</TableHead>
                <TableHead className="text-violet-300/70">Date</TableHead>
                <TableHead className="text-violet-300/70">Status</TableHead>
                <TableHead className="text-violet-300/70">Blocks Work</TableHead>
                <TableHead className="text-right text-violet-300/70">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-violet-300/70">
                    {searchQuery ? "No events match your search" : "No events found"}
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((event: CompanyCalendarEvent) => {
                  const colorClass = EVENT_TYPE_COLORS[event.event_type] || "bg-violet-500/20 text-violet-400";
                  const icon = EVENT_TYPE_ICONS[event.event_type] || "📅";

                  return (
                    <TableRow key={event.id} className="border-violet-500/20 hover:bg-violet-950/60">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{icon}</span>
                          <div>
                            <p className="font-medium text-tx-heading">{event.title}</p>
                            {event.description && (
                              <p className="text-xs text-violet-300/70 truncate max-w-xs">
                                {event.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={colorClass + " text-xs"}>
                          {event.event_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-violet-300/70">
                        {formatDateRange(event.start_date, event.end_date, event.is_full_day)}
                        {event.start_time && (
                          <span className="block text-xs">
                            {event.start_time} - {event.end_time || "—"}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={
                            event.status === "active"
                              ? "bg-emerald-500/20 text-emerald-400"
                              : "bg-red-500/20 text-red-400"
                          }
                        >
                          {event.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {event.blocks_company_work ? (
                          <Badge variant="outline" className="border-violet-500/30 text-violet-300/70 text-xs">
                            Yes
                          </Badge>
                        ) : (
                          <span className="text-xs text-violet-300/50">No</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="text-violet-300/70">
                              ⋮
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent className="bg-[#111A32] border-violet-500/20">
                            <DropdownMenuItem
                              className="text-tx-primary hover:bg-violet-950/30"
                              onClick={() => onEdit(event)}
                            >
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-red-400 hover:bg-red-500/10"
                              onClick={() => onDelete(event)}
                            >
                              Delete
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-tx-primary hover:bg-violet-950/30"
                              onClick={async () => {
                                try {
                                  const url = `/api/admin/calendar?format=ics&id=${event.id}`;
                                  const res = await fetch(url, { credentials: "include" });
                                  const blob = await res.blob();
                                  const a = document.createElement("a");
                                  a.href = URL.createObjectURL(blob);
                                  a.download = `${event.title}.ics`;
                                  a.click();
                                } catch (err) {
                                  console.error("Failed to download ICS:", err);
                                }
                              }}
                            >
                              Download ICS
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-violet-300/70">
            Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filtered.length)} of {filtered.length}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-violet-300/70">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
