"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AdminEmptyState } from "./AdminEmptyState";

export interface ColumnDef<T> {
  key: string;
  header: string;
  render?: (item: T, index: number) => ReactNode;
  className?: string;
  hideOnMobile?: boolean;
}

interface AdminDataTableProps<T> {
  data: T[];
  loading?: boolean;
  empty?: { icon?: ReactNode; title: string; description?: string; action?: ReactNode };
  columns: ColumnDef<T>[];
  currentPage: number;
  totalPages: number;
  totalRecords?: number;
  onPageChange: (page: number) => void;
  onRowClick?: (item: T) => void;
  className?: string;
  mobileRender?: (item: T, index: number) => ReactNode;
}

export function AdminDataTable<T>({
  data,
  loading,
  empty,
  columns,
  currentPage,
  totalPages,
  totalRecords,
  onPageChange,
  onRowClick,
  className,
  mobileRender,
}: AdminDataTableProps<T>) {
  if (loading) {
    return (
      <div className={cn("rounded-2xl border border-[#263451] bg-[#111A32]/80 backdrop-blur-xl overflow-hidden shadow-xl", className)}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-[#263451] bg-[#0D1224]">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      "px-4 py-3.5 text-left text-[11px] font-semibold text-[#8291AA] uppercase tracking-wider font-display",
                      col.hideOnMobile && "hidden md:table-cell",
                      col.className
                    )}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263451]/50">
              {Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "px-4 py-3.5",
                        col.hideOnMobile && "hidden md:table-cell"
                      )}
                    >
                      <div className="h-4.5 w-full max-w-[140px] bg-[#06B6D4]/[0.08] rounded-md" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className={cn("rounded-2xl border border-[#263451] bg-[#111A32]/80 backdrop-blur-xl overflow-hidden shadow-xl", className)}>
        <AdminEmptyState
          icon={empty?.icon}
          title={empty?.title || "No records found"}
          description={empty?.description || "There are no matching items in this directory."}
          action={empty?.action}
        />
      </div>
    );
  }

  return (
    <div className={cn("rounded-2xl border border-[#263451] bg-[#111A32]/80 backdrop-blur-xl overflow-hidden shadow-xl flex flex-col", className)}>
      {/* Desktop / Tablet Table View */}
      <div className={cn("overflow-x-auto", mobileRender && "hidden md:block")}>
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#263451] bg-[#0D1224]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "px-4 py-3.5 text-[11px] font-semibold text-[#8291AA] uppercase tracking-wider font-display",
                    col.hideOnMobile && "hidden md:table-cell",
                    col.className
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#263451]/50">
            {data.map((item, idx) => {
              const itemId = (item as { id?: string | number }).id ?? idx;
              return (
                <motion.tr
                  key={itemId}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: idx * 0.015 }}
                  onClick={() => onRowClick?.(item)}
                  className={cn(
                    "transition-colors text-[#B8C4D9] hover:text-[#F8FAFC]",
                    onRowClick ? "cursor-pointer hover:bg-[#17213B]/70" : "hover:bg-[#17213B]/40"
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "px-4 py-3 align-middle",
                        col.hideOnMobile && "hidden md:table-cell",
                        col.className
                      )}
                    >
                      {col.render ? col.render(item, idx) : (item as Record<string, unknown>)[col.key] as ReactNode}
                    </td>
                  ))}
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View (when provided) */}
      {mobileRender && (
        <div className="md:hidden divide-y divide-[#263451]/50 p-2">
          {data.map((item, idx) => (
            <div key={(item as { id?: string | number }).id ?? idx} className="p-2">
              {mobileRender(item, idx)}
            </div>
          ))}
        </div>
      )}

      {/* Pagination Footer */}
      {(totalPages > 1 || totalRecords !== undefined) && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3.5 border-t border-[#263451] bg-[#080B16]/90 text-xs">
          <div className="flex items-center gap-2 text-[#8291AA]">
            <span>
              Page <strong className="text-[#06B6D4] font-mono">{currentPage}</strong> of{" "}
              <strong className="text-[#06B6D4] font-mono">{totalPages}</strong>
            </span>
            {totalRecords !== undefined && (
              <>
                <span className="text-[#263451]">&bull;</span>
                <span>
                  <strong className="text-[#F8FAFC] font-mono">{totalRecords}</strong> total records
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
              className="h-8 px-2.5 rounded-lg border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#F8FAFC] hover:bg-[#17213B] disabled:opacity-30 disabled:pointer-events-none"
            >
              <ChevronLeft className="size-4 mr-1" />
              <span>Previous</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(currentPage + 1)}
              className="h-8 px-2.5 rounded-lg border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#F8FAFC] hover:bg-[#17213B] disabled:opacity-30 disabled:pointer-events-none"
            >
              <span>Next</span>
              <ChevronRight className="size-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDataTable;
