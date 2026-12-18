"use client";

import * as React from "react";
import { SlidersHorizontal, ArrowUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SearchInput } from "./SearchInput";
import { cn } from "@/lib/utils";

export interface FilterTabOption {
  value: string;
  label: string;
  count?: number;
}

export interface SortOption {
  value: string;
  label: string;
}

export interface FilterToolbarProps {
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  isSearching?: boolean;

  tabs?: FilterTabOption[];
  activeTab?: string;
  onTabChange?: (tab: string) => void;

  sortOptions?: SortOption[];
  activeSort?: string;
  onSortChange?: (sort: string) => void;

  totalCount?: number;
  unitLabel?: string;

  activeFilters?: Array<{ id: string; label: string; onRemove: () => void }>;
  onClearAllFilters?: () => void;

  extraActions?: React.ReactNode;
  className?: string;
}

export function FilterToolbar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Filter records...",
  isSearching = false,

  tabs,
  activeTab,
  onTabChange,

  sortOptions,
  activeSort,
  onSortChange,

  totalCount,
  unitLabel = "items",

  activeFilters = [],
  onClearAllFilters,

  extraActions,
  className,
}: FilterToolbarProps) {
  return (
    <div className={cn("space-y-3.5 mb-6", className)}>
      {/* Top Bar: Tabs / Toggles + Search + Sort + Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        {/* Left: Tab options (scrollable on mobile) */}
        {tabs && tabs.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => onTabChange?.(tab.value)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all whitespace-nowrap cursor-pointer",
                    isActive
                      ? "bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                      : "bg-[#060416]/60 border border-violet-500/15 text-slate-300 hover:text-cyan-200 hover:bg-violet-500/10"
                  )}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === "number" && (
                    <span
                      className={cn(
                        "text-[10px] font-mono px-1.5 py-0.2 rounded-full",
                        isActive
                          ? "bg-cyan-400 text-black font-bold"
                          : "bg-violet-500/20 text-violet-300/80"
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Right: Search, Sort & Actions */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 min-w-0">
          {onSearchChange !== undefined && (
            <div className="flex-1 sm:w-64 min-w-[180px]">
              <SearchInput
                value={searchQuery ?? ""}
                onChange={onSearchChange}
                placeholder={searchPlaceholder}
                isLoading={isSearching}
                className="h-9 text-xs"
              />
            </div>
          )}

          {sortOptions && sortOptions.length > 0 && onSortChange && (
            <div className="w-36 shrink-0">
              <Select value={activeSort} onValueChange={onSortChange}>
                <SelectTrigger className="h-9 border-cyan-500/20 bg-black/50 text-xs text-cyan-100 rounded-xl">
                  <div className="flex items-center gap-1.5 truncate">
                    <ArrowUpDown className="size-3 text-cyan-400 shrink-0" />
                    <SelectValue placeholder="Sort by" />
                  </div>
                </SelectTrigger>
                <SelectContent className="border-cyan-500/25 bg-[#17152e]/95 text-slate-100 backdrop-blur-xl">
                  {sortOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {extraActions}
        </div>
      </div>

      {/* Bottom Bar: Active Filter Chips & Result Counter */}
      {(activeFilters.length > 0 || typeof totalCount === "number") && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-cyan-500/10 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeFilters.length > 0 && (
              <span className="text-[11px] text-violet-300/50 flex items-center gap-1">
                <SlidersHorizontal className="size-3 text-cyan-400" />
                Active filters:
              </span>
            )}
            {activeFilters.map((f) => (
              <Badge
                key={f.id}
                variant="outline"
                className="border-cyan-500/30 bg-cyan-500/10 text-cyan-200 text-[11px] gap-1 pr-1 pl-2.5 py-0.5 rounded-full"
              >
                <span>{f.label}</span>
                <button
                  type="button"
                  onClick={f.onRemove}
                  className="rounded-full p-0.5 hover:bg-cyan-500/20 text-cyan-300 cursor-pointer"
                  aria-label={`Remove filter ${f.label}`}
                >
                  <X className="size-2.5" />
                </button>
              </Badge>
            ))}

            {activeFilters.length > 1 && onClearAllFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearAllFilters}
                className="h-6 px-2 text-[10px] text-cyan-300/70 hover:text-cyan-200 hover:bg-cyan-500/10"
              >
                Clear all
              </Button>
            )}
          </div>

          {typeof totalCount === "number" && (
            <span className="font-mono text-[11px] text-violet-300/50 ml-auto">
              {totalCount} {unitLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
