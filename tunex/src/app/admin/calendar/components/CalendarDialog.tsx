"use client";

/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { CalendarIcon, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { CompanyCalendarEvent, CalendarEventType } from "@/types";

const EVENT_TYPES: CalendarEventType[] = [
  "Public Holiday",
  "Company Holiday",
  "Festival Holiday",
  "National Holiday",
  "Optional Holiday",
  "Half Day",
  "Company Event",
];

interface CalendarDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  event?: CompanyCalendarEvent | null;
  onSaved?: () => void;
}

export default function CalendarDialog({ open: controlledOpen, onOpenChange, trigger, event, onSaved }: CalendarDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [eventType, setEventType] = useState<CalendarEventType>("Company Holiday");
  const [isFullDay, setIsFullDay] = useState(true);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState("");
  const [blocksCompanyWork, setBlocksCompanyWork] = useState(true);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStartDate("");
    setEndDate("");
    setEventType("Company Holiday");
    setIsFullDay(true);
    setIsRecurring(false);
    setRecurrenceRule("");
    setBlocksCompanyWork(true);
  };

  useEffect(() => {
    if (event) {
      setTitle(event.title || "");
      setDescription(event.description || "");
      setStartDate(event.start_date || "");
      setEndDate(event.end_date || "");
      setEventType(event.event_type || "Company Holiday");
      setIsFullDay(event.is_full_day ?? true);
      setIsRecurring(event.is_recurring ?? false);
      setRecurrenceRule(event.recurrence_rule || "");
      setBlocksCompanyWork(event.blocks_company_work ?? true);
    } else {
      resetForm();
    }
  }, [event]);

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }

    if (!startDate) {
      toast.error("Start date is required");
      return;
    }

    if (endDate && endDate < startDate) {
      toast.error("End date cannot be before start date");
      return;
    }

    setSaving(true);

    try {
      const url = event
        ? "/api/admin/calendar"
        : "/api/admin/calendar";
      const method = event ? "PUT" : "POST";

      const body: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim() || null,
        start_date: startDate,
        end_date: endDate || null,
        event_type: eventType,
        is_full_day: isFullDay,
        is_recurring: isRecurring,
        recurrence_rule: recurrenceRule.trim() || null,
        blocks_company_work: blocksCompanyWork,
      };

      if (event) {
        body.id = event.id;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        credentials: "include",
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        toast.error(result.error || "Failed to save calendar event");
        setSaving(false);
        return;
      }

      toast.success(event ? "Calendar event updated" : "Calendar event created");
      setOpen(false);
      resetForm();
      onSaved?.();
    } catch (error) {
      console.error("Failed to save calendar event:", error);
      toast.error("Failed to save calendar event");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="bg-cyan-600 hover:bg-cyan-700">
            <CalendarIcon className="w-4 h-4 mr-2" />
            Add Holiday
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="bg-[#080d22]/95 border-violet-500/30 text-slate-100 max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl shadow-cyan-950/40 backdrop-blur-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent flex items-center gap-2">
            <CalendarIcon className="size-5 text-cyan-400" />
            {event ? "Edit Holiday / Event" : "Create Holiday / Event"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter holiday or event name"
              className="bg-violet-950/40 border-violet-500/20"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              className="bg-violet-950/40 border-violet-500/20 min-h-[80px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date">Start Date</Label>
              <Input
                id="start_date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-violet-950/40 border-violet-500/20"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_date">End Date</Label>
              <Input
                id="end_date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-violet-950/40 border-violet-500/20"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="event_type">Holiday Type</Label>
            <Select value={eventType} onValueChange={(value) => setEventType(value as CalendarEventType)}>
              <SelectTrigger className="bg-violet-950/40 border-violet-500/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-violet-500/20">
                {EVENT_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-violet-950/40 border border-violet-500/20">
            <div>
              <p className="text-sm font-medium text-tx-primary">Full Day</p>
              <p className="text-xs text-violet-300/70">Mark as full day or half day</p>
            </div>
            <Switch checked={isFullDay} onCheckedChange={setIsFullDay} />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-violet-950/40 border border-violet-500/20">
            <div>
              <p className="text-sm font-medium text-tx-primary">Recurring</p>
              <p className="text-xs text-violet-300/70">Repeat this holiday every year</p>
            </div>
            <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
          </div>

          {isRecurring && (
            <div className="space-y-2">
              <Label htmlFor="recurrence_rule">Recurrence Rule</Label>
              <Input
                id="recurrence_rule"
                value={recurrenceRule}
                onChange={(e) => setRecurrenceRule(e.target.value)}
                placeholder="e.g. yearly, monthly, weekly"
                className="bg-violet-950/40 border-violet-500/20"
              />
            </div>
          )}

          <div className="flex items-center justify-between p-3 rounded-lg bg-violet-950/40 border border-violet-500/20">
            <div>
              <p className="text-sm font-medium text-tx-primary">Blocks Company Work</p>
              <p className="text-xs text-violet-300/70">Prevent work operations on this day</p>
            </div>
            <Switch checked={blocksCompanyWork} onCheckedChange={setBlocksCompanyWork} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              className="border-violet-500/20 hover:bg-violet-950/30"
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-cyan-600 hover:bg-cyan-700">
              {saving ? "Saving..." : "Save Holiday"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
