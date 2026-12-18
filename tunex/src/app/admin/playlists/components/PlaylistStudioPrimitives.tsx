"use client";

import { type ReactNode } from "react";
import { type Variants } from "framer-motion";
import { AlertCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Design tokens                                                               */
/* -------------------------------------------------------------------------- */

export const inputClass =
  "w-full rounded-lg border border-violet-500/20 bg-violet-950/30 px-3 text-sm text-tx-primary outline-none transition-colors placeholder:text-violet-300/40 focus-visible:border-cyan-400/60 focus-visible:ring-2 focus-visible:ring-cyan-400/20 disabled:opacity-60";

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60";

export const variants: Variants = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
};

/* -------------------------------------------------------------------------- */
/* Small UI primitives                                                         */
/* -------------------------------------------------------------------------- */

interface SectionProps {
  icon: LucideIcon;
  title: string;
  hint?: string;
  children: ReactNode;
  id?: string;
}

export function Section({ icon: Icon, title, hint, children, id }: SectionProps) {
  return (
    <section id={id} className="rounded-2xl border border-violet-500/12 bg-[#0c0318]/70 p-4 sm:p-5">
      <header className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-tx-heading">{title}</h3>
          {hint && <p className="mt-0.5 text-xs text-violet-300/60">{hint}</p>}
        </div>
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

interface FieldLabelProps {
  htmlFor?: string;
  children: ReactNode;
  right?: ReactNode;
}

export function FieldLabel({ htmlFor, children, right }: FieldLabelProps) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <label htmlFor={htmlFor} className="text-[11px] font-medium uppercase tracking-wider text-violet-300/60">
        {children}
      </label>
      {right}
    </div>
  );
}

interface FieldErrorProps {
  id: string;
  message?: string | null;
}

export function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-300">
      <AlertCircle className="size-3.5 shrink-0" /> {message}
    </p>
  );
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string; icon?: LucideIcon }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}

export function Segmented<T extends string>({ label, value, options, onChange, disabled }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs transition-all active:scale-[0.97] motion-reduce:transition-none",
              focusRing,
              active
                ? "border-cyan-400/50 bg-cyan-400/12 text-cyan-100"
                : "border-violet-500/20 bg-violet-950/30 text-violet-200/80 hover:border-violet-400/40 hover:text-tx-hover"
            )}
          >
            {opt.icon && <opt.icon className="size-3.5" />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  icon?: LucideIcon;
  disabled?: boolean;
}

export function Toggle({ checked, onChange, label, description, icon: Icon, disabled }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border border-violet-500/15 bg-violet-950/20 px-3 py-2.5 text-left transition-colors hover:border-violet-400/30 disabled:cursor-not-allowed disabled:opacity-50",
        focusRing
      )}
    >
      {Icon && <Icon className={cn("size-4 shrink-0", checked ? "text-cyan-300" : "text-violet-300/50")} />}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-tx-primary">{label}</span>
        {description && <span className="block text-xs text-violet-300/60">{description}</span>}
      </span>
      <span
        aria-hidden
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors motion-reduce:transition-none",
          checked ? "bg-cyan-400/80" : "bg-violet-500/25"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-4 rounded-full bg-white transition-all motion-reduce:transition-none",
            checked ? "left-[1.125rem]" : "left-0.5"
          )}
        />
      </span>
    </button>
  );
}
