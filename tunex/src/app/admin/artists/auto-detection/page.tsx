"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Activity,
  ArrowLeft,
  CheckSquare,
  Command,
  Copy,
  Eye,
  Loader2,
  Music2,
  Play,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  bulkReviewAutoDetectedArtists,
  reviewAutoDetectedArtist,
  triggerSingleArtistDetection,
  updateAutoDetectedArtistProfile,
} from "../../actions/artist-auto-detection";
import {
  DETECTABLE_FIELD_LABELS,
  type DetectableFieldName,
} from "@/lib/artists/enrichment-validators";
import { OverviewStatsSection } from "./_components/OverviewStatsSection";
import { RealtimeMonitorPanel } from "./_components/RealtimeMonitorPanel";
import { ArtistReviewTable } from "./_components/ArtistReviewTable";
import { StagedQueueSection } from "./_components/StagedQueueSection";
import { ImageIntegritySection } from "./_components/ImageIntegritySection";
import { DuplicateMergeSection } from "./_components/DuplicateMergeSection";
import { SongDiscoverySection } from "./_components/SongDiscoverySection";
import { DetectionSettingsSection } from "./_components/DetectionSettingsSection";
import { ArtistDetailSheet } from "./_components/ArtistDetailSheet";
import { PreviewChangesDialog } from "./_components/PreviewChangesDialog";
import { AutoDetectionCommandPalette } from "./_components/AutoDetectionCommandPalette";
import type {
  ArtistAutoDetectionOverview,
  ArtistDetectionSettings,
  AutoDetectionArtistRow,
  AutoDetectionFilterKey,
  CommandCenterTab,
  DetectionJobRow,
  WorkflowStatusKey,
} from "./_components/types";

