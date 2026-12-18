"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, Clock } from "lucide-react";
import { Label } from "@/components/ui/label";
import type { CompanyCalendarEvent } from "@/types";
import { formatDateRange } from "@/lib/calendar-utils";

interface EventDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: CompanyCalendarEvent | null;
  date: Date | null;
  onEdit: (event: CompanyCalendarEvent) => void;
  onDelete: (event: CompanyCalendarEvent) => void;
  onClose: () => void;
}

export default function EventDetailsModal({
  open,
  onOpenChange,
  event,
  date,
  onEdit,
  onDelete,
  onClose,
}: EventDetailsModalProps) {
  if (!event) return null;

  const colorClass = `border-l-4 ${
    event.event_type === "Public Holiday" ? "border-emerald-400" :
    event.event_type === "Company Holiday" ? "border-emerald-400" :
    event.event_type === "Festival Holiday" ? "border-emerald-400" :
    event.event_type === "National Holiday" ? "border-emerald-400" :
    event.event_type === "Religious Festival" ? "border-emerald-400" :
    event.event_type === "Regional Festival" ? "border-fuchsia-400" :
    event.event_type === "Important Reminder" ? "border-cyan-400" :
    event.event_type === "Optional Holiday" ? "border-sky-400" :
    event.event_type === "Half Day" ? "border-amber-400" :
    event.event_type === "Company Event" ? "border-rose-400" :
    event.event_type === "Birthday" ? "border-pink-400" :
    event.event_type === "Work Anniversary" ? "border-purple-400" :
    event.event_type === "Announcement" ? "border-cyan-400" :
    event.event_type === "Leave" ? "border-orange-400" :
    "border-gray-400"
  }`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`bg-[#111A32] border-violet-500/20 ${colorClass} max-w-md`}>
        <DialogHeader>
          <DialogTitle className="text-tx-heading flex items-center gap-2">
            {event.title}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <Label className="text-xs text-violet-300/70">Date</Label>
            <p className="text-sm text-tx-heading mt-1">
              {formatDateRange(event.start_date, event.end_date, event.is_full_day)}
              {date && (
                <span className="block text-xs text-violet-300/70 mt-1">
                  Selected: {date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </span>
              )}
            </p>
          </div>

          <div>
            <Label className="text-xs text-violet-300/70">Type</Label>
            <p className="text-sm text-tx-primary mt-1">{event.event_type}</p>
          </div>

          {event.start_time && (
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-violet-300/70" />
              <span className="text-sm text-violet-300/70">
                {event.start_time} - {event.end_time || "—"}
              </span>
            </div>
          )}

          {event.location && (
            <div>
              <Label className="text-xs text-violet-300/70">Location</Label>
              <p className="text-sm text-tx-primary mt-1">{event.location}</p>
            </div>
          )}

          {event.description && (
            <div>
              <Label className="text-xs text-violet-300/70">Description</Label>
              <p className="text-sm text-violet-300/70 mt-1">{event.description}</p>
            </div>
          )}

          {event.recurrence_rule && (
            <div>
              <Label className="text-xs text-violet-300/70">Recurrence</Label>
              <p className="text-sm text-tx-primary mt-1">Repeats: {event.recurrence_rule}</p>
            </div>
          )}

          {(event.region || event.is_optional_holiday) && (
            <div className="grid grid-cols-2 gap-4">
              {event.region && (
                <div>
                  <Label className="text-xs text-violet-300/70">Region</Label>
                  <p className="text-sm text-tx-primary mt-1">{event.region}</p>
                </div>
              )}
              {event.is_optional_holiday !== undefined && (
                <div>
                  <Label className="text-xs text-violet-300/70">Optional Holiday</Label>
                  <p className="text-sm text-tx-primary mt-1">
                    {event.is_optional_holiday ? "Yes - employees can opt in" : "No"}
                  </p>
                </div>
              )}
            </div>
          )}

          {event.source && (
            <div>
              <Label className="text-xs text-violet-300/70">Data Source</Label>
              <p className="text-sm text-tx-primary mt-1">
                {event.source === "api_import" ? "Auto-imported" :
                 event.source === "csv_import" ? "CSV Import" :
                 event.source === "seed" ? "Seed Data" : "Manual"}
              </p>
              {event.last_synced && (
                <p className="text-xs text-violet-300/70 mt-1">
                  Last synced: {new Date(event.last_synced).toLocaleString()}
                </p>
              )}
              {event.data_source_url && (
                <p className="text-xs text-cyan-400/70 mt-1 truncate">
                  {event.data_source_url}
                </p>
              )}
              {event.verification_status && (
                <span className={`text-xs px-2 py-0.5 rounded-full mt-1 inline-block ${
                  event.verification_status === "verified" ? "bg-emerald-500/20 text-emerald-400" :
                  event.verification_status === "pending" ? "bg-amber-500/20 text-amber-400" :
                  "bg-gray-500/20 text-gray-400"
                }`}>
                  {event.verification_status}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 pt-2 border-t border-violet-500/20">
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              event.status === "active" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
            }`}>
              {event.status}
            </span>
            {event.blocks_company_work && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-400">
                Blocks work
              </span>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-violet-500/20">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="border-violet-500/20 hover:bg-violet-950/30"
            >
              <X className="w-4 h-4 mr-2" />
              Close
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(event)}
              className="border-cyan-500/20 hover:bg-cyan-500/10 text-cyan-400"
            >
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDelete(event)}
              className="border-red-500/20 hover:bg-red-500/10 text-red-400"
            >
              Delete
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
