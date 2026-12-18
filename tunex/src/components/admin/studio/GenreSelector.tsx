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

export const GENRE_OPTIONS = [
  "Pop",
  "Rock",
  "Hip Hop",
  "Rap",
  "R&B",
  "Soul",
  "Jazz",
  "Blues",
  "Classical",
  "Country",
  "Folk",
  "Indie",
  "Alternative",
  "Metal",
  "Punk",
  "Reggae",
  "Ska",
  "Gospel",
  "Latin",
  "Electronic",
  "EDM",
  "House",
  "Deep House",
  "Tech House",
  "Progressive House",
  "Techno",
  "Trance",
  "Dubstep",
  "Drum & Bass",
  "Hardstyle",
  "Chillout",
  "Synthwave",
  "Vaporwave",
  "Electropop",
  "Dancehall",
  "Reggaeton",
  "Bachata",
  "Cumbia",
  "Afrobeats",
  "Amapiano",
  "Highlife",
  "Mandopop",
  "Cantopop",
  "Bhangra",
  "Ghazal",
  "Qawwali",
  "Bhajan",
  "Rabindra",
  "Sangeet",
  "Bollywood",
  "Hindi",
  "Punjabi",
  "Bengali",
  "Tamil",
  "Telugu",
  "English",
  "Lo-fi",
  "Devotional",
  "Cinematic",
  "Other",
] as const;

export interface GenreSelectorProps {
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

export function GenreSelector({
  value,
  customValue,
  onValueChange,
  onCustomValueChange,
  error,
  className = "",
  label = "Genre",
  placeholder = "Select genre",
  customPlaceholder = "Enter custom genre manually...",
}: GenreSelectorProps) {
  const isOther =
    value === "Other" ||
    (Boolean(value) && !(GENRE_OPTIONS as readonly string[]).includes(value)) ||
    Boolean(customValue);

  const handleChange = (newValue: string) => {
    const isNowOther = newValue === "Other";
    if (!isNowOther) {
      onCustomValueChange("");
    }
    onValueChange(newValue);
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (value !== "Other") {
      onValueChange("Other");
    }
    onCustomValueChange(e.target.value);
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
        <SelectContent className="scrollbar-hidden bg-[#111A32] border-[#263451]/40 text-[#B8C4D9] max-h-60">
          {GENRE_OPTIONS.map((g) => (
            <SelectItem
              key={g}
              value={g}
              className="text-[#B8C4D9] focus:bg-[#263451]/30 focus:text-white"
            >
              {g}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {isOther && (
        <div className="space-y-1.5 animate-in fade-in-50 slide-in-from-top-1 duration-200">
          <Input
            value={customValue}
            onChange={handleCustomChange}
            placeholder={customPlaceholder}
            className={`h-12 bg-[#111A32] border-[#263451]/40 text-[#B8C4D9] placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 ${
              error ? "border-red-500/50" : ""
            }`}
          />
          <p className="text-[11px] text-[#F8FAFC]/70">
            Type your custom genre — it will appear live on song preview and details.
          </p>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-400 flex items-center gap-1.5 pt-0.5">
          <AlertCircle className="size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function getDisplayGenre(genre: string, customGenre: string): string {
  if ((genre === "Other" || !genre) && customGenre.trim()) {
    return customGenre.trim();
  }
  return genre;
}
