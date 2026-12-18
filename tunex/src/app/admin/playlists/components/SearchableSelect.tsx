"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchableSelectProps {
  id: string;
  label: string;
  value: string;
  options: readonly string[];
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onCustomQuerySelect?: (query: string) => void;
}

/**
 * Accessible combobox whose option list expands INLINE (not in a floating portal),
 * so it can never be clipped by the dialog's overflow containment.
 */
export function SearchableSelect({
  id,
  label,
  value,
  options,
  placeholder = "Select",
  disabled,
  onChange,
  onCustomQuerySelect,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.toLowerCase().includes(q)) : [...options];
  }, [options, query]);

  const trimmedQuery = query.trim();
  const canCreateCustom = Boolean(
    onCustomQuerySelect &&
      trimmedQuery &&
      filtered.length === 0 &&
      options.includes("Other")
  );

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function choose(next: string) {
    onChange(next);
    setOpen(false);
    setQuery("");
  }

  function chooseCustomQuery(customText: string) {
    onCustomQuerySelect?.(customText);
    setOpen(false);
    setQuery("");
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && open) {
      if (filtered[active]) {
        e.preventDefault();
        choose(filtered[active]);
      } else if (canCreateCustom) {
        e.preventDefault();
        chooseCustomQuery(trimmedQuery);
      }
    } else if (e.key === "Escape" && open) {
      // Close the list only; don't let ESC bubble up and close the whole dialog.
      e.stopPropagation();
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="space-y-1.5">
      <label htmlFor={id} className="block text-[11px] font-medium uppercase tracking-wider text-violet-300/60">
        {label}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-violet-300/40" />
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          disabled={disabled}
          value={open ? query : value}
          placeholder={value || placeholder}
          onFocus={() => !disabled && setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "h-10 w-full rounded-lg border border-violet-500/20 bg-violet-950/30 pl-9 pr-16 text-sm text-tx-primary outline-none transition-colors disabled:opacity-60",
            "placeholder:text-violet-300/40 focus-visible:border-cyan-400/60 focus-visible:ring-2 focus-visible:ring-cyan-400/20"
          )}
        />
        <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
          {value && !disabled && (
            <button
              type="button"
              aria-label={`Clear ${label}`}
              onClick={() => choose("")}
              className="rounded-md p-1.5 text-violet-300/50 transition-colors hover:bg-violet-500/10 hover:text-tx-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
            >
              <X className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label={open ? `Close ${label} options` : `Open ${label} options`}
            onClick={() => !disabled && setOpen((o) => !o)}
            className="rounded-md p-1.5 text-violet-300/50 transition-colors hover:text-tx-hover disabled:opacity-50"
          >
            <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
          </button>
        </div>
      </div>

      {open && !disabled && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="max-h-44 space-y-0.5 overflow-y-auto overscroll-contain rounded-lg border border-violet-500/15 bg-[#0c0318] p-1"
        >
          {filtered.length === 0 && !canCreateCustom && (
            <li className="px-3 py-2 text-xs text-violet-300/50">No matches</li>
          )}
          {canCreateCustom && (
            <li
              role="option"
              aria-selected={false}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => chooseCustomQuery(trimmedQuery)}
              className="flex cursor-pointer items-center justify-between rounded-md bg-cyan-400/10 px-3 py-1.5 text-sm text-cyan-200 hover:bg-cyan-400/20"
            >
              <span>Use &ldquo;{trimmedQuery}&rdquo; (Other)</span>
            </li>
          )}
          {filtered.map((option, index) => (
            <li
              key={option}
              role="option"
              aria-selected={option === value}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => choose(option)}
              onMouseEnter={() => setActive(index)}
              className={cn(
                "flex cursor-pointer items-center justify-between rounded-md px-3 py-1.5 text-sm text-tx-primary/90",
                index === active && "bg-violet-500/15",
                option === value && "text-cyan-300"
              )}
            >
              {option}
              {option === value && <Check className="size-3.5" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface SearchableSelectWithOtherProps {
  id: string;
  label: string;
  value: string;
  customValue: string;
  options: readonly string[];
  placeholder?: string;
  customPlaceholder?: string;
  customInvalid?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
  onCustomChange: (value: string) => void;
}

/**
 * SearchableSelect paired with a manual text input that opens whenever "Other" is selected.
 */
export function SearchableSelectWithOther({
  id,
  label,
  value,
  customValue,
  options,
  placeholder = "Select",
  customPlaceholder = "Enter custom value...",
  customInvalid = false,
  disabled,
  onChange,
  onCustomChange,
}: SearchableSelectWithOtherProps) {
  const customInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-2">
      <SearchableSelect
        id={id}
        label={label}
        value={value}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(next) => {
          onChange(next);
          if (next === "Other") {
            requestAnimationFrame(() => customInputRef.current?.focus());
          } else {
            onCustomChange("");
          }
        }}
        onCustomQuerySelect={(customText) => {
          onChange("Other");
          onCustomChange(customText);
        }}
      />
      <AnimatePresence initial={false}>
        {value === "Other" && (
          <motion.div
            key={`${id}-custom`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="relative pt-1">
              <input
                ref={customInputRef}
                id={`${id}-custom`}
                aria-label={`Custom ${label}`}
                aria-invalid={customInvalid}
                value={customValue}
                onChange={(e) => onCustomChange(e.target.value)}
                placeholder={customPlaceholder}
                disabled={disabled}
                maxLength={60}
                className={cn(
                  "h-10 w-full rounded-lg border border-violet-500/20 bg-violet-950/30 px-3 text-sm text-tx-primary outline-none transition-colors placeholder:text-violet-300/40 focus-visible:border-cyan-400/60 focus-visible:ring-2 focus-visible:ring-cyan-400/20 disabled:opacity-60",
                  customInvalid && "border-rose-400/50"
                )}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
