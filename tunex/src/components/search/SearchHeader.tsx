"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  Loader2,
  AlertCircle,
  Clock,

  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import { cn } from "@/lib/utils";
import {
  getSearchSuggestions,
  type SearchSuggestionsResult,
} from "@/app/actions/search";

interface SearchHeaderProps {
  query: string;
  type?: string;
  language?: string;
  genre?: string;
  total: number;
  loading: boolean;
  error: string | null;
  onQueryChange: (next: string) => void;
  onTypeChange: (next: string | undefined) => void;
  onLanguageChange?: (next: string | undefined) => void;
  onGenreChange?: (next: string | undefined) => void;
}

const TYPE_FILTERS: { key: string | undefined; label: string }[] = [
  { key: undefined, label: "All Frequencies" },
  { key: "song", label: "Songs" },
  { key: "artist", label: "Artists" },
  { key: "album", label: "Albums" },
  { key: "playlist", label: "Playlists" },
];

const LANGUAGE_FILTERS = [
  "All",
  "Hindi",
  "English",
  "Punjabi",
  "Bengali",
  "Odia",
  "Tamil",
  "Telugu",
];

const GENRE_FILTERS = [
  "All",
  "Pop",
  "Rock",
  "EDM",
  "Devotional",
  "Romantic",
  "Chill",
  "Focus",
];

const RECENT_SEARCHES_KEY = "tunex_recent_searches";

