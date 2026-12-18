"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const MOOD_OPTIONS = [
  "Happy",
  "Chill",
  "Focus",
  "Workout",
  "Romantic",
  "Party",
  "Sad",
  "Travel",
  "Devotional",
  "Energetic",
  "Calm",
  "Melancholy",
  "Motivational",
  "Other",
] as const;

export interface MoodSelectorProps {
  value: string;
  customValue: string;
  onValueChange: (value: string) => void;
  onCustomValueChange: (value: string) => void;
  error?: string;
  className?: string;
  label?: string;
  placeholder?: string;
  customPlaceholder?: string;
}

export function MoodSelector({
  value,
  customValue,
  onValueChange,
  onCustomValueChange,
  error,
  className = "",
  label = "Mood (Discovery)",
  placeholder = "Select mood",
  customPlaceholder = "Enter custom mood manually...",
}: MoodSelectorProps) {
  const isOther =
    value === "Other" ||
    (Boolean(value) && !(MOOD_OPTIONS as readonly string[]).includes(value));

  const handleChange = (newValue: string) => {
    const isNowOther = newValue === "Other";
    if (!isNowOther) {
      onCustomValueChange("");
    }
    onValueChange(newValue);
  };

  const displayValue = isOther ? "Other" : value;

  return (
    <div className={`space-y-2 ${className}`}>
      {label && <Label className="block text-sm font-medium text-[#8B5CF6]">{label}</Label>}
      <Select value={displayValue} onValueChange={handleChange}>
        <SelectTrigger
          className={`h-12 border bg-[#111A32] text-[#B8C4D9] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 ${
            error ? "border-red-500/50" : "border-[#263451]/40"
          }`}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="scrollbar-hidden bg-[#111A32] border-[#263451]/40 text-[#B8C4D9]">
          {MOOD_OPTIONS.map((m) => (
            <SelectItem
              key={m}
              value={m}
              className="text-[#B8C4D9] focus:bg-[#263451]/30 focus:text-white"
            >
              {m}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {isOther && (
        <div className="space-y-1.5 animate-in fade-in-50 slide-in-from-top-1 duration-200">
          <Input
            value={customValue}
            onChange={(e) => onCustomValueChange(e.target.value)}
            placeholder={customPlaceholder}
            className={`h-12 bg-[#111A32] border-[#263451]/40 text-[#B8C4D9] placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 ${
              error ? "border-red-500/50" : ""
            }`}
          />
          <p className="text-[11px] text-[#F8FAFC]/70">
            Type your custom mood — it will appear live on song preview and discovery.
          </p>
        </div>
      )}

      {error && (
        <Alert variant="destructive" className="border-red-500/30 bg-red-500/5 py-2">
          <AlertCircle className="size-3.5 shrink-0" />
          <AlertDescription className="text-xs text-red-400">{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

export function getDisplayMood(mood: string, customMood: string): string {
  if (mood === "Other" && customMood.trim()) {
    return customMood.trim();
  }
  return mood;
}

