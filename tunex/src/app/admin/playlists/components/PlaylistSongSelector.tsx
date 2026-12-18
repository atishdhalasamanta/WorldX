"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, Reorder, useDragControls } from "framer-motion";
import {
  AlertCircle,
  ArrowDownAZ,
  Check,
  ChevronDown,
  ChevronUp,
  GripVertical,
  ListChecks,
  Loader2,
  Music2,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { getSongs } from "../../actions/songs";
import { cn, formatDuration } from "@/lib/utils";

export interface StudioSong {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  cover_url?: string | null;
  duration?: number | null;
  plays?: number | null;
  created_at?: string | null;
}

interface PlaylistSongSelectorProps {
  selected: StudioSong[];
  onChange: (songs: StudioSong[]) => void;
  maxSongs: number;
  genreOptions: string[];
  languageOptions: string[];
  error?: string;
  disabled?: boolean;
}

type SortMode = "manual" | "newest" | "plays" | "alpha";

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "manual", label: "Manual" },
  { value: "newest", label: "Newest" },
  { value: "plays", label: "Most played" },
  { value: "alpha", label: "A–Z" },
];

function Cover({ url, size = 40 }: { url?: string | null; size?: number }) {
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-md border border-violet-500/15 bg-violet-950/50"
      style={{ width: size, height: size }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center">
          <Music2 className="size-4 text-violet-300/40" />
        </div>
      )}
    </div>
  );
}

const chipClass =
  "h-9 rounded-lg border border-violet-500/20 bg-violet-950/30 px-2.5 text-xs text-tx-primary outline-none transition-colors focus-visible:border-cyan-400/60 focus-visible:ring-2 focus-visible:ring-cyan-400/20";

