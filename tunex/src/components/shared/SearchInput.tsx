"use client";

import * as React from "react";
import { Search, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  isLoading?: boolean;
  shortcutHint?: string;
  containerClassName?: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onChange,
      onClear,
      isLoading = false,
      placeholder = "Search songs, artists, albums...",
      shortcutHint,
      className,
      containerClassName,
      disabled,
      ...props
    },
    ref
  ) => {
    const handleClear = React.useCallback(() => {
      onChange("");
      onClear?.();
    }, [onChange, onClear]);

    return (
      <div
        className={cn(
          "relative flex items-center w-full min-w-[200px]",
          containerClassName
        )}
      >
        <Search
          className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-cyan-400/60 pointer-events-none transition-colors"
          aria-hidden="true"
        />

        <Input
          ref={ref}
          type="search"
          role="searchbox"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            "pl-10 pr-10 h-10 border-cyan-500/20 bg-black/50 text-sm text-cyan-50 placeholder:text-violet-300/40 rounded-xl",
            "focus-visible:border-cyan-400 focus-visible:ring-1 focus-visible:ring-cyan-400 focus-visible:bg-black/80 transition-all",
            className
          )}
          {...props}
        />

        {/* Right loading spinner or clear action or shortcut badge */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-auto">
          {isLoading ? (
            <Loader2 className="size-4 animate-spin text-cyan-400" />
          ) : value ? (
            <button
              type="button"
              onClick={handleClear}
              disabled={disabled}
              aria-label="Clear search query"
              className="rounded-md p-0.5 text-violet-300/50 hover:text-cyan-200 hover:bg-violet-500/20 transition-colors cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          ) : shortcutHint ? (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-cyan-300/70 bg-cyan-500/10 border border-cyan-500/25 rounded select-none">
              {shortcutHint}
            </kbd>
          ) : null}
        </div>
      </div>
    );
  }
);

SearchInput.displayName = "SearchInput";