export default function ArtistAutoDetectionPage() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<ArtistAutoDetectionOverview | null>(null);

  const [activeTab, setActiveTab] = useState<CommandCenterTab>("artists");
  const [activeFilter, setActiveFilter] = useState<AutoDetectionFilterKey>("all");
  const [statusFilter, setStatusFilter] = useState<WorkflowStatusKey>("all");
  const [fieldFilter, setFieldFilter] = useState<DetectableFieldName | "all">("all");
  const [search, setSearch] = useState("");

  // Job loop & monitor state
  const [runningJob, setRunningJob] = useState<DetectionJobRow | null>(null);
  const [isProcessingLoop, setIsProcessingLoop] = useState(false);
  const cancelLoopRef = useRef(false);
  const isProcessingRef = useRef(false);
  const autoResumedIdsRef = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);
  const batchSizeRef = useRef(4);

  useEffect(() => {
    batchSizeRef.current = overview?.settings?.batchSize ?? 4;
  }, [overview?.settings?.batchSize]);

  // Per-artist / per-result busy sets
  const [detectingArtistIds, setDetectingArtistIds] = useState<Set<string>>(new Set());
  const [reviewingIds, setReviewingIds] = useState<Set<string>>(new Set());

  // Detail Sheet, Reject Dialog, Preview Dialog, Command Palette
  const [detailArtist, setDetailArtist] = useState<AutoDetectionArtistRow | null>(null);
  const [detailInitialTab, setDetailInitialTab] = useState<string>("overview");
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<AutoDetectionArtistRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const notify = useCallback(
    (opts: { title: string; description: string; variant?: "default" | "destructive" }) => {
      if (opts.variant === "destructive") {
        toast.error(opts.title, { description: opts.description });
      } else {
        toast.success(opts.title, { description: opts.description });
      }
    },
    [],
  );

  const loadOverview = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await fetch("/api/admin/artists/auto-detection", { cache: "no-store" });
        const json = (await res.json()) as {
          success: boolean;
          data?: ArtistAutoDetectionOverview;
          error?: string;
        };
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.error || "Failed to load auto-detection overview");
        }
        if (!mountedRef.current) return;
        setOverview(json.data);
        if (json.data.activeJob) {
          setRunningJob(json.data.activeJob);
        } else if (!isProcessingRef.current) {
          setRunningJob(null);
        }
        // Keep open detail sheet synced with refreshed artist data
        setDetailArtist((prev) =>
          prev ? json.data!.artists.find((a) => a.id === prev.id) || prev : null,
        );
      } catch (err) {
        if (!silent) {
          toast.error("Failed to Load Data", {
            description: err instanceof Error ? err.message : "Network or database error",
          });
        }
      } finally {
        if (!silent && mountedRef.current) setLoading(false);
      }
    },
    [],
  );

  const driveJobLoop = useCallback(
    async (initialJob: DetectionJobRow) => {
      if (isProcessingRef.current) return;
      isProcessingRef.current = true;
      cancelLoopRef.current = false;
      setIsProcessingLoop(true);
      setRunningJob(initialJob);

      let currentJob: DetectionJobRow = initialJob;
      let batchCount = 0;

      try {
        while (!cancelLoopRef.current && mountedRef.current) {
          const res = await fetch(
            `/api/admin/artists/auto-detection/jobs/${currentJob.id}/process`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                batchSize: batchSizeRef.current,
              }),
            },
          );
          const json = (await res.json()) as {
            success: boolean;
            job?: DetectionJobRow;
            done: boolean;
            error?: string;
          };

          if (!mountedRef.current) break;

          if (!res.ok || !json.success) {
            if (json.job) setRunningJob(json.job);
            toast.error("Detection Batch Error", {
              description: json.error || "Job paused/saved for resume.",
            });
            break;
          }

          if (json.job) {
            currentJob = json.job;
            setRunningJob(json.job);
          }

          batchCount += 1;
          if (batchCount % 2 === 0 || json.done) {
            await loadOverview(true);
          }

          if (json.done) {
            if (currentJob.status === "paused") {
              toast.info("Detection Paused", {
                description: `Checkpoint saved at ${currentJob.scanned_artists}/${currentJob.total_artists} artists.`,
              });
            } else if (currentJob.status === "cancelled") {
              toast.info("Detection Cancelled", {
                description: `Stopped at ${currentJob.scanned_artists}/${currentJob.total_artists} artists.`,
              });
            } else {
              toast.success(
                currentJob.failed_count > 0
                  ? "Detection Finished With Errors"
                  : "Detection Scan Complete",
                {
                  description: `Scanned ${currentJob.scanned_artists} artists: ${currentJob.found_count} found, ${currentJob.needs_review_count} need review, ${currentJob.failed_count} failed.`,
                },
              );
            }
            setRunningJob(null);
            break;
          }
        }
      } catch (err) {
        toast.error("Batch Runner Interrupted", {
          description:
            err instanceof Error ? err.message : "Network interruption; job can be resumed.",
        });
      } finally {
        isProcessingRef.current = false;
        if (mountedRef.current) {
          setIsProcessingLoop(false);
          await loadOverview(true);
        }
      }
    },
    [loadOverview],
  );

  useEffect(() => {
    mountedRef.current = true;
    const timer = setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => {
      clearTimeout(timer);
      mountedRef.current = false;
      cancelLoopRef.current = true;
    };
  }, [loadOverview]);

  // Resume an active server job ONCE per job ID on initial load
  useEffect(() => {
    const job = overview?.activeJob;
    if (
      job &&
      !isProcessingRef.current &&
      !cancelLoopRef.current &&
      !autoResumedIdsRef.current.has(job.id)
    ) {
      autoResumedIdsRef.current.add(job.id);
      void driveJobLoop(job);
    }
  }, [overview?.activeJob, driveJobLoop]);

  const handleStartJob = async (
    mode: "all_missing" | "full_scan" | "missing_field" | "selected" | "retry_failed",
    missingField?: DetectableFieldName,
    artistIds?: string[],
  ) => {
    try {
      const res = await fetch("/api/admin/artists/auto-detection/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, missingField, artistIds }),
      });
      const json = (await res.json()) as {
        success: boolean;
        job?: DetectionJobRow;
        conflict?: boolean;
        activeJob?: DetectionJobRow;
        error?: string;
      };

      if (res.status === 409 && json.activeJob) {
        toast.info("Job Already Active", {
          description: json.error || "Attaching to running detection job.",
        });
        void driveJobLoop(json.activeJob);
        return;
      }

      if (!res.ok || !json.success || !json.job) {
        throw new Error(json.error || "Unable to start detection job");
      }

      toast.success("Detection Job Started", {
        description: `Queued ${json.job.total_artists} artist(s) (${json.job.target_filter}).`,
      });
      void driveJobLoop(json.job);
    } catch (err) {
      toast.error("Could Not Start Detection", {
        description: err instanceof Error ? err.message : "Request failed",
      });
    }
  };

  const handlePauseOrCancelJob = async (
    jobId: string,
    mode: "paused" | "cancelled",
  ) => {
    cancelLoopRef.current = true;
    try {
      const res = await fetch(`/api/admin/artists/auto-detection/jobs/${jobId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error || `Failed to ${mode} job`);
      }
      setRunningJob(null);
      toast.info(mode === "paused" ? "Detection Paused" : "Detection Cancelled", {
        description:
          mode === "paused"
            ? "Progress checkpoint saved. Click Resume anytime."
            : "Job cancelled cleanly.",
      });
      await loadOverview(true);
    } catch (err) {
      toast.error("Action Failed", {
        description: err instanceof Error ? err.message : "Failed to update job",
      });
    }
  };

  const handleResumeOrRetryJob = async (jobId: string) => {
    try {
      const res = await fetch(`/api/admin/artists/auto-detection/jobs/${jobId}/retry`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        success: boolean;
        job?: DetectionJobRow;
        error?: string;
      };
      if (!res.ok || !json.success || !json.job) {
        throw new Error(json.error || "Unable to resume/retry job");
      }
      toast.success("Job Resumed", {
        description: `Continuing scan across ${json.job.total_artists} artist(s).`,
      });
      void driveJobLoop(json.job);
    } catch (err) {
      toast.error("Resume / Retry Failed", {
        description: err instanceof Error ? err.message : "Request failed",
      });
    }
  };

  const handleDetectSingleArtist = async (artist: AutoDetectionArtistRow) => {
    setDetectingArtistIds((prev) => new Set(prev).add(artist.id));
    try {
      const res = await triggerSingleArtistDetection(artist.id);
      if (!res.success && res.error) {
        throw new Error(res.error);
      }
      const cands = res.outcome?.candidates || [];
      toast.success(
        cands.length > 0
          ? `Staged ${cands.length} Candidate(s)`
          : "Scan Complete",
        {
          description:
            cands.length > 0
              ? `Found ${cands.map((c) => DETECTABLE_FIELD_LABELS[c.field_name]).join(", ")} for "${artist.name}".`
              : `No new verified data found for "${artist.name}".`,
        },
      );
      await loadOverview(true);
    } catch (err) {
      toast.error("Detection Error", {
        description: err instanceof Error ? err.message : "Detection failed",
      });
      await loadOverview(true);
    } finally {
      setDetectingArtistIds((prev) => {
        const next = new Set(prev);
        next.delete(artist.id);
        return next;
      });
    }
  };

  const handleReviewResults = async (
    action: "approve" | "reject" | "approve_artist_all",
    payload: { resultIds?: string[]; artistId?: string; reason?: string },
  ) => {
    const busyKeys = payload.resultIds || (payload.artistId ? [payload.artistId] : []);
    setReviewingIds((prev) => {
      const next = new Set(prev);
      busyKeys.forEach((id) => next.add(id));
      return next;
    });
    try {
      const res = await fetch("/api/admin/artists/auto-detection/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const json = (await res.json()) as {
        success: boolean;
        approvedAppliedCount?: number;
        rejectedCount?: number;
        skippedAlreadyPopulatedCount?: number;
        errors?: Array<{ resultId: string; error: string }>;
        error?: string;
      };

      if (!res.ok || (!json.success && !json.approvedAppliedCount && !json.rejectedCount)) {
        throw new Error(json.error || json.errors?.[0]?.error || "Review operation failed");
      }

      if (action === "reject") {
        toast.success("Candidates Rejected", {
          description: `Marked ${json.rejectedCount ?? 0} result(s) as rejected.`,
        });
      } else {
        const applied = json.approvedAppliedCount ?? 0;
        const skipped = json.skippedAlreadyPopulatedCount ?? 0;
        toast.success("Approved & Saved to Supabase", {
          description: `Applied ${applied} field update(s)${skipped > 0 ? `, skipped ${skipped} populated field(s)` : ""}.`,
        });
      }
      await loadOverview(true);
    } catch (err) {
      toast.error("Review Failed", {
        description: err instanceof Error ? err.message : "Could not complete review",
      });
    } finally {
      setReviewingIds((prev) => {
        const next = new Set(prev);
        busyKeys.forEach((id) => next.delete(id));
        return next;
      });
    }
  };

  const handleReviewArtistDecision = async (
    artist: AutoDetectionArtistRow,
    decision: "approve_verify" | "approve_unverified" | "dismiss_duplicate",
  ) => {
    try {
      const res = await reviewAutoDetectedArtist({ artistId: artist.id, decision });
      if (!res.success) throw new Error(res.error || "Action failed");
      toast.success(
        decision === "approve_verify"
          ? "Artist Verified"
          : decision === "approve_unverified"
            ? "Artist Approved"
            : "Duplicate Dismissed",
        { description: `Updated "${artist.name}" in Supabase.` },
      );
      await loadOverview(true);
    } catch (err) {
      toast.error("Action Failed", {
        description: err instanceof Error ? err.message : "Could not update artist",
      });
    }
  };

  const handleRejectArtistConfirm = async () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    setIsRejecting(true);
    try {
      const res = await reviewAutoDetectedArtist({
        artistId: rejectTarget.id,
        decision: "reject",
        reason: rejectReason.trim(),
      });
      if (!res.success) throw new Error(res.error || "Failed to reject artist");
      toast.success("Artist Rejected", {
        description: `"${rejectTarget.name}" marked as rejected.`,
      });
      setRejectTarget(null);
      setRejectReason("");
      await loadOverview(true);
    } catch (err) {
      toast.error("Reject Failed", {
        description: err instanceof Error ? err.message : "Failed to reject artist",
      });
    } finally {
      setIsRejecting(false);
    }
  };

  const handleBulkArtistAction = async (
    artistIds: string[],
    decision: "approve_verify" | "reject",
    reason?: string,
  ) => {
    const res = await bulkReviewAutoDetectedArtists({ artistIds, decision, reason });
    if (!res.success) {
      toast.error("Bulk Action Failed", {
        description: res.errors[0] || "Could not process selected artists",
      });
      return;
    }
    toast.success("Bulk Update Applied", {
      description: `Updated ${res.processedCount} artist(s) in Supabase.`,
    });
    await loadOverview(true);
  };

  const handleSaveDetailProfile = async (
    artistId: string,
    payload: Parameters<typeof updateAutoDetectedArtistProfile>[1],
  ): Promise<boolean> => {
    const res = await updateAutoDetectedArtistProfile(artistId, payload);
    if (!res.success) {
      toast.error("Update Failed", {
        description: res.error || "Validation error",
      });
      return false;
    }
    toast.success("Artist Profile Saved", {
      description: `Updated "${payload.name}" in Supabase.`,
    });
    await loadOverview(true);
    return true;
  };

  const exportCsv = (rows: AutoDetectionArtistRow[]) => {
    const header = [
      "id",
      "name",
      "country",
      "genres",
      "verification_status",
      "workflow_status",
      "confidence",
      "missing_fields",
      "songs_count",
      "last_checked_at",
    ];
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [
      header.join(","),
      ...rows.map((r) =>
        [
          r.id,
          escape(r.name),
          escape(r.country || ""),
          escape(r.genres.join("; ")),
          r.verification_status,
          r.workflow_status,
          r.confidence_score !== null ? String(Math.round(r.confidence_score * 100)) + "%" : "",
          escape(r.missing_fields.join("; ")),
          String(r.songs_count),
          r.last_checked_at || "",
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tunex-artists-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported CSV", {
      description: `Downloaded ${rows.length} artist record(s).`,
    });
  };

  const metrics = overview?.metrics;
  const currentActiveJob = runningJob || overview?.activeJob || null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <AdminPageHeader
        title="Artist Detection & Enrichment Command Center"
        description="AI-assisted artist discovery, 12-field metadata enrichment, image integrity inspection, and safe duplicate resolution backed by live Supabase telemetry."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Artists", href: "/admin/artists" },
          { label: "Auto-Detection" },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPaletteOpen(true)}
              className="border-[#263451] bg-[#0D1224] text-[#B8C4D9] hover:text-white"
            >
              <Command className="mr-1.5 size-3.5 text-cyan-300" />
              Command
              <kbd className="ml-2 rounded border border-[#263451] bg-[#111A32] px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                Ctrl+K
              </kbd>
            </Button>

            <Button variant="outline" size="sm" asChild className="border-[#263451] bg-[#0D1224]">
              <Link href="/admin/artists">
                <ArrowLeft className="mr-1.5 size-3.5" /> All Artists
              </Link>
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setPreviewOpen(true)}
              className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
            >
              <Eye className="mr-1.5 size-3.5" /> Preview Changes
            </Button>

            {(metrics?.resultsByStatus.failed ?? 0) > 0 && (
              <Button
                size="sm"
                variant="outline"
                disabled={isProcessingLoop || loading}
                onClick={() => void handleStartJob("retry_failed")}
                className="border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
              >
                <RotateCcw className="mr-1.5 size-3.5" />
                Retry Failed ({metrics?.resultsByStatus.failed ?? 0})
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              disabled={isProcessingLoop || loading}
              onClick={() => void handleStartJob("full_scan")}
              className="border-indigo-500/40 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/20"
            >
              <Sparkles className="mr-1.5 size-3.5" />
              Run Full Scan
            </Button>

            <Button
              size="sm"
              disabled={isProcessingLoop || loading}
              onClick={() =>
                void handleStartJob(
                  fieldFilter !== "all" ? "missing_field" : "all_missing",
                  fieldFilter !== "all" ? fieldFilter : undefined,
                )
              }
              className="bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white shadow-lg shadow-cyan-950/30 hover:opacity-90"
            >
              {isProcessingLoop ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <Play className="mr-1.5 size-3.5" />
              )}
              {fieldFilter !== "all"
                ? `Scan Missing ${DETECTABLE_FIELD_LABELS[fieldFilter]}`
                : `Missing Data Scan (${metrics?.artistsWithMissingFieldsCount ?? 0})`}
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => void loadOverview(false)}
              className="border-[#263451] bg-[#0D1224] text-cyan-300"
            >
              <RefreshCw className={`mr-1.5 size-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Compact Real-Time Job Banner when Active or Paused */}
      {currentActiveJob && (
        <RealtimeMonitorPanel
          compact
          activeJob={currentActiveJob}
          jobs={overview?.jobs || []}
          logs={overview?.logs || []}
          isProcessingLoop={isProcessingLoop}
          onPauseJob={(id) => void handlePauseOrCancelJob(id, "paused")}
          onCancelJob={(id) => void handlePauseOrCancelJob(id, "cancelled")}
          onResumeOrRetryJob={(id) => void handleResumeOrRetryJob(id)}
        />
      )}

      {/* Real Supabase Overview KPIs & Coverage Chart */}
      {loading && !overview ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {Array.from({ length: 13 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 rounded-xl bg-[#111A32]" />
          ))}
        </div>
      ) : (
        <OverviewStatsSection
          metrics={metrics}
          activeTab={activeTab}
          activeFilter={activeFilter}
          statusFilter={statusFilter}
          onSelectStat={(opts) => {
            setActiveTab(opts.tab);
            if (opts.filter !== undefined) setActiveFilter(opts.filter);
            if (opts.status !== undefined) setStatusFilter(opts.status);
            if (opts.field !== undefined) setFieldFilter(opts.field);
          }}
        />
      )}

      {/* Command Center Workspace Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as CommandCenterTab)}
        className="space-y-4"
      >
        <div className="overflow-x-auto">
          <TabsList className="bg-[#0D1224] border border-[#263451] p-1 h-auto inline-flex gap-1">
            <TabsTrigger value="artists" className="text-xs px-3 py-1.5 gap-1.5">
              <Users className="size-3.5 text-indigo-300" />
              Artist Review ({overview?.artists.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="queue" className="text-xs px-3 py-1.5 gap-1.5">
              <CheckSquare className="size-3.5 text-cyan-300" />
              Staged Queue ({overview?.results.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="images" className="text-xs px-3 py-1.5 gap-1.5">
              <ShieldAlert className="size-3.5 text-amber-300" />
              Image Integrity ({metrics?.imageIntegrityIssuesCount ?? 0})
            </TabsTrigger>
            <TabsTrigger value="duplicates" className="text-xs px-3 py-1.5 gap-1.5">
              <Copy className="size-3.5 text-pink-300" />
              Duplicates &amp; Merge ({overview?.duplicatePairs.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="discovery" className="text-xs px-3 py-1.5 gap-1.5">
              <Music2 className="size-3.5 text-cyan-300" />
              Song Discovery
            </TabsTrigger>
            <TabsTrigger value="monitor" className="text-xs px-3 py-1.5 gap-1.5">
              <Activity className="size-3.5 text-emerald-300" />
              Monitor &amp; History ({overview?.jobs.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="settings" className="text-xs px-3 py-1.5 gap-1.5">
              <Settings2 className="size-3.5 text-slate-300" />
              Settings
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="artists" className="mt-0">
          {loading && !overview ? (
            <Skeleton className="h-96 w-full rounded-xl bg-[#111A32]" />
          ) : (
            <ArtistReviewTable
              artists={overview?.artists || []}
              search={search}
              onSearchChange={setSearch}
              activeFilter={activeFilter}
              onActiveFilterChange={setActiveFilter}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              fieldFilter={fieldFilter}
              onFieldFilterChange={setFieldFilter}
              detectingArtistIds={detectingArtistIds}
              onOpenDetail={(artist, tab) => {
                setDetailArtist(artist);
                setDetailInitialTab(tab || "overview");
                setDetailSheetOpen(true);
              }}
              onDetectSingle={handleDetectSingleArtist}
              onVerifyArtist={(a) => handleReviewArtistDecision(a, "approve_verify")}
              onRejectArtist={(a) => {
                setRejectTarget(a);
                setRejectReason("");
              }}
              onBulkArtistAction={handleBulkArtistAction}
              onStartSelectedScan={(ids) => handleStartJob("selected", undefined, ids)}
              onExportCsv={exportCsv}
            />
          )}
        </TabsContent>

        <TabsContent value="queue" className="mt-0">
          <StagedQueueSection
            results={overview?.results || []}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            fieldFilter={fieldFilter}
            onFieldFilterChange={setFieldFilter}
            search={search}
            onSearchChange={setSearch}
            reviewingIds={reviewingIds}
            detectingArtistIds={detectingArtistIds}
            onReviewResults={handleReviewResults}
            onRetryArtist={async (artistId) => {
              const found = overview?.artists.find((a) => a.id === artistId);
              if (found) await handleDetectSingleArtist(found);
            }}
          />
        </TabsContent>

        <TabsContent value="images" className="mt-0">
          <ImageIntegritySection
            reports={overview?.imageIntegrityReports || []}
            artists={overview?.artists || []}
            stagedResults={overview?.results || []}
            summary={
              metrics?.imageIntegritySummary || {
                missingPhoto: 0,
                missingBanner: 0,
                missingCover: 0,
                invalidUrl: 0,
                selfReusedAsset: 0,
                crossArtistDuplicate: 0,
              }
            }
            isProcessingLoop={isProcessingLoop}
            onDetectArtistById={async (artistId) => {
              const found = overview?.artists.find((a) => a.id === artistId);
              if (found) await handleDetectSingleArtist(found);
            }}
            onRefresh={() => loadOverview(true)}
            onNotify={notify}
          />
        </TabsContent>

        <TabsContent value="duplicates" className="mt-0">
          <DuplicateMergeSection
            pairs={overview?.duplicatePairs || []}
            onDismissDistinct={async (artistId) => {
              const found = overview?.artists.find((a) => a.id === artistId);
              if (found) await handleReviewArtistDecision(found, "dismiss_duplicate");
            }}
            onMerged={() => loadOverview(true)}
            onNotify={notify}
          />
        </TabsContent>

        <TabsContent value="discovery" className="mt-0">
          <SongDiscoverySection onApplied={() => loadOverview(true)} onNotify={notify} />
        </TabsContent>

        <TabsContent value="monitor" className="mt-0">
          <RealtimeMonitorPanel
            activeJob={currentActiveJob}
            jobs={overview?.jobs || []}
            logs={overview?.logs || []}
            isProcessingLoop={isProcessingLoop}
            onPauseJob={(id) => void handlePauseOrCancelJob(id, "paused")}
            onCancelJob={(id) => void handlePauseOrCancelJob(id, "cancelled")}
            onResumeOrRetryJob={(id) => void handleResumeOrRetryJob(id)}
          />
        </TabsContent>

        <TabsContent value="settings" className="mt-0">
          {overview?.settings && (
            <DetectionSettingsSection
              key={JSON.stringify(overview.settings)}
              settings={overview.settings}
              onSaved={(nextSettings: ArtistDetectionSettings) => {
                setOverview((prev) => (prev ? { ...prev, settings: nextSettings } : prev));
              }}
              onNotify={notify}
            />
          )}
        </TabsContent>
      </Tabs>

      {/* 8-Tab Artist Detail Side Panel */}
      <ArtistDetailSheet
        artist={detailArtist}
        open={detailSheetOpen}
        initialTab={detailInitialTab}
        onOpenChange={setDetailSheetOpen}
        onDetectArtist={handleDetectSingleArtist}
        onReviewDecision={handleReviewArtistDecision}
        onRejectArtist={(a) => {
          setRejectTarget(a);
          setRejectReason("");
        }}
        onSaveProfile={handleSaveDetailProfile}
        onReviewResult={handleReviewResults}
        isDetecting={detailArtist ? detectingArtistIds.has(detailArtist.id) : false}
      />

      {/* Dry-Run Preview Changes Dialog */}
      <PreviewChangesDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        selectedArtistIds={[]}
        onRunCommittedScan={() => void handleStartJob("all_missing")}
        onNotify={notify}
      />

      {/* Reject Reason Dialog */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="bg-[#080B16] border-rose-500/35 text-[#F8FAFC]">
          <DialogHeader>
            <DialogTitle>Reject Artist Profile</DialogTitle>
            <DialogDescription className="text-[#8291AA]">
              Provide a reason for rejecting &ldquo;{rejectTarget?.name}&rdquo;. Linked songs and
              credits will be preserved safely.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason for rejection..."
            className="bg-[#111A32] border-rose-500/30"
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleRejectArtistConfirm()}
              disabled={isRejecting || !rejectReason.trim()}
            >
              {isRejecting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Confirm Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ctrl+K / Cmd+K Command Palette */}
      <AutoDetectionCommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        artists={overview?.artists || []}
        onSelectArtist={(a) => {
          setDetailArtist(a);
          setDetailSheetOpen(true);
        }}
        onNavigateTab={(tab) => setActiveTab(tab)}
        onTriggerAction={(action) => {
          if (action === "missing_scan") void handleStartJob("all_missing");
          else if (action === "full_scan") void handleStartJob("full_scan");
          else if (action === "retry_failed") void handleStartJob("retry_failed");
          else if (action === "preview") setPreviewOpen(true);
          else if (action === "export") exportCsv(overview?.artists || []);
        }}
      />
    </motion.div>
  );
}
