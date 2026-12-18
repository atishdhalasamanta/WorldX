"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import SafeImage from "@/components/ui/SafeImage";
import {
  DETECTABLE_FIELD_LABELS,
  DETECTABLE_FIELD_NAMES,
  type DetectableFieldName,
} from "@/lib/artists/enrichment-validators";
import { ConfidenceBadge, HighlightText, StatusBadge } from "./status-badge";
import type { DetectionResultRow, WorkflowStatusKey } from "./types";

const PAGE_SIZE = 15;

export function StagedQueueSection({
  results,
  statusFilter,
  onStatusFilterChange,
  fieldFilter,
  onFieldFilterChange,
  search,
  onSearchChange,
  reviewingIds,
  detectingArtistIds,
  onReviewResults,
  onRetryArtist,
}: {
  results: DetectionResultRow[];
  statusFilter: WorkflowStatusKey;
  onStatusFilterChange: (v: WorkflowStatusKey) => void;
  fieldFilter: DetectableFieldName | "all";
  onFieldFilterChange: (v: DetectableFieldName | "all") => void;
  search: string;
  onSearchChange: (v: string) => void;
  reviewingIds: Set<string>;
  detectingArtistIds: Set<string>;
  onReviewResults: (
    action: "approve" | "reject",
    payload: { resultIds: string[]; reason?: string },
  ) => Promise<void>;
  onRetryArtist: (artistId: string) => Promise<void>;
}) {
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkConfirm, setBulkConfirm] = useState<"approve" | "reject" | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return results.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (fieldFilter !== "all" && r.field_name !== fieldFilter) return false;
      if (!q) return true;
      return (
        (r.artist_name || "").toLowerCase().includes(q) ||
        r.field_name.toLowerCase().includes(q) ||
        (r.source || "").toLowerCase().includes(q) ||
        (r.detected_value || "").toLowerCase().includes(q)
      );
    });
  }, [results, statusFilter, fieldFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const reviewableOnPage = useMemo(
    () => paginated.filter((r) => ["pending", "found", "needs_review"].includes(r.status)),
    [paginated],
  );
  const allSelected =
    reviewableOnPage.length > 0 && reviewableOnPage.every((r) => selectedIds.has(r.id));

  const toggleAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) reviewableOnPage.forEach((r) => next.delete(r.id));
      else reviewableOnPage.forEach((r) => next.add(r.id));
      return next;
    });
  };

  const executeBulk = async () => {
    if (!bulkConfirm || selectedIds.size === 0) return;
    setBulkBusy(true);
    try {
      await onReviewResults(bulkConfirm, {
        resultIds: Array.from(selectedIds),
        reason: bulkConfirm === "reject" ? "Bulk rejected by admin" : undefined,
      });
      setSelectedIds(new Set());
      setBulkConfirm(null);
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#263451] bg-[#111A32]/75 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              onStatusFilterChange(v as WorkflowStatusKey);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-40 text-xs bg-[#0D1224] border-[#263451]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="found">Found</SelectItem>
              <SelectItem value="needs_review">Needs Review</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={fieldFilter}
            onValueChange={(v) => {
              onFieldFilterChange(v as DetectableFieldName | "all");
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-44 text-xs bg-[#0D1224] border-[#263451]">
              <SelectValue placeholder="Field" />
            </SelectTrigger>
            <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
              <SelectItem value="all">All 12 Fields</SelectItem>
              {DETECTABLE_FIELD_NAMES.map((f) => (
                <SelectItem key={f} value={f}>
                  {DETECTABLE_FIELD_LABELS[f]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-cyan-400" />
          <Input
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setPage(1);
            }}
            placeholder="Search staged results..."
            className="h-8 pl-8 text-xs bg-[#0D1224] border-[#263451]"
          />
        </div>
      </div>

      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-[#6366F1]/45 bg-[#17213B] px-4 py-2">
          <span className="text-xs font-medium text-[#F8FAFC]">
            {selectedIds.size} staged candidate(s) selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setBulkConfirm("approve")}
              className="h-7 bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
            >
              <CheckCircle2 className="size-3.5 mr-1" />
              Approve &amp; Apply
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setBulkConfirm("reject")}
              className="h-7 border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs"
            >
              <XCircle className="size-3.5 mr-1" />
              Reject
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[#263451] bg-[#111A32]/80 overflow-hidden shadow-xl">
        <div className="max-h-[600px] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-20 bg-[#0D1224]/95 backdrop-blur-md">
              <TableRow className="border-[#263451] hover:bg-transparent">
                <TableHead className="w-10">
                  <Checkbox checked={allSelected} onCheckedChange={toggleAll} />
                </TableHead>
                <TableHead className="text-cyan-300 text-xs">Artist</TableHead>
                <TableHead className="text-cyan-300 text-xs">Field</TableHead>
                <TableHead className="text-cyan-300 text-xs">Detected Candidate</TableHead>
                <TableHead className="text-cyan-300 text-xs">Source &amp; Confidence</TableHead>
                <TableHead className="text-cyan-300 text-xs">Status</TableHead>
                <TableHead className="text-cyan-300 text-xs">Detected At</TableHead>
                <TableHead className="text-cyan-300 text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-12 text-center text-xs text-[#8291AA]">
                    No staged detection candidates match the current filter.
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((row) => {
                  const isReviewable = ["pending", "found", "needs_review"].includes(row.status);
                  const isBusy = reviewingIds.has(row.id);
                  const isImage =
                    row.field_name === "photo_url" ||
                    row.field_name === "banner_url" ||
                    row.field_name === "cover_image_url";
                  const isUrl =
                    row.detected_value?.startsWith("http://") ||
                    row.detected_value?.startsWith("https://");

                  return (
                    <TableRow key={row.id} className="border-[#263451]/70 align-top">
                      <TableCell>
                        <Checkbox
                          disabled={!isReviewable}
                          checked={selectedIds.has(row.id)}
                          onCheckedChange={(v) => {
                            setSelectedIds((prev) => {
                              const next = new Set(prev);
                              if (v) next.add(row.id);
                              else next.delete(row.id);
                              return next;
                            });
                          }}
                        />
                      </TableCell>
                      <TableCell className="text-xs">
                        <p className="font-semibold text-[#F8FAFC]">
                          <HighlightText text={row.artist_name || "Unknown"} query={search} />
                        </p>
                        {row.artist_slug && (
                          <Link
                            href={`/artists/${row.artist_slug}`}
                            target="_blank"
                            className="text-[10px] text-cyan-400 hover:underline"
                          >
                            /{row.artist_slug}
                          </Link>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="border-indigo-500/35 bg-indigo-500/10 text-indigo-200 text-[10px]"
                        >
                          {DETECTABLE_FIELD_LABELS[row.field_name] || row.field_name}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs text-xs">
                        {row.status === "failed" ? (
                          <p className="text-rose-300 break-words">
                            {row.error_message || "Lookup failed"}
                          </p>
                        ) : isImage && row.detected_value ? (
                          <div className="flex items-center gap-2">
                            <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-[#263451] bg-[#0D1224]">
                              <SafeImage
                                src={row.detected_value}
                                alt="Candidate"
                                fill
                                className="object-cover"
                                sizes="44px"
                              />
                            </div>
                            <a
                              href={row.detected_value}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-cyan-300 hover:underline truncate max-w-[170px]"
                            >
                              {row.detected_value}
                            </a>
                          </div>
                        ) : isUrl && row.detected_value ? (
                          <a
                            href={row.detected_value}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-cyan-300 hover:underline break-all"
                          >
                            {row.detected_value}
                            <ExternalLink className="size-3 shrink-0" />
                          </a>
                        ) : (
                          <p className="text-[#F8FAFC] line-clamp-3">{row.detected_value || "—"}</p>
                        )}
                        {row.match_reason && (
                          <p className="text-[10px] text-[#8291AA] mt-0.5">{row.match_reason}</p>
                        )}
                      </TableCell>
                      <TableCell className="space-y-1 text-xs">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className="border-cyan-500/30 text-cyan-200 text-[10px]"
                          >
                            {row.source || "—"}
                          </Badge>
                          {row.source_url && (
                            <a
                              href={row.source_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-cyan-400 hover:text-cyan-200"
                            >
                              <ExternalLink className="size-3" />
                            </a>
                          )}
                        </div>
                        <ConfidenceBadge confidence={row.confidence} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={row.status} />
                      </TableCell>
                      <TableCell className="text-[11px] text-[#8291AA] whitespace-nowrap">
                        {new Date(row.detected_at).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isReviewable && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() =>
                                  void onReviewResults("approve", { resultIds: [row.id] })
                                }
                                className="h-7 border-emerald-500/40 bg-emerald-500/15 text-emerald-300 text-xs"
                              >
                                {isBusy ? (
                                  <Loader2 className="size-3 animate-spin" />
                                ) : (
                                  <Check className="size-3 mr-1" />
                                )}
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() =>
                                  void onReviewResults("reject", {
                                    resultIds: [row.id],
                                    reason: "Rejected by admin",
                                  })
                                }
                                className="h-7 border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs"
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {row.status === "failed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={detectingArtistIds.has(row.artist_id)}
                              onClick={() => void onRetryArtist(row.artist_id)}
                              className="h-7 border-cyan-500/35 bg-cyan-500/10 text-cyan-300 text-xs"
                            >
                              <RotateCcw className="size-3 mr-1" />
                              Retry
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between border-t border-[#263451] bg-[#0D1224]/70 px-4 py-2.5 text-xs text-[#8291AA]">
          <span>
            Showing {paginated.length} of {filtered.length} result(s) • Page {currentPage} of{" "}
            {totalPages}
          </span>
          {totalPages > 1 && (
            <Pagination className="w-auto mx-0">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setPage((p) => Math.max(1, p - 1));
                    }}
                    className={currentPage <= 1 ? "pointer-events-none opacity-40" : ""}
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setPage((p) => Math.min(totalPages, p + 1));
                    }}
                    className={currentPage >= totalPages ? "pointer-events-none opacity-40" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </div>
      </div>

      <AlertDialog open={Boolean(bulkConfirm)} onOpenChange={(o) => !o && setBulkConfirm(null)}>
        <AlertDialogContent className="bg-[#0D1224] border-[#263451] text-[#F8FAFC]">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {bulkConfirm === "approve"
                ? `Apply ${selectedIds.size} Staged Update(s) to Supabase?`
                : `Reject ${selectedIds.size} Staged Candidate(s)?`}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#B8C4D9]">
              {bulkConfirm === "approve"
                ? "Only missing fields will be populated; existing valid artist fields will never be overwritten."
                : "Rejected candidates will be discarded and will not be re-proposed on future scans."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={bulkBusy}
              onClick={(e) => {
                e.preventDefault();
                void executeBulk();
              }}
              className={
                bulkConfirm === "approve"
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                  : "bg-rose-600 hover:bg-rose-500 text-white"
              }
            >
              {bulkBusy && <Loader2 className="size-3.5 mr-1.5 animate-spin" />}
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
