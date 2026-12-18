"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { Search, ChevronDown, Globe, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import {
  getCountryTimezoneOptions,
  getDetectedTimezone,
  getUtcOffset,
  isValidTimezone,
  getZonedTime,
} from "@/lib/timezone";

export interface TimezoneOption {
  country: string;
  countryCode: string;
  timezone: string;
  label: string;
  utcOffset: string;
}

interface TimezoneSelectProps {
  value: string;
  onValueChange: (value: string) => void;
}

export default function TimezoneSelect({ value, onValueChange }: TimezoneSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const detected = useMemo(() => getDetectedTimezone(), []);

  const options = useMemo(() => getCountryTimezoneOptions(), []);

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return options;

    return options.filter((option) => {
      const searchable = [
        option.country,
        option.countryCode,
        option.timezone,
        option.label,
        option.utcOffset,
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [options, search]);

  const selectedOption = options.find((option) => option.timezone === value);

  const displayLabel = selectedOption
    ? `${selectedOption.country} — ${selectedOption.timezone}`
    : isValidTimezone(value)
      ? `${value} (${getUtcOffset(value)})`
      : "Select timezone";

  // Live preview of current time in the selected / hovered timezone.
  const [hoveredTz, setHoveredTz] = useState<string | null>(null);
  const previewTz = hoveredTz || value;
  const previewZoned = useMemo(() => {
    if (!isValidTimezone(previewTz || "")) return null;
    return getZonedTime(new Date(), previewTz);
  }, [previewTz]);

  const handleSelect = useCallback(
    (timezone: string) => {
      onValueChange(timezone);
      setOpen(false);
      setHoveredTz(null);
    },
    [onValueChange]
  );

  const handleMouseEnter = useCallback((tz: string) => {
    setHoveredTz(tz);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHoveredTz(null);
  }, []);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [open]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between bg-violet-950/40 border-violet-500/20 text-tx-primary hover:bg-violet-950/30"
        >
          <span className="flex items-center gap-2 truncate">
            <Globe className="size-4 shrink-0 text-violet-300/70" />
            <span className="truncate">{displayLabel}</span>
          </span>
          <ChevronDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-[520px] p-0 bg-[#11142a] border-violet-500/20"
        align="start"
      >
        <div className="flex items-center border-b border-violet-500/20 px-3 py-2">
          <Search className="mr-2 size-4 shrink-0 text-violet-300/70" />
          <Input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search country or timezone..."
            className="h-9 border-none bg-transparent text-tx-primary placeholder:text-violet-300/50 focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>

        {/* Live preview of selected/hovered timezone */}
        {previewZoned ? (
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-violet-500/20 bg-violet-950/20">
            <div className="flex items-center gap-2 text-sm text-violet-200">
              <Clock className="size-3.5 text-violet-300/70" />
              <span>Preview: {previewZoned.formatted12} · {previewZoned.dateLong}</span>
            </div>
            <span className="text-xs text-violet-300/70 font-mono">
              {previewZoned.utcOffset}
            </span>
          </div>
        ) : null}

        <ScrollArea className="h-[400px]">
          {filteredOptions.length === 0 && (
            <div className="py-6 text-center text-sm text-violet-300/70">
              No timezone found.
            </div>
          )}

          {filteredOptions.map((option) => {
            const isSelected = value === option.timezone;
            const isDetected = detected === option.timezone;
            const optionZoned = getZonedTime(new Date(), option.timezone);

            return (
              <button
                key={`${option.countryCode}-${option.timezone}`}
                type="button"
                onClick={() => handleSelect(option.timezone)}
                onMouseEnter={() => handleMouseEnter(option.timezone)}
                onMouseLeave={handleMouseLeave}
                className={[
                  "flex w-full items-center justify-between rounded-md px-3 py-2 text-sm transition-colors",
                  isSelected
                    ? "bg-cyan-600/20 text-cyan-300"
                    : "text-tx-primary hover:bg-violet-500/10",
                ].join(" ")}
              >
                <span className="flex flex-col items-start gap-0.5 truncate">
                  <span className="truncate">
                    {option.country} — {option.timezone}
                  </span>
                  <span className="flex items-center gap-2 text-xs text-violet-300/70">
                    <span>{option.utcOffset}</span>
                    <span>·</span>
                    <span className="font-mono">{optionZoned.timeWithSeconds12}</span>
                  </span>
                </span>

                <span className="ml-2 shrink-0 flex items-center gap-2">
                  {isDetected && !isSelected && (
                    <span className="text-[10px] text-violet-300/50">
                      (detected)
                    </span>
                  )}
                  {isSelected && (
                    <span className="text-xs text-cyan-400">✓</span>
                  )}
                </span>
              </button>
            );
          })}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
