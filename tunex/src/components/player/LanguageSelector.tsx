"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { Search, ChevronDown, Check, Globe, X, Clock } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  type LanguageOption,
  normalizeLanguageCode,
  getLanguageOption,
} from "@/lib/lyrics/languages";
import {
  useLanguageCatalog,
  useRecentLanguages,
  recordRecentLanguage,
} from "@/lib/lyrics/useLanguageCatalog";
import { cn } from "@/lib/utils";

export interface LanguageSelectorProps {
  value: string;
  onValueChange: (code: string) => void;
  disabled?: boolean;
  className?: string;
  variant?: "compact" | "default" | "fullscreen";
}

export function LanguageSelector({
  value,
  onValueChange,
  disabled = false,
  className,
  variant = "default",
}: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "Indian" | "Popular" | "World">("all");
  const inputRef = useRef<HTMLInputElement>(null);

  const { languages: allLanguages } = useLanguageCatalog();
  const recentCodes = useRecentLanguages();

  const normalizedCurrent = normalizeLanguageCode(value);
  const currentOption = useMemo(
    () => getLanguageOption(normalizedCurrent, allLanguages),
    [normalizedCurrent, allLanguages]
  );

  // Resolve recently used LanguageOption entries
  const recentLanguages = useMemo(() => {
    const resolved: LanguageOption[] = [];
    for (const code of recentCodes) {
      const opt = getLanguageOption(code, allLanguages);
      if (opt && opt.code !== "original") {
        resolved.push(opt);
      }
    }
    return resolved;
  }, [recentCodes, allLanguages]);

  // Filter languages based on search query and category
  const filteredLanguages = useMemo(() => {
    const q = search.trim().toLowerCase();

    return allLanguages.filter((item) => {
      if (item.code === "original") return false;

      if (activeTab !== "all" && item.region !== activeTab) {
        return false;
      }

      if (!q) return true;

      const searchable = [
        item.label,
        item.nativeName,
        item.code,
        ...(item.aliases || []),
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(q);
    });
  }, [allLanguages, search, activeTab]);

  // Group languages by region when viewing "all" and not searching
  const indianGroup = useMemo(
    () => filteredLanguages.filter((l) => l.region === "Indian"),
    [filteredLanguages]
  );
  const popularGroup = useMemo(
    () => filteredLanguages.filter((l) => l.region === "Popular"),
    [filteredLanguages]
  );
  const worldGroup = useMemo(
    () => filteredLanguages.filter((l) => l.region === "World"),
    [filteredLanguages]
  );

  const handleSelect = useCallback(
    (code: string) => {
      recordRecentLanguage(code);
      onValueChange(code);
      setOpen(false);
      setSearch("");
    },
    [onValueChange]
  );

  // Auto-focus search input when popover opens
  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [open]);

  const displayTitle = currentOption
    ? !currentOption.nativeName || currentOption.label === currentOption.nativeName
      ? currentOption.label
      : `${currentOption.label} (${currentOption.nativeName})`
    : "Select Language";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label="Select lyrics translation language"
          className={cn(
            "group relative inline-flex items-center justify-between gap-2 rounded-xl border transition-all select-none outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 disabled:pointer-events-none disabled:opacity-50",
            variant === "compact"
              ? "h-7 px-2.5 text-[11px] font-semibold border-cyan-500/30 bg-[#080b1a]/90 text-cyan-100 hover:border-cyan-400/60 hover:bg-indigo-950/60"
              : variant === "fullscreen"
                ? "h-9 px-3.5 text-xs font-bold border-cyan-400/35 bg-[#070a18]/85 text-cyan-100 hover:border-indigo-400/70 hover:bg-indigo-950/60 shadow-[0_0_15px_rgba(6,182,212,0.18)]"
                : "h-8 px-3 text-xs font-semibold border-cyan-500/30 bg-[#070a18]/90 text-cyan-100 hover:border-cyan-400/55 hover:bg-indigo-950/50",
            className
          )}
        >
          <div className="flex items-center gap-1.5 truncate">
            <Globe className="size-3.5 text-cyan-400 shrink-0 group-hover:rotate-45 transition-transform duration-300" />
            <span className="truncate">{displayTitle}</span>
            {currentOption && (
              <span className="hidden sm:inline-block font-mono text-[9px] uppercase px-1 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                {currentOption.code}
              </span>
            )}
          </div>
          <ChevronDown className="size-3.5 text-cyan-400/60 shrink-0 group-hover:text-cyan-200 transition-colors" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[330px] sm:w-[380px] p-0 rounded-2xl border border-cyan-500/30 bg-[#060916]/98 text-tx-primary shadow-[0_20px_50px_rgba(2,6,23,0.95),0_0_30px_rgba(99,102,241,0.2)] backdrop-blur-2xl z-[350] overflow-hidden"
      >
        {/* Header with Search */}
        <div className="p-3 border-b border-cyan-500/20 bg-gradient-to-b from-indigo-950/35 to-black/50 space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-cyan-400/70" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${allLanguages.length}+ languages, scripts, or codes...`}
              className="w-full h-8 pl-8 pr-7 rounded-xl border border-cyan-500/30 bg-[#0b1024]/90 text-xs text-cyan-50 placeholder:text-cyan-400/40 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-indigo-400/50 transition"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear language search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-cyan-400/60 hover:text-tx-hover"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 pt-0.5 flex-wrap">
            {[
              { id: "all", label: `All (${allLanguages.length})` },
              { id: "Indian", label: "Indian" },
              { id: "Popular", label: "Popular" },
              { id: "World", label: "World" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={cn(
                  "px-2 py-0.5 rounded-lg text-[10px] font-bold transition",
                  activeTab === tab.id
                    ? "bg-gradient-to-r from-cyan-500/25 to-indigo-500/30 text-cyan-200 border border-cyan-400/40 shadow-[0_0_8px_rgba(6,182,212,0.25)]"
                    : "text-cyan-400/60 hover:text-cyan-100 hover:bg-indigo-950/40"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable List */}
        <ScrollArea className="h-[300px] p-2">
          {filteredLanguages.length === 0 ? (
            <div className="py-10 text-center text-xs text-cyan-400/60">
              No matching languages found for &ldquo;{search}&rdquo;
            </div>
          ) : (
            <div className="space-y-3">
              {/* If user is searching or viewing a single tab, show flat list */}
              {search.trim() || activeTab !== "all" ? (
                <div className="space-y-1">
                  {filteredLanguages.map((lang) => (
                    <LanguageItem
                      key={lang.code}
                      lang={lang}
                      isSelected={normalizedCurrent.toLowerCase() === lang.code.toLowerCase()}
                      onSelect={handleSelect}
                    />
                  ))}
                </div>
              ) : (
                /* Categorized view with Recently Used at top */
                <>
                  {recentLanguages.length > 0 && (
                    <div className="space-y-1 pb-2 border-b border-indigo-500/20">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-indigo-300/90 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Clock className="size-3 text-cyan-400" />
                          Recently Used
                        </span>
                        <span className="text-[9px] font-mono opacity-60">{recentLanguages.length}</span>
                      </div>
                      {recentLanguages.map((lang) => (
                        <LanguageItem
                          key={`recent-${lang.code}`}
                          lang={lang}
                          isSelected={normalizedCurrent.toLowerCase() === lang.code.toLowerCase()}
                          onSelect={handleSelect}
                        />
                      ))}
                    </div>
                  )}

                  {popularGroup.length > 0 && (
                    <div className="space-y-1">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300/85 flex items-center justify-between">
                        <span>Popular Global</span>
                        <span className="text-[9px] font-mono opacity-60">{popularGroup.length}</span>
                      </div>
                      {popularGroup.map((lang) => (
                        <LanguageItem
                          key={lang.code}
                          lang={lang}
                          isSelected={normalizedCurrent.toLowerCase() === lang.code.toLowerCase()}
                          onSelect={handleSelect}
                        />
                      ))}
                    </div>
                  )}

                  {indianGroup.length > 0 && (
                    <div className="space-y-1 pt-1 border-t border-cyan-500/15">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-indigo-300/90 flex items-center justify-between">
                        <span>Indian Languages (ଓଡ଼ିଆ, हिन्दी, বাংলা...)</span>
                        <span className="text-[9px] font-mono opacity-60">{indianGroup.length}</span>
                      </div>
                      {indianGroup.map((lang) => (
                        <LanguageItem
                          key={lang.code}
                          lang={lang}
                          isSelected={normalizedCurrent.toLowerCase() === lang.code.toLowerCase()}
                          onSelect={handleSelect}
                        />
                      ))}
                    </div>
                  )}

                  {worldGroup.length > 0 && (
                    <div className="space-y-1 pt-1 border-t border-cyan-500/15">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-400/80 flex items-center justify-between">
                        <span>All World Languages</span>
                        <span className="text-[9px] font-mono opacity-60">{worldGroup.length}</span>
                      </div>
                      {worldGroup.map((lang) => (
                        <LanguageItem
                          key={lang.code}
                          lang={lang}
                          isSelected={normalizedCurrent.toLowerCase() === lang.code.toLowerCase()}
                          onSelect={handleSelect}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

function LanguageItem({
  lang,
  isSelected,
  onSelect,
}: {
  lang: LanguageOption;
  isSelected: boolean;
  onSelect: (code: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(lang.code)}
      className={cn(
        "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs transition-colors",
        isSelected
          ? "bg-gradient-to-r from-cyan-500/25 to-indigo-500/30 text-tx-primary font-bold border border-cyan-400/45 shadow-[0_0_12px_rgba(6,182,212,0.22)]"
          : "text-cyan-100 hover:bg-indigo-950/45 hover:text-tx-hover"
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="font-semibold text-tx-primary truncate">{lang.label}</span>
        {lang.nativeName && lang.nativeName !== lang.label && (
          <span className="text-[11px] text-cyan-300/85 font-medium truncate">
            {lang.nativeName}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/45 text-indigo-300/85 border border-indigo-500/25">
          {lang.code}
        </span>
        {isSelected && <Check className="size-3.5 text-cyan-300 stroke-[3]" />}
      </div>
    </button>
  );
}
