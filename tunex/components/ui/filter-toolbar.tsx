"use client";

import * as React from "react";
import { Search, X, SlidersHorizontal, ArrowUpDown, LayoutGrid, List, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterCategory {
  id: string;
  label: string;
  options: FilterOption[];
}

export interface FilterToolbarProps {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
  filterCategories?: FilterCategory[];
  selectedFilters?: Record<string, string[]>;
  onFilterChange?: (categoryId: string, selectedValues: string[]) => void;
  sortOptions?: FilterOption[];
  selectedSort?: string;
  onSortChange?: (sort: string) => void;
  viewMode?: "grid" | "list";
  onViewModeChange?: (mode: "grid" | "list") => void;
  onResetAll?: () => void;
  totalCount?: number;
  className?: string;
}

export function FilterToolbar({
  searchQuery = "",
  onSearchChange,
  searchPlaceholder = "Search catalogue...",
  filterCategories = [],
  selectedFilters = {},
  onFilterChange,
  sortOptions = [],
  selectedSort,
  onSortChange,
  viewMode,
  onViewModeChange,
  onResetAll,
  totalCount,
  className,
}: FilterToolbarProps) {
  const activeFilterCount = Object.values(selectedFilters).reduce(
    (acc, arr) => acc + (arr?.length || 0),
    0
  );

  const hasActiveFilters = Boolean(searchQuery || activeFilterCount > 0);

  return (
    <div className={cn("w-full space-y-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Search Input */}
        {onSearchChange && (
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-cyan-400" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-10 pl-9 pr-9 rounded-xl border-violet-500/25 bg-[#11142a]/80 text-[#f8fafc] placeholder:text-violet-300/50 focus-visible:border-cyan-400 focus-visible:ring-cyan-500/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-violet-300/60 hover:text-[#f8fafc] transition-colors"
                aria-label="Clear search"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Action Controls: Filter Dropdowns, Sort, View Mode, Clear */}
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          {/* Category Dropdowns */}
          {filterCategories.map((cat) => {
            const currentSelected = selectedFilters[cat.id] || [];
            return (
              <DropdownMenu key={cat.id}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className={cn(
                      "h-10 rounded-xl border-violet-500/25 bg-[#11142a]/80 px-3 text-xs font-semibold text-[#c4b5fd] hover:text-[#f8fafc] hover:border-cyan-400/50",
                      currentSelected.length > 0 && "border-cyan-500/50 text-cyan-300 bg-cyan-500/10 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                    )}
                  >
                    <SlidersHorizontal className="size-3.5 mr-1.5" />
                    <span>{cat.label}</span>
                    {currentSelected.length > 0 && (
                      <span className="ml-1.5 grid size-4 place-items-center rounded-full bg-cyan-500 text-[9px] font-bold text-black">
                        {currentSelected.length}
                      </span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-48 rounded-xl border border-violet-500/25 bg-[#17152e]/98 p-1.5 text-xs text-[#f8fafc] shadow-2xl backdrop-blur-2xl"
                >
                  <DropdownMenuLabel className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider px-2 py-1">
                    {cat.label}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-violet-500/20" />
                  {cat.options.map((opt) => {
                    const isChecked = currentSelected.includes(opt.value);
                    return (
                      <DropdownMenuCheckboxItem
                        key={opt.value}
                        checked={isChecked}
                        onCheckedChange={(checked) => {
                          if (!onFilterChange) return;
                          const next = checked
                            ? [...currentSelected, opt.value]
                            : currentSelected.filter((v) => v !== opt.value);
                          onFilterChange(cat.id, next);
                        }}
                        className="rounded-lg cursor-pointer hover:bg-violet-500/20"
                      >
                        {opt.label}
                      </DropdownMenuCheckboxItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            );
          })}

          {/* Sort Selector */}
          {sortOptions.length > 0 && onSortChange && (
            <Select value={selectedSort} onValueChange={onSortChange}>
              <SelectTrigger className="h-10 w-[140px] rounded-xl border-violet-500/25 bg-[#11142a]/80 text-xs text-[#c4b5fd]">
                <ArrowUpDown className="size-3.5 mr-1 text-cyan-400" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border border-violet-500/25 bg-[#17152e]/98 text-xs text-[#f8fafc]">
                {sortOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="cursor-pointer">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* View Mode Switcher */}
          {viewMode && onViewModeChange && (
            <div className="flex items-center rounded-xl border border-violet-500/25 bg-[#11142a]/80 p-0.5">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onViewModeChange("grid")}
                className={cn(
                  "size-8 rounded-lg",
                  viewMode === "grid" ? "bg-cyan-500/20 text-cyan-300" : "text-violet-400 hover:text-white"
                )}
                aria-label="Grid view"
              >
                <LayoutGrid className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onViewModeChange("list")}
                className={cn(
                  "size-8 rounded-lg",
                  viewMode === "list" ? "bg-cyan-500/20 text-cyan-300" : "text-violet-400 hover:text-white"
                )}
                aria-label="List view"
              >
                <List className="size-4" />
              </Button>
            </div>
          )}

          {/* Reset All */}
          {hasActiveFilters && onResetAll && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetAll}
              className="h-10 rounded-xl px-2.5 text-xs text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
            >
              <RotateCcw className="size-3.5 mr-1" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Active Filter Badges */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {totalCount !== undefined && (
            <span className="font-mono text-xs text-cyan-300/80 mr-2">
              {totalCount} {totalCount === 1 ? "result" : "results"}
            </span>
          )}

          {searchQuery && (
            <Badge
              variant="secondary"
              className="gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-xs px-2.5 py-1"
            >
              <span>Query: &quot;{searchQuery}&quot;</span>
              <button
                type="button"
                onClick={() => onSearchChange?.("")}
                className="hover:text-white"
              >
                <X className="size-3" />
              </button>
            </Badge>
          )}

          {filterCategories.flatMap((cat) => {
            const vals = selectedFilters[cat.id] || [];
            return vals.map((v) => {
              const opt = cat.options.find((o) => o.value === v);
              return (
                <Badge
                  key={cat.id + v}
                  variant="secondary"
                  className="gap-1 rounded-lg border border-violet-500/30 bg-violet-500/15 text-[#c4b5fd] text-xs px-2.5 py-1"
                >
                  <span>{cat.label}: {opt?.label || v}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!onFilterChange) return;
                      onFilterChange(
                        cat.id,
                        vals.filter((item) => item !== v)
                      );
                    }}
                    className="hover:text-white"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              );
            });
          })}
        </div>
      )}
    </div>
  );
}
