import * as React from "react";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-violet-500/15 bg-violet-500/5 p-8 text-center",
        className
      )}
      {...props}
    >
      {Icon && (
        <div className="mb-4 grid size-16 place-items-center rounded-full bg-violet-500/10">
          <Icon className="size-8 text-violet-300/60" />
        </div>
      )}
      <h3 className="mb-2 text-lg font-semibold text-tx-heading">{title}</h3>
      {description && (
        <p className="mb-6 max-w-md text-sm text-violet-300/70">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

interface TableEmptyStateProps {
  title: string;
  description?: string;
  colSpan?: number;
}

export function TableEmptyState({
  title,
  description,
  colSpan = 1,
}: TableEmptyStateProps) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="flex flex-col items-center justify-center py-12">
          <div className="mb-4 grid size-12 place-items-center rounded-full bg-violet-500/10">
            <svg
              className="size-6 text-violet-300/60"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
          </div>
          <p className="text-sm font-medium text-tx-heading">{title}</p>
          {description && (
            <p className="mt-1 text-xs text-violet-300/60">{description}</p>
          )}
        </div>
      </td>
    </tr>
  );
}
