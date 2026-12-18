"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: {
    label: "Pending",
    className: "border-slate-500/40 bg-slate-500/10 text-slate-300",
  },
  detecting: {
    label: "Detecting",
    className: "border-cyan-500/50 bg-cyan-500/15 text-cyan-300 animate-pulse",
  },
  paused: {
    label: "Paused",
    className: "border-amber-500/45 bg-amber-500/15 text-amber-300",
  },
  found: {
    label: "Found",
    className: "border-emerald-500/45 bg-emerald-500/15 text-emerald-300",
  },
  needs_review: {
    label: "Needs Review",
    className: "border-amber-500/45 bg-amber-500/15 text-amber-300",
  },
  approved: {
    label: "Approved",
    className: "border-indigo-500/45 bg-indigo-500/15 text-indigo-300",
  },
  verified: {
    label: "Verified",
    className: "border-emerald-500/50 bg-emerald-500/15 text-emerald-300",
  },
  unverified: {
    label: "Unverified",
    className: "border-slate-500/40 bg-slate-500/10 text-slate-300",
  },
  rejected: {
    label: "Rejected",
    className: "border-rose-500/45 bg-rose-500/15 text-rose-300",
  },
  failed: {
    label: "Failed",
    className: "border-red-500/50 bg-red-500/15 text-red-300",
  },
  complete: {
    label: "Complete",
    className: "border-emerald-500/45 bg-emerald-500/10 text-emerald-300",
  },
  completed: {
    label: "Completed",
    className: "border-emerald-500/45 bg-emerald-500/15 text-emerald-300",
  },
  completed_with_errors: {
    label: "Completed (Errors)",
    className: "border-amber-500/45 bg-amber-500/15 text-amber-300",
  },
  cancelled: {
    label: "Cancelled",
    className: "border-slate-500/45 bg-slate-500/15 text-slate-300",
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const cfg = STATUS_CONFIG[status] || {
    label: status,
    className: "border-[#263451] bg-[#0D1224] text-slate-300",
  };
  return (
    <Badge
      variant="outline"
      className={cn("text-[10px] font-medium tracking-tight whitespace-nowrap", cfg.className, className)}
    >
      {cfg.label}
    </Badge>
  );
}

export function ConfidenceBadge({ confidence }: { confidence: number | null }) {
  if (confidence === null || confidence === undefined) {
    return <span className="text-xs text-[#8291AA]">—</span>;
  }
  const pct = Math.round(confidence * 100);
  const tone =
    pct >= 90
      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
      : pct >= 75
        ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
        : "border-amber-500/40 bg-amber-500/10 text-amber-300";

  return (
    <Badge variant="outline" className={cn("font-mono text-[10px]", tone)}>
      {pct}%
    </Badge>
  );
}

export function HighlightText({
  text,
  query,
}: {
  text: string;
  query: string;
}) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={idx}
            className="rounded bg-cyan-500/25 px-0.5 text-cyan-200"
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        ),
      )}
    </>
  );
}

export function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "0s";
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (min === 0) return `${sec}s`;
  const hr = Math.floor(min / 60);
  if (hr === 0) return `${min}m ${sec}s`;
  return `${hr}h ${min % 60}m`;
}
