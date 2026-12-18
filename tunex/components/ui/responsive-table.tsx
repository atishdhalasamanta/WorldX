"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";

interface ColumnDef<T> {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
  className?: string;
  hideOnMobile?: boolean;
}

interface ResponsiveTableProps<T> {
  items: T[];
  columns: ColumnDef<T>[];
  keyExtractor: (item: T) => string;
  renderCard?: (item: T) => React.ReactNode;
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
  className?: string;
  striped?: boolean;
  hoverable?: boolean;
}

function ResponsiveTableInner<T>({
  items,
  columns,
  keyExtractor,
  renderCard,
  emptyMessage = "No data available",
  emptyIcon,
  className,
  striped = true,
  hoverable = true,
}: ResponsiveTableProps<T>) {
  const isMobile = useMediaQuery("(max-width: 768px)");

  if (items.length === 0) {
    return (
      <div className={cn("py-12 text-center", className)}>
        {emptyIcon && <div className="mx-auto mb-4 text-cyan-400/50">{emptyIcon}</div>}
        <p className="text-violet-300/70">{emptyMessage}</p>
      </div>
    );
  }

  // Mobile: Card layout
  if (isMobile && renderCard) {
    return (
      <div className={cn("space-y-3", className)} role="list" aria-label="Data list">
        {items.map((item) => (
          <div
            key={keyExtractor(item)}
            role="listitem"
            className="rounded-xl border border-cyan-500/15 bg-gradient-to-b from-white/[0.03] to-black/40 p-4 hover:border-cyan-400/40 hover:shadow-[0_0_25px_rgba(6,182,212,0.15)] transition-all"
          >
            {renderCard(item)}
          </div>
        ))}
      </div>
    );
  }

  // Desktop: Table layout
  return (
    <div className={cn("relative w-full overflow-x-auto cyber-scrollbar", className)} role="region" aria-label="Data table" tabIndex={0}>
      <table className="w-full caption-bottom text-sm font-sans">
        <thead className="[&_tr]:border-b border-cyan-500/15">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "h-10 px-3 text-left align-middle font-display font-bold text-[11px] uppercase tracking-wider text-cyan-300/70 whitespace-nowrap",
                  column.className
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_tr:last-child]:border-0 font-sans">
          {items.map((item, rowIndex) => (
            <tr
              key={keyExtractor(item)}
              className={cn(
                "border-b border-cyan-500/10 transition-colors",
                striped && rowIndex % 2 === 0 && "bg-white/[0.02]",
                hoverable && "hover:bg-violet-950/40 hover:border-cyan-500/20"
              )}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cn(
                    "px-3 py-3 align-middle whitespace-nowrap font-sans text-xs sm:text-sm",
                    column.className
                  )}
                >
                  {column.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ResponsiveTable<T>({
  items,
  columns,
  keyExtractor,
  renderCard,
  emptyMessage,
  emptyIcon,
  className,
  striped,
  hoverable,
}: ResponsiveTableProps<T>) {
  return <ResponsiveTableInner {...{ items, columns, keyExtractor, renderCard, emptyMessage, emptyIcon, className, striped, hoverable }} />;
}

export { ResponsiveTableInner };