export function SearchHeader({
  query,
  type,
  language,
  genre,
  total,
  loading,
  error,
  onQueryChange,
  onTypeChange,
  onLanguageChange,
  onGenreChange,
}: SearchHeaderProps) {
  const [value, setValue] = useState(query);
  const [isFocused, setIsFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<SearchSuggestionsResult>({
    suggestions: [],
    songs: [],
    artists: [],
  });
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load recent searches from localStorage
  /* eslint-disable react-hooks/set-state-in-effect -- Initial localStorage load on mount */
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) {
        setRecentSearches(JSON.parse(stored).slice(0, 8));
      }
      void fetch("/api/search/history?limit=8", { credentials: "include" })
        .then((res) => (res.ok ? res.json() : []))
        .then((rows: Array<{ query?: string }>) => {
          if (!Array.isArray(rows) || rows.length === 0) return;
          const terms = Array.from(
            new Set(rows.map((r) => String(r.query || "").trim()).filter(Boolean))
          ).slice(0, 8);
          if (terms.length > 0) {
            setRecentSearches(terms);
            localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(terms));
          }
        })
        .catch(() => {});
    } catch {
      // Ignore localStorage errors
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* eslint-disable react-hooks/set-state-in-effect -- Sync external query prop to local state */
  useEffect(() => {
    setValue(query);
  }, [query]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Save to recent searches
  const saveRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    try {
      setRecentSearches((prev) => {
        const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
        return next;
      });
    } catch {
      // Ignore
    }
  }, []);

  const clearRecentSearches = useCallback(() => {
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
      setRecentSearches([]);
      void fetch("/api/search/history", { method: "DELETE", credentials: "include" }).catch(() => {});
    } catch {
      // Ignore
    }
  }, []);

  const commit = useCallback(
    (next: string) => {
      const clean = next.trim();
      onQueryChange(clean);
      if (clean) {
        saveRecentSearch(clean);
      }
      setIsFocused(false);
    },
    [onQueryChange, saveRecentSearch]
  );

  // Debounced live suggestions
  /* eslint-disable react-hooks/set-state-in-effect -- Suggestions derived from search value */
  useEffect(() => {
    if (!value || value.trim().length < 2) {
      setSuggestions({ suggestions: [], songs: [], artists: [] });
      setIsSuggesting(false);
      return;
    }

    let cancelled = false;
    setIsSuggesting(true);
    const timer = setTimeout(async () => {
      try {
        const res = await getSearchSuggestions(value);
        if (!cancelled) {
          setSuggestions(res);
        }
      } catch {
        if (!cancelled) {
          setSuggestions({ suggestions: [], songs: [], artists: [] });
        }
      } finally {
        if (!cancelled) setIsSuggesting(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value]);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* eslint-disable react-hooks/set-state-in-effect -- Reset suggestions when value is too short */
  useEffect(() => {
    if (!value || value.trim().length < 2) {
      setSuggestions({ suggestions: [], songs: [], artists: [] });
      setIsSuggesting(false);
      return;
    }
  }, [value]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const hasSuggestions =
    suggestions.suggestions.length > 0 ||
    suggestions.songs.length > 0 ||
    suggestions.artists.length > 0;

  return (
    <div className="relative border-b border-cyan-500/15 bg-gradient-to-b from-[#060a1a]/80 via-[#030611]/60 to-transparent pt-12 pb-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Main Search Bar */}
          <div className="relative">
            <div className="relative flex items-center">
              <Search className="absolute left-4.5 size-5 text-cyan-400 pointer-events-none" />
              <input
                ref={inputRef}
                type="search"
                value={value}
                onFocus={() => setIsFocused(true)}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commit(value);
                  } else if (e.key === "Escape") {
                    setValue("");
                    commit("");
                    setIsFocused(false);
                  }
                }}
                placeholder="Search songs, artists, albums, playlists, genres..."
                aria-label="Search TuneX"
                autoComplete="off"
                spellCheck={false}
                className="w-full pl-12 pr-28 py-3.5 sm:py-4 bg-[#050816]/90 backdrop-blur-xl border border-cyan-500/30 rounded-2xl text-cyan-50 text-sm sm:text-base placeholder:text-cyan-300/40 shadow-[0_0_25px_rgba(6,182,212,0.12)] focus:outline-none focus:border-cyan-400 focus:shadow-[0_0_35px_rgba(6,182,212,0.25)] transition-all"
              />

              <div className="absolute right-3.5 flex items-center gap-1.5">
                {isSuggesting && (
                  <Loader2 className="size-4 animate-spin text-cyan-400/70" />
                )}
                {value && (
                  <button
                    type="button"
                    onClick={() => {
                      setValue("");
                      commit("");
                      inputRef.current?.focus();
                    }}
                    className="p-1 rounded-lg text-cyan-300/60 hover:text-tx-hover hover:bg-white/5 transition-colors"
                    aria-label="Clear search"
                  >
                    <X className="size-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowFilters((prev) => !prev)}
                  className={cn(
                    "p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-all",
                    showFilters || language || genre
                      ? "border-cyan-400 bg-cyan-500/20 text-cyan-300"
                      : "border-white/10 text-cyan-200/60 hover:text-tx-hover"
                  )}
                  title="Toggle Advanced Filters"
                >
                  <SlidersHorizontal className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Suggestions & Recent Searches Floating Dropdown */}
            <AnimatePresence>
              {isFocused && (hasSuggestions || (recentSearches.length > 0 && !value.trim())) && (
                <motion.div
                  ref={dropdownRef}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl border border-cyan-500/25 bg-[#050816]/95 backdrop-blur-2xl p-4 shadow-2xl text-cyan-50 overflow-hidden"
                >
                  {/* Recent Searches */}
                  {!value.trim() && recentSearches.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300/70 flex items-center gap-1.5">
                          <Clock className="size-3.5 text-cyan-400" />
                          <span>Recent Searches</span>
                        </span>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            clearRecentSearches();
                          }}
                          className="text-[11px] text-cyan-400/70 hover:text-cyan-200 flex items-center gap-1"
                        >
                          <RotateCcw className="size-3" />
                          <span>Clear</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setValue(term);
                              commit(term);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-500/20 text-xs text-cyan-200 hover:border-cyan-400 hover:text-tx-hover transition-all"
                          >
                            <Clock className="size-3 text-cyan-400/60" />
                            <span>{term}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Live Suggestions */}
                  {value.trim().length >= 2 && hasSuggestions && (
                    <div className="space-y-3">
                      {suggestions.suggestions.length > 0 && (
                        <div>
                          <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300/60 mb-2">
                            Autocomplete Suggestions
                          </p>
                          <div className="space-y-1">
                            {suggestions.suggestions.map((sugg) => (
                              <button
                                key={sugg}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setValue(sugg);
                                  commit(sugg);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs text-cyan-100 hover:bg-cyan-500/10 hover:text-cyan-300 transition-colors"
                              >
                                <Search className="size-3.5 text-cyan-400/60" />
                                <span>{sugg}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {suggestions.songs.length > 0 && (
                        <div className="pt-2 border-t border-cyan-500/10">
                          <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300/60 mb-2">
                            Top Track Matches
                          </p>
                          <div className="space-y-1">
                            {suggestions.songs.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setValue(s.title);
                                  commit(s.title);
                                }}
                                className="w-full flex items-center gap-3 px-3 py-1.5 rounded-xl text-left hover:bg-cyan-500/10 transition-colors"
                              >
                                <div className="relative size-8 rounded-lg overflow-hidden bg-black/40 shrink-0">
                                  <SafeImage
                                    src={s.cover_url || "/images/default-album.png"}
                                    alt={s.title}
                                    fill
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-tx-heading truncate">{s.title}</p>
                                  <p className="text-[11px] text-cyan-300/60 truncate">{s.artist}</p>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Type Filters */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hidden pb-1">
            {TYPE_FILTERS.map((f) => (
              <button
                key={f.key ?? "all"}
                type="button"
                onClick={() => onTypeChange(f.key)}
                className={cn(
                  "px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all",
                  type === f.key || (!type && !f.key)
                    ? "bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                    : "bg-[#060a1a]/60 border border-cyan-500/15 text-cyan-200/70 hover:border-cyan-400/40 hover:text-tx-hover"
                )}
              >
                {f.label}
              </button>
            ))}
            {loading && <Loader2 className="size-4 animate-spin text-cyan-400 ml-2" />}
            {error && (
              <span className="ml-2 inline-flex items-center gap-1 text-xs text-red-400">
                <AlertCircle className="size-3.5" /> {error}
              </span>
            )}
          </div>

          {/* Advanced Filters: Language & Genre (Collapsible) */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden pt-3 border-t border-cyan-500/10 space-y-3"
              >
                {/* Language Filters */}
                {onLanguageChange && (
                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300/60 mb-1.5">
                      Language:
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {LANGUAGE_FILTERS.map((lang) => {
                        const isSelected =
                          lang === "All" ? !language || language === "all" : language === lang;
                        return (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => onLanguageChange(lang === "All" ? undefined : lang)}
                            className={cn(
                              "px-2.5 py-1 rounded-lg text-xs font-medium transition-all",
                              isSelected
                                ? "bg-violet-600 text-tx-primary border border-violet-400"
                                : "bg-black/30 border border-white/5 text-tx-muted hover:text-tx-hover hover:border-white/20"
                            )}
                          >
                            {lang}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Genre Filters */}
                {onGenreChange && (
                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300/60 mb-1.5">
                      Genre:
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {GENRE_FILTERS.map((g) => {
                        const isSelected =
                          g === "All" ? !genre || genre === "all" : genre === g;
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => onGenreChange(g === "All" ? undefined : g)}
                            className={cn(
                              "px-2.5 py-1 rounded-lg text-xs font-medium transition-all",
                              isSelected
                                ? "bg-cyan-500 text-black font-semibold border border-cyan-300"
                                : "bg-black/30 border border-white/5 text-tx-muted hover:text-tx-hover hover:border-white/20"
                            )}
                          >
                            {g}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Results Summary */}
          {query && (
            <div className="flex items-center justify-between text-xs text-cyan-300/60 pt-2">
              <p>
                {loading ? "Searching frequencies…" : `${total} results for “${query}”`}
              </p>
              <Link href="/" className="hover:text-cyan-200 transition-colors">
                ← Back to home
              </Link>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

