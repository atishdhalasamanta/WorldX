"use client";

import { useMemo, useCallback } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getDisplayGenre, isCustomGenre, getGenreOptions, getMovieGenreOptions } from "./genre-utils";

export interface GenreSelectorProps {
  value: string;
  onChange: (value: string) => void;
  customGenre?: string;
  onCustomGenreChange?: (value: string) => void;
  label?: string;
  required?: boolean;
  error?: string;
  placeholder?: string;
  isMovieSong?: boolean;
  className?: string;
  disabled?: boolean;
  id?: string;
}

export function GenreSelector({
  value,
  onChange,
  customGenre = "",
  onCustomGenreChange,
  label = "Genre",
  required = false,
  error,
  placeholder = "Select genre",
  isMovieSong = false,
  className = "",
  disabled = false,
  id,
  }: GenreSelectorProps) {
  const genres = useMemo(() => isMovieSong ? getMovieGenreOptions() : getGenreOptions(), [isMovieSong]);
  const showCustomInput = isCustomGenre(value);

  const handleSelectChange = useCallback((newValue: string) => {
    onChange(newValue);
    if (!isCustomGenre(newValue)) {
      onCustomGenreChange?.("");
    }
  }, [onChange, onCustomGenreChange]);

  const handleCustomGenreChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onCustomGenreChange?.(e.target.value);
  }, [onCustomGenreChange]);

  const handleCustomGenreBlur = useCallback(() => {
    if (!customGenre.trim() && value === "Other") {
      onChange(genres[0]);
      onCustomGenreChange?.("");
    }
  }, [customGenre, value, genres, onChange, onCustomGenreChange]);

  const displayGenre = getDisplayGenre(value, customGenre);

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center gap-2">
        <Label htmlFor={id} className="text-sm font-medium text-violet-200/90 w-[100px] shrink-0">
          {label} {required && <span className="text-cyan-400">*</span>}
        </Label>
        <div className="flex-1">
          <Select
            value={value}
            onValueChange={handleSelectChange}
            disabled={disabled}
          >
            <SelectTrigger
              className={`bg-violet-950/40 border text-tx-primary focus:border-cyan-500/50 ${
                error ? "border-cyan-500/50" : "border-violet-500/20"
              }`}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent
              className="bg-[#111A32] border-violet-500/20 text-tx-primary max-h-60"
              position="popper"
            >
              {genres.map((g) => (
                <SelectItem key={g} value={g} className="text-tx-primary">
                  {g}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {error && <p className="mt-1 text-xs text-cyan-400 flex items-center gap-1">{error}</p>}
        </div>
      </div>

      {showCustomInput && (
        <div className="ml-[100px] flex-1">
          <Input
            id={`${id}-custom`}
            type="text"
            value={customGenre}
            onChange={handleCustomGenreChange}
            onBlur={handleCustomGenreBlur}
            placeholder="Type your custom genre..."
            disabled={disabled}
            className={`bg-violet-950/40 border text-tx-metadata placeholder:text-violet-300/50 ${
              error ? "border-cyan-500/50" : "border-violet-500/20"
            }`}
          />
          <p className="mt-1 text-xs text-violet-300/70">
            Custom genre: <span className="text-cyan-300 font-medium">{displayGenre || "—"}</span>
          </p>
        </div>
      )}

      {!showCustomInput && customGenre && (
        <p className="ml-[100px] text-xs text-violet-300/50">
          Custom genre cleared (Genre changed from &#34;Other&#34;)
        </p>
      )}
    </div>
  );
}

export function GenreDisplay({ genre, customGenre }: { genre: string; customGenre?: string }) {
  const display = getDisplayGenre(genre, customGenre);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
      {display}
      {genre === "Other" && customGenre && (
        <span className="ml-1 px-1.5 py-0.5 rounded bg-cyan-500/20 text-[10px] font-normal text-cyan-400">custom</span>
      )}
    </span>
  );
}