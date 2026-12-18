"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FilterX,
  History,
  Loader2,
  RotateCcw,
  Search,
  ShieldCheck,
  Wand2,
  XCircle,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import {
  DETECTABLE_FIELD_LABELS,
  DETECTABLE_FIELD_NAMES,
  type DetectableFieldName,
} from "@/lib/artists/enrichment-validators";
import { ConfidenceBadge, HighlightText, StatusBadge } from "./status-badge";
import type {
  AutoDetectionArtistRow,
  AutoDetectionFilterKey,
  SortDirection,
  SortFieldKey,
  WorkflowStatusKey,
} from "./types";

const PAGE_SIZE = 15;

export function ArtistReviewTable({
  artists,
  search,
  onSearchChange,
  activeFilter,
  onActiveFilterChange,
  statusFilter,
  onStatusFilterChange,
  fieldFilter,
  onFieldFilterChange,
  detectingArtistIds,
  onOpenDetail,
  onDetectSingle,
  onVerifyArtist,
  onRejectArtist,
  onBulkArtistAction,
  onStartSelectedScan,
  onExportCsv,
}: {
  artists: AutoDetectionArtistRow[];
  search: string;
  onSearchChange: (val: string) => void;
  activeFilter: AutoDetectionFilterKey;
  onActiveFilterChange: (val: AutoDetectionFilterKey) => void;
  statusFilter: WorkflowStatusKey;
  onStatusFilterChange: (val: WorkflowStatusKey) => void;
  fieldFilter: DetectableFieldName | "all";
  onFieldFilterChange: (val: DetectableFieldName | "all") => void;
  detectingArtistIds: Set<string>;
  onOpenDetail: (artist: AutoDetectionArtistRow, initialTab?: string) => void;
  onDetectSingle: (artist: AutoDetectionArtistRow) => Promise<void>;
  onVerifyArtist: (artist: AutoDetectionArtistRow) => Promise<void>;
  onRejectArtist: (artist: AutoDetectionArtistRow) => void;
  onBulkArtistAction: (
    artistIds: string[],
    decision: "approve_verify" | "reject",
    reason?: string,
  ) => Promise<void>;
  onStartSelectedScan: (artistIds: string[]) => Promise<void>;
  onExportCsv: (rows: AutoDetectionArtistRow[]) => void;
}) {
  const [sourceQuery, setSourceQuery] = useState("");
  const [confidenceFilter, setConfidenceFilter] = useState<"all" | "high" | "medium" | "low" | "none">("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const [verificationFilter, setVerificationFilter] = useState<
    "all" | "verified" | "pending" | "unverified" | "rejected"
  >("all");
  const [duplicateFilter, setDuplicateFilter] = useState<"all" | "has" | "none">("all");
  const [lastCheckedFilter, setLastCheckedFilter] = useState<"all" | "24h" | "7d" | "30d" | "never">("all");
  const [filterNow, setFilterNow] = useState(() => Date.now());
  const [sortField, setSortField] = useState<SortFieldKey>("created_at");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkConfirmAction, setBulkConfirmAction] = useState<"approve_verify" | "reject" | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    for (const a of artists) {
      if (a.country?.trim()) set.add(a.country.trim());
    }
    return Array.from(set).sort();
  }, [artists]);

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    for (const a of artists) {
      for (const g of a.genres) {
        if (g.trim()) set.add(g.trim());
      }
    }
    return Array.from(set).sort();
  }, [artists]);

  const filteredArtists = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sq = sourceQuery.trim().toLowerCase();
    const now = filterNow;

    const list = artists.filter((a) => {
      if (activeFilter === "has_missing" && a.missing_fields.length === 0) return false;
      if (activeFilter === "auto_created" && !a.auto_created && a.staged_results.length === 0) return false;
      if (
        activeFilter === "pending_artist" &&
        a.verification_status !== "pending" &&
        !a.staged_results.some((r) => r.status === "found" || r.status === "needs_review")
      ) {
        return false;
      }
      if (activeFilter === "verified_artist" && a.verification_status !== "verified" && !a.is_verified) {
        return false;
      }
      if (activeFilter === "unverified_artist" && (a.verification_status === "verified" || a.is_verified)) {
        return false;
      }
      if (activeFilter === "rejected_artist" && a.verification_status !== "rejected") return false;
      if (activeFilter === "unverified_socials" && !a.has_unverified_socials) return false;
      if (activeFilter === "duplicate_warnings" && !a.duplicate_warning) return false;
      if (activeFilter === "image_issues" && a.image_integrity_issues.length === 0) return false;
      if (activeFilter === "failed_tasks" && !a.staged_results.some((r) => r.status === "failed")) {
        return false;
      }
      if (activeFilter === "missing_any_social") {
        const hasMissingSoc = (
          ["instagram_url", "facebook_url", "twitter_url", "youtube_url", "website_url", "threads_url"] as DetectableFieldName[]
        ).some((f) => a.missing_fields.includes(f));
        if (!hasMissingSoc) return false;
      } else if (activeFilter.startsWith("missing_")) {
        const field = activeFilter.replace("missing_", "") as DetectableFieldName;
        if (!a.missing_fields.includes(field)) return false;
      }

      if (fieldFilter !== "all" && !a.missing_fields.includes(fieldFilter)) return false;
      if (statusFilter !== "all" && a.workflow_status !== statusFilter) return false;
      if (verificationFilter !== "all" && a.verification_status !== verificationFilter) return false;
      if (countryFilter !== "all" && (a.country || "") !== countryFilter) return false;
      if (genreFilter !== "all" && !a.genres.includes(genreFilter)) return false;
      if (duplicateFilter === "has" && !a.duplicate_warning) return false;
      if (duplicateFilter === "none" && a.duplicate_warning) return false;

      if (confidenceFilter !== "all") {
        const c = a.confidence_score;
        if (confidenceFilter === "none" && c !== null) return false;
        if (confidenceFilter === "high" && (c === null || c < 0.85)) return false;
        if (confidenceFilter === "medium" && (c === null || c < 0.65 || c >= 0.85)) return false;
        if (confidenceFilter === "low" && (c === null || c >= 0.65)) return false;
      }

      if (lastCheckedFilter !== "all") {
        if (lastCheckedFilter === "never" && a.last_checked_at) return false;
        if (lastCheckedFilter !== "never") {
          if (!a.last_checked_at) return false;
          const diffHours = (now - new Date(a.last_checked_at).getTime()) / 3_600_000;
          if (lastCheckedFilter === "24h" && diffHours > 24) return false;
          if (lastCheckedFilter === "7d" && diffHours > 24 * 7) return false;
          if (lastCheckedFilter === "30d" && diffHours > 24 * 30) return false;
        }
      }

      if (sq) {
        const sources = [
          a.auto_detected_source || "",
          ...a.staged_results.map((r) => r.source || ""),
        ]
          .join(" ")
          .toLowerCase();
        if (!sources.includes(sq)) return false;
      }

      if (q) {
        const hit =
          a.name.toLowerCase().includes(q) ||
          (a.display_name || "").toLowerCase().includes(q) ||
          (a.country || "").toLowerCase().includes(q) ||
          a.genres.some((g) => g.toLowerCase().includes(q)) ||
          a.aliases.some((al) => al.toLowerCase().includes(q));
        if (!hit) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === "name") cmp = a.name.localeCompare(b.name);
      else if (sortField === "confidence") cmp = (a.confidence_score ?? -1) - (b.confidence_score ?? -1);
      else if (sortField === "country") cmp = (a.country || "").localeCompare(b.country || "");
      else if (sortField === "songs_count") cmp = a.songs_count - b.songs_count;
      else if (sortField === "missing_count") cmp = a.missing_fields.length - b.missing_fields.length;
      else if (sortField === "last_checked") {
        const ta = a.last_checked_at ? new Date(a.last_checked_at).getTime() : 0;
        const tb = b.last_checked_at ? new Date(b.last_checked_at).getTime() : 0;
        cmp = ta - tb;
      } else {
        cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return list;
  }, [
    artists,
    search,
    sourceQuery,
    activeFilter,
    fieldFilter,
    statusFilter,
    verificationFilter,
    countryFilter,
    genreFilter,
    duplicateFilter,
    confidenceFilter,
    lastCheckedFilter,
    filterNow,
    sortField,
    sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredArtists.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filteredArtists.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const allOnPageSelected =
    paginated.length > 0 && paginated.every((a) => selectedIds.has(a.id));

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) paginated.forEach((a) => next.delete(a.id));
      else paginated.forEach((a) => next.add(a.id));
      return next;
    });
  };

  const resetAllFilters = () => {
    onSearchChange("");
    setSourceQuery("");
    onActiveFilterChange("all");
    onStatusFilterChange("all");
    onFieldFilterChange("all");
    setConfidenceFilter("all");
    setCountryFilter("all");
    setGenreFilter("all");
    setVerificationFilter("all");
    setDuplicateFilter("all");
    setLastCheckedFilter("all");
    setPage(1);
  };

  const executeBulkAction = async () => {
    if (!bulkConfirmAction || selectedIds.size === 0) return;
    setBulkBusy(true);
    try {
      await onBulkArtistAction(
        Array.from(selectedIds),
        bulkConfirmAction,
        bulkConfirmAction === "reject" ? "Bulk rejected during admin review" : undefined,
      );
      setSelectedIds(new Set());
      setBulkConfirmAction(null);
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Advanced Search & Filter Toolbar */}
      <div className="rounded-xl border border-[#263451] bg-[#111A32]/75 p-3 space-y-2.5 backdrop-blur-md">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-cyan-400" />
            <Input
              value={search}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setPage(1);
              }}
              placeholder="Search artist, alias, genre..."
              className="h-8 pl-8 text-xs bg-[#0D1224] border-[#263451]"
            />
          </div>

          <Input
            value={sourceQuery}
            onChange={(e) => {
              setSourceQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search detection source..."
            className="h-8 text-xs bg-[#0D1224] border-[#263451]"
          />

          <Select
            value={verificationFilter}
            onValueChange={(v) => {
              setVerificationFilter(v as typeof verificationFilter);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 text-xs bg-[#0D1224] border-[#263451]">
              <SelectValue placeholder="Verification" />
            </SelectTrigger>
            <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
              <SelectItem value="all">All Verification</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="unverified">Unverified</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={fieldFilter}
            onValueChange={(v) => {
              const next = v as DetectableFieldName | "all";
              onFieldFilterChange(next);
              onActiveFilterChange(
                next === "all" ? "all" : (`missing_${next}` as AutoDetectionFilterKey),
              );
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 text-xs bg-[#0D1224] border-[#263451]">
              <SelectValue placeholder="Missing Field" />
            </SelectTrigger>
            <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
              <SelectItem value="all">All 12 Fields</SelectItem>
              {DETECTABLE_FIELD_NAMES.map((f) => (
                <SelectItem key={f} value={f}>
                  Missing {DETECTABLE_FIELD_LABELS[f]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={confidenceFilter}
            onValueChange={(v) => {
              setConfidenceFilter(v as typeof confidenceFilter);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 text-xs bg-[#0D1224] border-[#263451]">
              <SelectValue placeholder="Confidence" />
            </SelectTrigger>
            <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
              <SelectItem value="all">All Confidence</SelectItem>
              <SelectItem value="high">High (85%+)</SelectItem>
              <SelectItem value="medium">Medium (65–84%)</SelectItem>
              <SelectItem value="low">Low (&lt;65%)</SelectItem>
              <SelectItem value="none">Not Scored</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={countryFilter}
              onValueChange={(v) => {
                setCountryFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-36 text-xs bg-[#0D1224] border-[#263451]">
                <SelectValue placeholder="Country" />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC] max-h-60">
                <SelectItem value="all">All Countries</SelectItem>
                {availableCountries.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={genreFilter}
              onValueChange={(v) => {
                setGenreFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-36 text-xs bg-[#0D1224] border-[#263451]">
                <SelectValue placeholder="Genre" />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC] max-h-60">
                <SelectItem value="all">All Genres</SelectItem>
                {availableGenres.map((g) => (
                  <SelectItem key={g} value={g}>
                    {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={duplicateFilter}
              onValueChange={(v) => {
                setDuplicateFilter(v as typeof duplicateFilter);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-36 text-xs bg-[#0D1224] border-[#263451]">
                <SelectValue placeholder="Duplicates" />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
                <SelectItem value="all">All Duplicate Status</SelectItem>
                <SelectItem value="has">Has Duplicate Alert</SelectItem>
                <SelectItem value="none">No Duplicate Alert</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={lastCheckedFilter}
              onValueChange={(v) => {
                setFilterNow(Date.now());
                setLastCheckedFilter(v as typeof lastCheckedFilter);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-36 text-xs bg-[#0D1224] border-[#263451]">
                <SelectValue placeholder="Last Checked" />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
                <SelectItem value="all">Any Checked Date</SelectItem>
                <SelectItem value="24h">Last 24 Hours</SelectItem>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
                <SelectItem value="never">Never Checked</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={sortField}
              onValueChange={(v) => setSortField(v as SortFieldKey)}
            >
              <SelectTrigger className="h-8 w-36 text-xs bg-[#0D1224] border-[#263451]">
                <SelectValue placeholder="Sort By" />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
                <SelectItem value="created_at">Created Date</SelectItem>
                <SelectItem value="name">Artist Name</SelectItem>
                <SelectItem value="confidence">Confidence Score</SelectItem>
                <SelectItem value="missing_count">Missing Fields</SelectItem>
                <SelectItem value="songs_count">Songs Count</SelectItem>
                <SelectItem value="last_checked">Last Checked</SelectItem>
                <SelectItem value="country">Country</SelectItem>
              </SelectContent>
            </Select>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
              className="h-8 border-[#263451] bg-[#0D1224] text-xs px-2.5"
            >
              <ArrowDownUp className="size-3.5 mr-1 text-cyan-300" />
              {sortDir.toUpperCase()}
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={resetAllFilters}
              className="h-8 text-xs text-[#B8C4D9] hover:text-white"
            >
              <FilterX className="size-3.5 mr-1" />
              Reset
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onExportCsv(filteredArtists)}
              className="h-8 border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs"
            >
              <Download className="size-3.5 mr-1.5" />
              Export ({filteredArtists.length})
            </Button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#6366F1]/45 bg-[#17213B] px-4 py-2.5">
          <span className="text-xs font-semibold text-[#F8FAFC]">
            {selectedIds.size} artist(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void onStartSelectedScan(Array.from(selectedIds))}
              className="h-7 border-cyan-500/40 bg-cyan-500/10 text-cyan-300 text-xs"
            >
              <Wand2 className="size-3 mr-1" />
              Scan Selected
            </Button>
            <Button
              size="sm"
              onClick={() => setBulkConfirmAction("approve_verify")}
              className="h-7 bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
            >
              <ShieldCheck className="size-3 mr-1" />
              Bulk Verify
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setBulkConfirmAction("reject")}
              className="h-7 border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs"
            >
              <XCircle className="size-3 mr-1" />
              Bulk Reject
            </Button>
          </div>
        </div>
      )}

      {/* 12-Column Sticky-Header Review Table */}
      <div className="rounded-xl border border-[#263451] bg-[#111A32]/80 overflow-hidden shadow-xl">
        <div className="max-h-[640px] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-20 bg-[#0D1224]/95 backdrop-blur-md">
              <TableRow className="border-[#263451] hover:bg-transparent">
                <TableHead className="w-9">
                  <Checkbox
                    checked={allOnPageSelected}
                    onCheckedChange={toggleSelectAll}
                    aria-label="Select all artists on page"
                  />
                </TableHead>
                <TableHead className="text-cyan-300 text-xs">Image</TableHead>
                <TableHead className="text-cyan-300 text-xs">Artist Name</TableHead>
                <TableHead className="text-cyan-300 text-xs">Detection Source</TableHead>
                <TableHead className="text-cyan-300 text-xs">Confidence</TableHead>
                <TableHead className="text-cyan-300 text-xs">Country</TableHead>
                <TableHead className="text-cyan-300 text-xs">Genre</TableHead>
                <TableHead className="text-cyan-300 text-xs">Profile Status</TableHead>
                <TableHead className="text-cyan-300 text-xs">Social Status</TableHead>
                <TableHead className="text-cyan-300 text-xs">Duplicate Status</TableHead>
                <TableHead className="text-cyan-300 text-xs">Verification</TableHead>
                <TableHead className="text-cyan-300 text-xs">Last Checked</TableHead>
                <TableHead className="text-cyan-300 text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={13} className="py-12 text-center text-xs text-[#8291AA]">
                    No artists match the active filters. Click Reset to view all{" "}
                    {artists.length} artists.
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((artist) => {
                  const isDetecting = detectingArtistIds.has(artist.id);
                  const latestSource =
                    artist.staged_results[0]?.source ||
                    artist.auto_detected_source ||
                    (artist.auto_created ? "auto_detect" : "catalogue");
                  const sourceUrl = artist.staged_results.find((r) => r.source_url)?.source_url;

                  return (
                    <TableRow
                      key={artist.id}
                      className="border-[#263451]/70 hover:bg-[#17213B]/50 transition-colors"
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(artist.id)}
                          onCheckedChange={(v) => {
                            setSelectedIds((prev) => {
                              const next = new Set(prev);
                              if (v) next.add(artist.id);
                              else next.delete(artist.id);
                              return next;
                            });
                          }}
                          aria-label={`Select ${artist.name}`}
                        />
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => onOpenDetail(artist, "images")}
                          className="block rounded-full focus:outline-none focus:ring-2 focus:ring-cyan-400"
                        >
                          <Avatar className="size-9 border border-[#263451]">
                            <AvatarImage src={artist.photo_url || undefined} alt={artist.name} />
                            <AvatarFallback className="bg-[#0D1224] text-[10px] text-cyan-300">
                              {artist.name.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                        </button>
                      </TableCell>
                      <TableCell className="min-w-[160px]">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(artist, "overview")}
                          className="text-left group"
                        >
                          <p className="text-xs font-semibold text-[#F8FAFC] group-hover:text-cyan-300 transition-colors">
                            <HighlightText text={artist.name} query={search} />
                          </p>
                          <p className="text-[10px] text-[#8291AA]">
                            {artist.songs_count} song{artist.songs_count === 1 ? "" : "s"}
                            {artist.auto_created && " • Auto-Created"}
                          </p>
                        </button>
                      </TableCell>
                      <TableCell className="text-xs">
                        <Badge
                          variant="outline"
                          className="border-[#263451] bg-[#0D1224] text-cyan-300 text-[10px]"
                        >
                          {latestSource}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <ConfidenceBadge confidence={artist.confidence_score} />
                      </TableCell>
                      <TableCell className="text-xs text-[#B8C4D9]">
                        {artist.country || <span className="text-rose-300/80">Missing</span>}
                      </TableCell>
                      <TableCell className="max-w-[140px]">
                        {artist.genres.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {artist.genres.slice(0, 2).map((g) => (
                              <Badge
                                key={g}
                                variant="outline"
                                className="border-[#263451] text-[#B8C4D9] text-[10px]"
                              >
                                {g}
                              </Badge>
                            ))}
                            {artist.genres.length > 2 && (
                              <span className="text-[10px] text-[#8291AA]">
                                +{artist.genres.length - 2}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-rose-300/80">Missing</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <StatusBadge status={artist.workflow_status} />
                          {artist.missing_fields.length > 0 ? (
                            <span className="text-[10px] text-amber-300">
                              {artist.missing_fields.length} missing
                            </span>
                          ) : (
                            <span className="text-[10px] text-emerald-400">12/12 fields</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {artist.has_unverified_socials ? (
                          <Badge
                            variant="outline"
                            className="border-amber-500/40 bg-amber-500/10 text-amber-300 text-[10px]"
                          >
                            {artist.unverified_social_platforms.length} unverified
                          </Badge>
                        ) : artist.has_any_socials ? (
                          <Badge
                            variant="outline"
                            className="border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-[10px]"
                          >
                            {artist.verified_social_platforms.length} verified
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-[#8291AA]">Blank</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {artist.duplicate_warning ? (
                          <Badge
                            variant="outline"
                            className="border-pink-500/45 bg-pink-500/10 text-pink-300 text-[10px]"
                          >
                            <AlertTriangle className="size-2.5 mr-1" />
                            {artist.duplicate_warning.candidates.length} match
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-emerald-400/80">Unique</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={artist.verification_status} />
                      </TableCell>
                      <TableCell className="text-[11px] text-[#8291AA] whitespace-nowrap">
                        {artist.last_checked_at
                          ? new Date(artist.last_checked_at).toLocaleDateString()
                          : "Never"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => onOpenDetail(artist, "overview")}
                                className="size-7 text-cyan-300 hover:bg-[#17213B]"
                                aria-label="View details"
                              >
                                <Eye className="size-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>View Details</TooltipContent>
                          </Tooltip>

                          {artist.verification_status !== "verified" && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => void onVerifyArtist(artist)}
                                  className="size-7 text-emerald-300 hover:bg-emerald-500/15"
                                  aria-label="Verify artist"
                                >
                                  <CheckCircle2 className="size-3.5" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Verify Artist</TooltipContent>
                            </Tooltip>
                          )}

                          {artist.verification_status !== "rejected" && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => onRejectArtist(artist)}
                                  className="size-7 text-rose-300 hover:bg-rose-500/15"
                                  aria-label="Reject artist"
                                >
                                  <XCircle className="size-3.5" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Reject Artist</TooltipContent>
                            </Tooltip>
                          )}

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => onOpenDetail(artist, "socials")}
                                className="size-7 text-indigo-300 hover:bg-indigo-500/15"
                                aria-label="Edit artist"
                              >
                                <Edit3 className="size-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit Profile</TooltipContent>
                          </Tooltip>

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                disabled={isDetecting || artist.missing_fields.length === 0}
                                onClick={() => void onDetectSingle(artist)}
                                className="size-7 text-cyan-300 hover:bg-cyan-500/15"
                                aria-label="Retry enrichment"
                              >
                                {isDetecting ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <RotateCcw className="size-3.5" />
                                )}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Retry Enrichment</TooltipContent>
                          </Tooltip>

                          {(sourceUrl || artist.slug) && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  asChild
                                  className="size-7 text-[#B8C4D9] hover:bg-[#17213B]"
                                >
                                  <Link
                                    href={sourceUrl || `/artists/${artist.slug}`}
                                    target="_blank"
                                    aria-label="Open source"
                                  >
                                    <ExternalLink className="size-3.5" />
                                  </Link>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Open Source / Profile</TooltipContent>
                            </Tooltip>
                          )}

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => onOpenDetail(artist, "history")}
                                className="size-7 text-[#B8C4D9] hover:bg-[#17213B]"
                                aria-label="View history"
                              >
                                <History className="size-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>View History</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-[#263451] bg-[#0D1224]/70 px-4 py-2.5 text-xs text-[#8291AA]">
          <span>
            Showing {paginated.length} of {filteredArtists.length} artist(s) • Page {currentPage} of{" "}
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

      {/* Bulk Confirmation Dialog */}
      <AlertDialog
        open={Boolean(bulkConfirmAction)}
        onOpenChange={(o) => !o && setBulkConfirmAction(null)}
      >
        <AlertDialogContent className="bg-[#0D1224] border-[#263451] text-[#F8FAFC]">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {bulkConfirmAction === "approve_verify"
                ? `Verify ${selectedIds.size} Selected Artist(s)?`
                : `Reject ${selectedIds.size} Selected Artist(s)?`}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#B8C4D9]">
              {bulkConfirmAction === "approve_verify"
                ? "This will mark the selected artists as verified in Supabase. Uncertain matches should be inspected individually first."
                : "This will mark the selected artists as rejected while preserving all linked songs and credits."}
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
                void executeBulkAction();
              }}
              className={
                bulkConfirmAction === "approve_verify"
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