export function PlaylistSongSelector({
  selected,
  onChange,
  maxSongs,
  genreOptions,
  languageOptions,
  error,
  disabled,
}: PlaylistSongSelectorProps) {
  const [query, setQuery] = useState("");
  const [album, setAlbum] = useState("");
  const [genre, setGenre] = useState("");
  const [language, setLanguage] = useState("");
  const [results, setResults] = useState<StudioSong[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [sortMode, setSortMode] = useState<SortMode>("manual");

  const selectedIds = useMemo(() => new Set(selected.map((s) => s.id)), [selected]);
  const totalDuration = useMemo(
    () => selected.reduce((sum, s) => sum + (s.duration || 0), 0),
    [selected]
  );
  const atLimit = selected.length >= maxSongs;

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await getSongs(
          {
            search: query.trim() || undefined,
            album: album.trim() || undefined,
            genre: genre || undefined,
            language: language || undefined,
            status: "active",
          },
          { page: 1, pageSize: 40 }
        );
        if (cancelled) return;
        setResults(
          (res.songs || []).map((s) => ({
            id: s.id,
            title: s.title,
            artist: s.artist,
            album: s.album ?? null,
            cover_url: s.cover_url ?? s.thumbnail ?? null,
            duration: s.duration ?? null,
            plays: s.plays ?? null,
            created_at: s.created_at ?? null,
          }))
        );
      } catch {
        if (!cancelled) {
          setResults([]);
          setLoadError("Couldn't load songs. Check your connection and retry.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, album, genre, language, retryTick]);

  function toggle(song: StudioSong) {
    if (disabled) return;
    if (selectedIds.has(song.id)) {
      onChange(selected.filter((s) => s.id !== song.id));
    } else if (!atLimit) {
      onChange([...selected, song]);
    }
  }

  function selectAllVisible() {
    const room = maxSongs - selected.length;
    const toAdd = results.filter((s) => !selectedIds.has(s.id)).slice(0, Math.max(room, 0));
    if (toAdd.length) onChange([...selected, ...toAdd]);
  }

  function applySort(mode: SortMode) {
    setSortMode(mode);
    if (mode === "manual") return;
    const next = [...selected];
    if (mode === "alpha") next.sort((a, b) => a.title.localeCompare(b.title));
    if (mode === "newest") next.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
    if (mode === "plays") next.sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0));
    onChange(next);
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= selected.length) return;
    const next = [...selected];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setSortMode("manual");
    onChange(next);
  }

  const visibleUnselected = results.filter((s) => !selectedIds.has(s.id)).length;

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/40" />
          <input
            aria-label="Search songs or artists"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search songs or artists"
            disabled={disabled}
            className={cn(chipClass, "h-10 w-full pl-9 text-sm placeholder:text-violet-300/40")}
          />
          {loading && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-cyan-300/70" />}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            aria-label="Filter by album"
            value={album}
            onChange={(e) => setAlbum(e.target.value)}
            placeholder="Album"
            disabled={disabled}
            className={cn(chipClass, "placeholder:text-violet-300/40")}
          />
          <select
            aria-label="Filter by genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            disabled={disabled}
            className={cn(chipClass, "[&>option]:bg-[#0c0318]")}
          >
            <option value="">All genres</option>
            {genreOptions.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={disabled}
            className={cn(chipClass, "[&>option]:bg-[#0c0318]")}
          >
            <option value="">All languages</option>
            {languageOptions.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-violet-300/60" aria-live="polite">
          {results.length} result{results.length === 1 ? "" : "s"}
          {atLimit && <span className="ml-2 text-amber-300/80">Limit of {maxSongs} reached</span>}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={selectAllVisible}
            disabled={disabled || visibleUnselected === 0 || atLimit}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-500/20 bg-violet-950/30 px-2.5 text-xs text-tx-primary transition-colors hover:bg-violet-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ListChecks className="size-3.5" />
            Select all visible
          </button>
          <button
            type="button"
            onClick={() => onChange([])}
            disabled={disabled || selected.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-500/20 bg-violet-950/30 px-2.5 text-xs text-tx-primary transition-colors hover:bg-violet-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="size-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Results */}
      <div
        role="group"
        aria-label="Song search results"
        className="max-h-[22rem] overflow-y-auto overscroll-contain rounded-xl border border-violet-500/15 bg-violet-950/20 p-1.5"
      >
        {loadError ? (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
            <AlertCircle className="size-5 text-rose-300" />
            <p className="text-xs text-violet-200/80">{loadError}</p>
            <button
              type="button"
              onClick={() => setRetryTick((t) => t + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/25 px-3 py-1.5 text-xs text-tx-primary hover:bg-violet-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
            >
              <RotateCcw className="size-3.5" /> Retry
            </button>
          </div>
        ) : results.length === 0 && !loading ? (
          <p className="px-4 py-8 text-center text-xs text-violet-300/50">No songs match these filters.</p>
        ) : (
          <ul className="space-y-0.5">
            {results.map((song) => {
              const isSelected = selectedIds.has(song.id);
              const blocked = !isSelected && atLimit;
              return (
                <li key={song.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    disabled={disabled || blocked}
                    onClick={() => toggle(song)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50",
                      isSelected ? "bg-cyan-400/10" : "hover:bg-violet-500/10",
                      blocked && "cursor-not-allowed opacity-40"
                    )}
                  >
                    <Cover url={song.cover_url} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-tx-heading">{song.title}</span>
                      <span className="block truncate text-xs text-violet-300/60">
                        {song.artist}
                        {song.album ? ` · ${song.album}` : ""}
                      </span>
                    </span>
                    <span className="hidden text-xs tabular-nums text-violet-300/50 sm:block">
                      {formatDuration(song.duration)}
                    </span>
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                        isSelected
                          ? "border-cyan-300 bg-cyan-300 text-[#111A32]"
                          : "border-violet-400/30 text-transparent"
                      )}
                    >
                      <Check className="size-3" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Selected */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-medium text-tx-heading" aria-live="polite">
            {selected.length} song{selected.length === 1 ? "" : "s"} selected
            <span className="ml-2 text-xs font-normal text-violet-300/50">of {maxSongs} max</span>
            {totalDuration > 0 && (
              <span className="ml-2 rounded-md bg-cyan-950/60 px-2 py-0.5 text-xs font-mono text-cyan-300 border border-cyan-500/20">
                {formatDuration(totalDuration)}
              </span>
            )}
          </h4>
          {selected.length > 1 && (
            <div className="flex items-center gap-1.5">
              <ArrowDownAZ className="size-3.5 text-violet-300/50" aria-hidden />
              <div role="radiogroup" aria-label="Arrange selected songs" className="flex overflow-hidden rounded-lg border border-violet-500/20">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={sortMode === opt.value}
                    onClick={() => applySort(opt.value)}
                    className={cn(
                      "px-2.5 py-1 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400/50",
                      sortMode === opt.value ? "bg-cyan-400/15 text-cyan-200" : "text-violet-300/70 hover:bg-violet-500/10"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-300">
            <AlertCircle className="size-3.5" /> {error}
          </p>
        )}

        {selected.length === 0 ? (
          <div className="rounded-xl border border-dashed border-violet-500/20 px-4 py-6 text-center text-xs text-violet-300/50">
            Songs you select appear here. Drag to reorder.
          </div>
        ) : (
          <Reorder.Group
            axis="y"
            values={selected}
            onReorder={(next) => {
              setSortMode("manual");
              onChange(next);
            }}
            className="space-y-1"
            as="ol"
          >
            <AnimatePresence initial={false}>
              {selected.map((song, index) => (
                <SelectedRow
                  key={song.id}
                  song={song}
                  index={index}
                  total={selected.length}
                  onRemove={() => onChange(selected.filter((s) => s.id !== song.id))}
                  onMove={(delta) => move(index, delta)}
                  disabled={disabled}
                />
              ))}
            </AnimatePresence>
          </Reorder.Group>
        )}
      </div>
    </div>
  );
}

function SelectedRow({
  song,
  index,
  total,
  onRemove,
  onMove,
  disabled,
}: {
  song: StudioSong;
  index: number;
  total: number;
  onRemove: () => void;
  onMove: (delta: number) => void;
  disabled?: boolean;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      as="li"
      value={song}
      dragListener={false}
      dragControls={controls}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.16 }}
      whileDrag={{ scale: 1.01, boxShadow: "0 8px 24px rgba(0,0,0,0.45)" }}
      className="flex items-center gap-2 rounded-lg border border-violet-500/15 bg-[#0e0420] px-1.5 py-1.5"
    >
      <button
        type="button"
        aria-label={`Drag to reorder ${song.title}`}
        disabled={disabled}
        onPointerDown={(e) => controls.start(e)}
        className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-violet-300/50 hover:text-tx-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
      <span className="w-6 shrink-0 text-center text-xs tabular-nums text-violet-300/50">{index + 1}</span>
      <Cover url={song.cover_url} size={36} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-tx-heading">{song.title}</span>
        <span className="block truncate text-xs text-violet-300/60">{song.artist}</span>
      </span>
      <span className="hidden text-xs tabular-nums text-violet-300/50 sm:block">{formatDuration(song.duration)}</span>
      <div className="flex items-center">
        <button
          type="button"
          aria-label={`Move ${song.title} up`}
          disabled={disabled || index === 0}
          onClick={() => onMove(-1)}
          className="rounded-md p-1.5 text-violet-300/60 hover:bg-violet-500/10 hover:text-tx-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 disabled:opacity-30"
        >
          <ChevronUp className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Move ${song.title} down`}
          disabled={disabled || index === total - 1}
          onClick={() => onMove(1)}
          className="rounded-md p-1.5 text-violet-300/60 hover:bg-violet-500/10 hover:text-tx-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 disabled:opacity-30"
        >
          <ChevronDown className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Remove ${song.title}`}
          disabled={disabled}
          onClick={onRemove}
          className="rounded-md p-1.5 text-violet-300/60 hover:bg-rose-500/10 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </Reorder.Item>
  );
}

