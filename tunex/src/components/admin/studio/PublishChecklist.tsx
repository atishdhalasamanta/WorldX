"use client";

import { CheckCircle2, Circle, AlertCircle } from "lucide-react";

export interface ChecklistItem {
  id: string;
  label: string;
  description?: string;
  completed: boolean;
  required?: boolean;
}

export interface PublishChecklistProps {
  items: ChecklistItem[];
  title?: string;
  subtitle?: string;
  onItemClick?: (item: ChecklistItem) => void;
  showProgress?: boolean;
}

export function PublishChecklist({
  items,
  title = "Publishing Checklist",
  subtitle,
  onItemClick,
  showProgress = true,
}: PublishChecklistProps) {
  const allRequired = items.filter((i) => i.required !== false);
  const completedCount = allRequired.filter((i) => i.completed).length;
  const totalCount = allRequired.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isComplete = completedCount === totalCount;

  return (
    <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6 backdrop-blur-sm">
      <div className="mb-6 flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
          <CheckCircle2 className="size-5 text-tx-secondary" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-tx-heading">{title}</h2>
          <p className="text-xs text-violet-300/70">
            {subtitle ||
              (showProgress ? `${completedCount} of ${totalCount} required fields complete` : "All set!")}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.id}
            onClick={() => onItemClick?.(item)}
            className={`flex items-center gap-3 rounded-xl p-2 text-sm transition-all cursor-pointer ${
              item.completed
                ? "text-emerald-300 hover:bg-emerald-500/5"
                : "text-violet-300/50 hover:bg-violet-500/10"
            }`}
          >
            {item.completed ? (
              <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
            ) : item.required === false ? (
              <Circle className="size-4 shrink-0 text-violet-500/50" />
            ) : (
              <AlertCircle className="size-4 shrink-0 text-amber-400" />
            )}
            <span className="flex-1">{item.label}</span>
            {item.description && !item.completed && item.required !== false && (
              <span className="text-xs text-amber-400">{item.description}</span>
            )}
          </div>
        ))}
      </div>

      {showProgress && (
        <div className="mt-4 pt-4 border-t border-violet-500/20">
          <div className="flex items-center justify-between">
            <span className="text-sm text-violet-300/70">Completion</span>
            <span className={`text-sm font-semibold ${isComplete ? "text-emerald-400" : "text-cyan-400"}`}>
              {percent}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-violet-500/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-600 transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
