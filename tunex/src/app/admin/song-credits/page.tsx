"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Disc,
  Edit2,
  ExternalLink,
  Layers,
  Link2,
  Link2Off,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { AdminPageHeader } from "@/app/admin/components/AdminPageHeader";
import { AdminStatCard } from "@/app/admin/components/AdminStatCard";
import { AdminSection } from "@/app/admin/components/AdminSection";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  CORE_CREDIT_ROLES,
  CREDIT_ROLE_CATEGORIES,
  getCreditRoleMeta,
  getCreditSourceLabel,
  type CreditRoleCategory,
  type SongCreditRecord,
} from "@/lib/credits/types";
import {
  getAdminSongCreditsWorkspace,
  type AdminArtistDirectoryItem,
  type AdminSongCreditRow,
  type AdminSongCreditsMetrics,
  type SongCreditsQueryParams,
} from "@/app/admin/actions/song-credits";
import { SongCreditEditorDialog } from "@/components/admin/song-credits/SongCreditEditorDialog";
import { BulkCreditsDialog } from "@/components/admin/song-credits/BulkCreditsDialog";

export default function AdminSongCreditsPage() {
  const [songs, setSongs] = useState<AdminSongCreditRow[]>([]);
  const [metrics, setMetrics] = useState<AdminSongCreditsMetrics | null>(null);
  const [artists, setArtists] = useState<AdminArtistDirectoryItem[]>([]);
  const [availableSources, setAvailableSources] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Query state
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<NonNullable<SongCreditsQueryParams["statusFilter"]>>("all");
  const [missingRoleFilter, setMissingRoleFilter] = useState<
    "all" | CreditRoleCategory
  >("all");
  const [roleFilter, setRoleFilter] = useState<"all" | CreditRoleCategory>(
    "all",
  );
  const [sourceFilter, setSourceFilter] = useState("all");
  const [publishedFilter, setPublishedFilter] = useState<
    "all" | "published" | "unpublished"
  >("all");
  const [sortBy, setSortBy] =
    useState<NonNullable<SongCreditsQueryParams["sortBy"]>>("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Editor & Bulk Modal State
  const [editorSong, setEditorSong] = useState<AdminSongCreditRow | null>(null);
  const [editorInitialRole, setEditorInitialRole] =
    useState<CreditRoleCategory | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await getAdminSongCreditsWorkspace({
        search: debouncedSearch || undefined,
        statusFilter,
        missingRoleFilter,
        roleFilter,
        sourceFilter,
        publishedFilter,
        sortBy,
        sortOrder,
        page,
        pageSize,
      });

      if (!res.success) {
        const msg = res.error || "Failed to load song credits workspace";
        setLoadError(msg);
        toast.error(msg);
        return;
      }

      setSongs(res.songs || []);
      setMetrics(res.metrics || null);
      setArtists(res.artists || []);
      setAvailableSources(res.availableSources || []);
      setTotalCount(res.totalCount || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to load song credits from Supabase";
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  }, [
    debouncedSearch,
    statusFilter,
    missingRoleFilter,
    roleFilter,
    sourceFilter,
    publishedFilter,
    sortBy,
    sortOrder,
    page,
    pageSize,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadWorkspace();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadWorkspace]);

  const allVisibleSelected = useMemo(
    () => songs.length > 0 && songs.every((s) => selectedIds.has(s.id)),
    [songs, selectedIds],
  );

  const selectedSongTitles = useMemo(() => {
    const map = new Map(songs.map((s) => [s.id, s.title]));
    return Array.from(selectedIds).map((id) => map.get(id) || id);
  }, [songs, selectedIds]);

  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const s of songs) next.delete(s.id);
      } else {
        for (const s of songs) next.add(s.id);
      }
      return next;
    });
  };

  const toggleSelectSong = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleOpenEditor = (
    song: AdminSongCreditRow,
    focusRole: CreditRoleCategory | null = null,
  ) => {
    setEditorInitialRole(focusRole);
    setEditorSong(song);
  };

  const handleArtistCreated = (newArtist: AdminArtistDirectoryItem) => {
    setArtists((prev) => {
      if (prev.some((a) => a.id === newArtist.id)) return prev;
      return [newArtist, ...prev].sort((a, b) => a.name.localeCompare(b.name));
    });
  };

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setMissingRoleFilter("all");
    setRoleFilter("all");
    setSourceFilter("all");
    setPublishedFilter("all");
    setSortBy("created_at");
    setSortOrder("desc");
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== "all" ||
    missingRoleFilter !== "all" ||
    roleFilter !== "all" ||
    sourceFilter !== "all" ||
    publishedFilter !== "all";

  const renderCreditChip = (credit: SongCreditRecord) => {
    const roleMeta = getCreditRoleMeta(credit.role_category);
    const isVerified = credit.verification_status === "verified";
    const isDisputed = credit.verification_status === "disputed";

    return (
      <div
        key={credit.id}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px]",
          isVerified
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-100"
            : isDisputed
              ? "border-rose-500/35 bg-rose-500/10 text-rose-100"
              : "border-amber-500/30 bg-amber-500/10 text-amber-100",
        )}
        title={`Official Role: ${credit.official_role} | Source: ${getCreditSourceLabel(credit.source)} | Status: ${credit.verification_status}`}
      >
        <span
          className={cn(
            "text-[9px] font-semibold uppercase tracking-wide px-1 py-0.5 rounded border",
            roleMeta.badgeClass,
          )}
        >
          {credit.official_role}
        </span>
        <span className="font-medium text-white truncate max-w-[140px]">
          {credit.contributor_name}
        </span>
        {credit.artist_id ? (
          <Link2
            className="size-3 text-emerald-300 shrink-0"
            aria-label="Linked to artist"
          />
        ) : (
          <Link2Off
            className="size-3 text-amber-300 shrink-0"
            aria-label="Unlinked contributor"
          />
        )}
        <span className="text-[9px] text-slate-300/80 hidden xl:inline">
          • {getCreditSourceLabel(credit.source)}
        </span>
        {credit.source_url && (
          <a
            href={credit.source_url}
            target="_blank"
            rel="noreferrer"
            className="text-cyan-300 hover:text-cyan-200"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink className="size-2.5" />
          </a>
        )}
      </div>
    );
  };

  const linkCoveragePercent = useMemo(() => {
    if (!metrics || metrics.totalCredits === 0) return 0;
    return Math.round((metrics.linkedCredits / metrics.totalCredits) * 100);
  }, [metrics]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Song Credits & Contributors"
        description="Manage verified singers, featured artists, composers, producers, lyricists, songwriters, arrangers, and remixers directly in Supabase."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Catalogue & Studio" },
          { label: "Song Credits" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/artists/auto-detection">
              <Button
                variant="outline"
                size="sm"
                className="border-[#263451] bg-[#111A32]/80 text-slate-200 hover:bg-[#17213B] text-xs"
              >
                <Sparkles className="size-3.5 mr-1.5 text-cyan-400" />
                Artist Directory
              </Button>
            </Link>
            <Button
              size="sm"
              disabled={isLoading}
              onClick={() => void loadWorkspace()}
              className="bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold text-xs"
            >
              <RefreshCw
                className={cn("size-3.5 mr-1.5", isLoading && "animate-spin")}
              />
              Refresh from DB
            </Button>
          </div>
        }
      />

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          title="Confirmed Credits"
          value={metrics?.verifiedCredits ?? 0}
          icon={ShieldCheck}
          loading={isLoading && !metrics}
          change={
            metrics
              ? {
                  value:
                    metrics.totalCredits > 0
                      ? Math.round(
                          (metrics.verifiedCredits / metrics.totalCredits) * 100,
                        )
                      : 0,
                  label: `of ${metrics.totalCredits} total records`,
                }
              : undefined
          }
        />
        <AdminStatCard
          title="Unverified / Pending"
          value={
            (metrics?.unverifiedCredits ?? 0) +
            (metrics?.pendingReviewCredits ?? 0) +
            (metrics?.disputedCredits ?? 0)
          }
          icon={ShieldAlert}
          loading={isLoading && !metrics}
          change={
            metrics
              ? {
                  value: metrics.disputedCredits,
                  label: "disputed entries",
                }
              : undefined
          }
        />
        <AdminStatCard
          title="Missing Core Credits"
          value={metrics?.songsWithMissingCoreCredits ?? 0}
          icon={AlertTriangle}
          loading={isLoading && !metrics}
          change={
            metrics
              ? {
                  value: metrics.songsFullyVerified,
                  label: `of ${metrics.totalSongs} tracks fully verified`,
                }
              : undefined
          }
        />
        <AdminStatCard
          title="Artist Profile Links"
          value={`${linkCoveragePercent}%`}
          icon={Users}
          loading={isLoading && !metrics}
          change={
            metrics
              ? {
                  value: metrics.linkedCredits,
                  label: `${metrics.unlinkedCredits} unlinked • ${artists.length} artists`,
                }
              : undefined
          }
        />
      </div>

      {/* Search, Filters & Sorting */}
      <AdminSection
        title="Credit Catalog Explorer"
        description="Search tracks or contributors, isolate missing roles, verify official sources, and perform bulk edits."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-2.5">
            <div className="relative xl:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-cyan-400/70" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title, contributor, role, album, source..."
                className="pl-9 h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white placeholder:text-slate-500"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(
                  val as NonNullable<SongCreditsQueryParams["statusFilter"]>,
                );
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                <SelectValue placeholder="Verification Status" />
              </SelectTrigger>
              <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                <SelectItem value="all">All Tracks</SelectItem>
                <SelectItem value="missing_credits">
                  Missing Core Credits
                </SelectItem>
                <SelectItem value="unverified">Has Unverified Credits</SelectItem>
                <SelectItem value="fully_verified">Fully Verified Only</SelectItem>
                <SelectItem value="disputed">Has Disputed Credits</SelectItem>
                <SelectItem value="unlinked_artists">
                  Has Unlinked Contributors
                </SelectItem>
                <SelectItem value="no_credits">Zero Credits Recorded</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={missingRoleFilter}
              onValueChange={(val) => {
                setMissingRoleFilter(val as "all" | CreditRoleCategory);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                <SelectValue placeholder="Missing Role" />
              </SelectTrigger>
              <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                <SelectItem value="all">Missing Role: Any</SelectItem>
                {CREDIT_ROLE_CATEGORIES.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    Missing {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={roleFilter}
              onValueChange={(val) => {
                setRoleFilter(val as "all" | CreditRoleCategory);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                <SelectValue placeholder="Has Role" />
              </SelectTrigger>
              <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                <SelectItem value="all">Has Role: Any</SelectItem>
                {CREDIT_ROLE_CATEGORIES.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    Has {r.label} ({metrics?.roleCounts[r.value] ?? 0})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sourceFilter}
              onValueChange={(val) => {
                setSourceFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                <SelectItem value="all">All Sources</SelectItem>
                {availableSources.map((src) => (
                  <SelectItem key={src} value={src}>
                    {getCreditSourceLabel(src)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Second Filter & Sort Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={publishedFilter}
                onValueChange={(val) => {
                  setPublishedFilter(
                    val as "all" | "published" | "unpublished",
                  );
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 w-36 bg-[#080B16]/90 border-[#263451] text-[11px] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                  <SelectItem value="all">All Visibility</SelectItem>
                  <SelectItem value="published">Published Only</SelectItem>
                  <SelectItem value="unpublished">Drafts Only</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={sortBy}
                onValueChange={(val) => {
                  setSortBy(
                    val as NonNullable<SongCreditsQueryParams["sortBy"]>,
                  );
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 w-44 bg-[#080B16]/90 border-[#263451] text-[11px] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                  <SelectItem value="created_at">Sort: Created Date</SelectItem>
                  <SelectItem value="title">Sort: Song Title</SelectItem>
                  <SelectItem value="credits_count">
                    Sort: Credit Count
                  </SelectItem>
                  <SelectItem value="verified_ratio">
                    Sort: Verification %
                  </SelectItem>
                  <SelectItem value="missing_count">
                    Sort: Missing Core Roles
                  </SelectItem>
                </SelectContent>
              </Select>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                }
                className="h-8 px-2.5 border-[#263451] bg-[#080B16]/90 text-[11px] text-slate-200 hover:bg-[#17213B]"
              >
                <ArrowUpDown className="size-3.5 mr-1 text-cyan-400" />
                {sortOrder === "asc" ? "Ascending" : "Descending"}
              </Button>

              {hasActiveFilters && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={resetFilters}
                  className="h-8 px-2.5 text-[11px] text-cyan-300 hover:text-cyan-200"
                >
                  <X className="size-3.5 mr-1" />
                  Clear Filters
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>
                Showing {songs.length} of {totalCount} tracks
              </span>
              <Select
                value={String(pageSize)}
                onValueChange={(val) => {
                  setPageSize(Number(val));
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 w-24 bg-[#080B16]/90 border-[#263451] text-[11px] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                  <SelectItem value="10">10 / page</SelectItem>
                  <SelectItem value="15">15 / page</SelectItem>
                  <SelectItem value="25">25 / page</SelectItem>
                  <SelectItem value="50">50 / page</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.size > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/40 bg-cyan-950/30 px-4 py-2.5">
              <div className="flex items-center gap-2.5 text-xs text-cyan-100">
                <CheckCircle2 className="size-4 text-cyan-400" />
                <span>
                  <strong>{selectedIds.size}</strong> track
                  {selectedIds.size === 1 ? "" : "s"} selected for bulk action
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedIds(new Set())}
                  className="h-7 text-xs text-slate-300 hover:text-white"
                >
                  Clear Selection
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setBulkOpen(true)}
                  className="h-7 bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold text-xs"
                >
                  <Layers className="size-3.5 mr-1.5" />
                  Bulk Edit Credits
                </Button>
              </div>
            </div>
          )}

          {loadError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-4 text-rose-400 shrink-0" />
                <span>{loadError}</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void loadWorkspace()}
                className="border-rose-500/40 text-rose-200 hover:bg-rose-900/30 text-xs"
              >
                Retry
              </Button>
            </div>
          )}

          {/* Song Credits List */}
          {isLoading && songs.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton
                  key={idx}
                  className="h-28 w-full rounded-2xl bg-[#17213B]/50"
                />
              ))}
            </div>
          ) : songs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#263451] bg-[#080B16]/50 p-10 text-center space-y-2">
              <Disc className="size-8 text-slate-500 mx-auto" />
              <p className="text-sm font-medium text-slate-300">
                No tracks match the current credit filters
              </p>
              <p className="text-xs text-slate-500">
                Adjust search keywords or clear active filters to inspect the full catalog.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Select All Header Row */}
              <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-[#263451]/70 bg-[#080B16]/70 text-[11px] text-slate-400">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <Checkbox
                    checked={allVisibleSelected}
                    onCheckedChange={toggleSelectAllOnPage}
                    className="border-slate-500 data-[state=checked]:bg-cyan-500 data-[state=checked]:border-cyan-500"
                  />
                  <span>Select all {songs.length} tracks on this page</span>
                </label>
                <span>
                  Green = Confirmed Verified • Amber = Unverified • Red/Muted = Missing Roles
                </span>
              </div>

              {songs.map((song) => {
                const isSelected = selectedIds.has(song.id);
                const pendingAndDisputed = [
                  ...song.unverifiedCredits,
                  ...song.disputedCredits,
                ];

                return (
                  <div
                    key={song.id}
                    className={cn(
                      "rounded-2xl border p-4 transition-all",
                      isSelected
                        ? "border-cyan-500/60 bg-cyan-950/15 shadow-[0_0_25px_rgba(6,182,212,0.12)]"
                        : "border-[#263451] bg-[#0B1020]/85 hover:border-[#364b75]",
                    )}
                  >
                    {/* Top Row: Checkbox + Song Info + Stats + Action */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSelectSong(song.id)}
                          className="mt-1 border-slate-500 data-[state=checked]:bg-cyan-500 data-[state=checked]:border-cyan-500"
                        />
                        <div className="relative size-12 rounded-xl overflow-hidden border border-[#263451] bg-[#080B16] shrink-0">
                          {song.cover_url ? (
                            <SafeImage
                              src={song.cover_url}
                              alt={song.title}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="size-full flex items-center justify-center text-slate-500">
                              <Disc className="size-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-white truncate">
                              {song.title}
                            </h3>
                            {!song.published && (
                              <Badge
                                variant="outline"
                                className="border-slate-600 text-slate-400 text-[10px]"
                              >
                                Draft
                              </Badge>
                            )}
                            {song.genre && (
                              <Badge
                                variant="secondary"
                                className="bg-[#17213B] text-cyan-200 border border-[#263451] text-[10px]"
                              >
                                {song.genre}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 truncate mt-0.5">
                            {song.artist || "No primary artist string"}
                            {song.album ? ` • ${song.album}` : ""}
                            {song.movie_name && song.movie_name !== song.album
                              ? ` • ${song.movie_name}`
                              : ""}
                            {song.release_date ? ` • ${song.release_date}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0 pl-7 lg:pl-0">
                        <div className="text-right mr-1">
                          <div className="text-[11px] font-medium text-slate-200">
                            {song.verifiedCount}/{song.totalCredits} Verified
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {song.linkedArtistCount}/{song.totalCredits} Linked to Artists
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleOpenEditor(song)}
                          className="h-8 bg-[#17213B] hover:bg-[#202e52] border border-cyan-500/35 text-cyan-200 text-xs"
                        >
                          <Edit2 className="size-3.5 mr-1.5" />
                          Manage Credits
                        </Button>
                      </div>
                    </div>

                    {/* Separated Credit Buckets */}
                    <div className="mt-4 pt-3 border-t border-[#1D2844] grid grid-cols-1 lg:grid-cols-3 gap-3">
                      {/* 1. Confirmed Credits */}
                      <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-2.5 space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                          <span className="flex items-center gap-1">
                            <ShieldCheck className="size-3" />
                            Confirmed ({song.confirmedCredits.length})
                          </span>
                        </div>
                        {song.confirmedCredits.length === 0 ? (
                          <p className="text-[11px] text-slate-500">
                            No verified credits confirmed yet.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {song.confirmedCredits.map(renderCreditChip)}
                          </div>
                        )}
                      </div>

                      {/* 2. Unverified / Pending / Disputed */}
                      <div className="rounded-xl border border-amber-500/20 bg-amber-950/10 p-2.5 space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                          <span className="flex items-center gap-1">
                            <ShieldAlert className="size-3" />
                            Unverified / Pending ({pendingAndDisputed.length})
                          </span>
                        </div>
                        {pendingAndDisputed.length === 0 ? (
                          <p className="text-[11px] text-slate-500">
                            {song.totalCredits === 0
                              ? "No credit rows recorded."
                              : "All recorded credits verified."}
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {pendingAndDisputed.map(renderCreditChip)}
                          </div>
                        )}
                      </div>

                      {/* 3. Missing Credits (Shown Separately) */}
                      <div className="rounded-xl border border-[#263451] bg-[#080B16]/60 p-2.5 space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                          <span className="flex items-center gap-1">
                            <AlertTriangle className="size-3 text-rose-400" />
                            Missing Credits ({song.missingAllRoles.length})
                          </span>
                          {song.missingCoreRoles.length > 0 && (
                            <span className="text-[9px] text-rose-300">
                              {song.missingCoreRoles.length} Core Missing
                            </span>
                          )}
                        </div>
                        {song.missingAllRoles.length === 0 ? (
                          <p className="text-[11px] text-emerald-300">
                            All 8 role categories populated.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {song.missingAllRoles.map((role) => {
                              const meta = getCreditRoleMeta(role);
                              const isCore = CORE_CREDIT_ROLES.includes(role);
                              return (
                                <button
                                  key={role}
                                  type="button"
                                  onClick={() => handleOpenEditor(song, role)}
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] transition-colors",
                                    isCore
                                      ? "border-rose-500/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                                      : "border-[#263451] bg-[#111A32]/70 text-slate-400 hover:border-cyan-500/40 hover:text-cyan-200",
                                  )}
                                  title={`Missing ${meta.label} — click to add`}
                                >
                                  <span>+ {meta.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#263451]">
              <p className="text-xs text-slate-400">
                Page {page} of {totalPages} • {totalCount} total tracks
              </p>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page <= 1 || isLoading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 border-[#263451] bg-[#080B16]/80 text-slate-200 text-xs"
                >
                  <ChevronLeft className="size-3.5 mr-1" />
                  Prev
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === totalPages ||
                      Math.abs(p - page) <= 1,
                  )
                  .map((p, idx, arr) => (
                    <React.Fragment key={p}>
                      {idx > 0 && arr[idx - 1] !== p - 1 && (
                        <span className="px-1 text-xs text-slate-500">…</span>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant={p === page ? "default" : "outline"}
                        disabled={isLoading}
                        onClick={() => setPage(p)}
                        className={cn(
                          "h-8 w-8 p-0 text-xs",
                          p === page
                            ? "bg-cyan-500 text-slate-950 font-bold"
                            : "border-[#263451] bg-[#080B16]/80 text-slate-300",
                        )}
                      >
                        {p}
                      </Button>
                    </React.Fragment>
                  ))}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages || isLoading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 border-[#263451] bg-[#080B16]/80 text-slate-200 text-xs"
                >
                  Next
                  <ChevronRight className="size-3.5 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </AdminSection>

      {/* Individual Song Credit Editor Dialog */}
      <SongCreditEditorDialog
        open={Boolean(editorSong)}
        song={editorSong}
        artists={artists}
        initialRoleToFocus={editorInitialRole}
        onClose={() => {
          setEditorSong(null);
          setEditorInitialRole(null);
        }}
        onArtistCreated={handleArtistCreated}
        onSaved={() => {
          void loadWorkspace();
        }}
      />

      {/* Bulk Credit Editor Dialog with Confirmation */}
      <BulkCreditsDialog
        open={bulkOpen}
        selectedSongIds={Array.from(selectedIds)}
        selectedSongTitles={selectedSongTitles}
        artists={artists}
        onClose={() => setBulkOpen(false)}
        onArtistCreated={handleArtistCreated}
        onCompleted={() => {
          setSelectedIds(new Set());
          void loadWorkspace();
        }}
      />
    </div>
  );
}
