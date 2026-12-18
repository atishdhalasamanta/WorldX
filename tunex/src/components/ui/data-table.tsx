import * as React from "react";
import {
  Cell,
  ColumnDef,
  ColumnFiltersState,
  HeaderGroup,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Input } from "./input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search, X } from "lucide-react";
import { TableEmptyState } from "./empty-state";

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  searchKey?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  pagination?: boolean;
  pageSize?: number;
  loading?: boolean;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  onRowClick?: (row: TData) => void;
  className?: string;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  searchKey,
  searchPlaceholder = "Search...",
  searchable = true,
  pagination = true,
  pageSize = 10,
  loading = false,
  emptyStateTitle = "No results found",
  emptyStateDescription = "Try adjusting your search or filters",
  onRowClick,
  className,
}: DataTableProps<TData, TValue>) {
  "use no memo";

  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = React.useState("");

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table is incompatible with React Compiler memoization
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: pagination ? getPaginationRowModel() : undefined,
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
    initialState: {
      pagination: {
        pageSize,
      },
    },
  });

  return (
    <div className={cn("space-y-4", className)}>
      {searchable && searchKey && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/60" />
          <Input
            placeholder={searchPlaceholder}
            value={globalFilter ?? ""}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="pl-9 border-violet-500/15 bg-violet-500/5 text-tx-primary placeholder:text-violet-300/60"
          />
          {globalFilter && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 size-7 -translate-y-1/2 hover:bg-violet-500/10"
              onClick={() => setGlobalFilter("")}
            >
              <X className="size-4 text-violet-300/60" />
            </Button>
          )}
        </div>
      )}

      <div className="rounded-xl border border-violet-500/15 bg-violet-500/5 overflow-hidden">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup: HeaderGroup<TData>) => (
              <TableRow key={headerGroup.id} className="border-violet-500/15 hover:bg-violet-500/10">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="text-violet-300/70">
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: pageSize }).map((_, i) => (
                <TableRow key={i} className="border-violet-500/15">
                  {columns.map((_, j) => (
                    <TableCell key={j}>
                      <div className="h-10 w-full animate-pulse rounded bg-violet-500/5" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className={cn(
                    "border-violet-500/15 transition-colors",
                    onRowClick && "cursor-pointer hover:bg-violet-500/10"
                  )}
                  onClick={() => onRowClick?.(row.original)}
                >
                  {row.getVisibleCells().map((cell: Cell<TData, TValue>) => (
                    <TableCell key={cell.id} className="text-tx-primary">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableEmptyState
                title={emptyStateTitle}
                description={emptyStateDescription}
                colSpan={columns.length}
              />
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && table.getRowModel().rows?.length > 0 && (
        <div className="flex items-center justify-between px-2">
          <div className="text-sm text-violet-200/85">
            Showing{" "}
            <span className="font-medium text-tx-primary">
              {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-medium text-tx-primary">
              {Math.min(
                (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                table.getFilteredRowModel().rows.length
              )}
            </span>{" "}
            of{" "}
            <span className="font-medium text-tx-primary">
              {table.getFilteredRowModel().rows.length}
            </span>{" "}
            results
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="icon"
              className="size-8 border-violet-500/15 hover:bg-violet-500/10"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronsLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8 border-violet-500/15 hover:bg-violet-500/10"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <div className="flex items-center gap-1">
              {table.getPageCount() > 7 ? (
                <>
                  <Button
                    variant={table.getState().pagination.pageIndex === 0 ? "default" : "ghost"}
                    size="icon"
                    className="size-8"
                    onClick={() => table.setPageIndex(0)}
                  >
                    {1}
                  </Button>
                  {table.getState().pagination.pageIndex > 2 && (
                    <span className="text-violet-300/60">...</span>
                  )}
                  {table.getState().pagination.pageIndex > 0 &&
                    table.getState().pagination.pageIndex < table.getPageCount() - 1 && (
                      <Button
                        variant="default"
                        size="icon"
                        className="size-8"
                        onClick={() => table.setPageIndex(table.getState().pagination.pageIndex)}
                      >
                        {table.getState().pagination.pageIndex + 1}
                      </Button>
                    )}
                  {table.getState().pagination.pageIndex < table.getPageCount() - 3 && (
                    <span className="text-violet-300/60">...</span>
                  )}
                  <Button
                    variant={table.getState().pagination.pageIndex === table.getPageCount() - 1 ? "default" : "ghost"}
                    size="icon"
                    className="size-8"
                    onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                  >
                    {table.getPageCount()}
                  </Button>
                </>
              ) : (
                Array.from({ length: table.getPageCount() }).map((_, i) => (
                  <Button
                    key={i}
                    variant={table.getState().pagination.pageIndex === i ? "default" : "ghost"}
                    size="icon"
                    className="size-8"
                    onClick={() => table.setPageIndex(i)}
                  >
                    {i + 1}
                  </Button>
                ))
              )}
            </div>
            <Button
              variant="outline"
              size="icon"
              className="size-8 border-violet-500/15 hover:bg-violet-500/10"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8 border-violet-500/15 hover:bg-violet-500/10"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
            >
              <ChevronsRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
