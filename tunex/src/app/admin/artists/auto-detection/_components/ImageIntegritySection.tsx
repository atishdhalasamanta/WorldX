"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  ImageOff,
  Images,
  Loader2,
  Maximize2,
  RefreshCw,
  ScanSearch,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  Wand2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SafeImage from "@/components/ui/SafeImage";
import type {
  ArtistImageIntegrityReport,
  AutoDetectionArtistRow,
  DetectionResultRow,
} from "./types";

type ImageSlot = "photo_url" | "banner_url" | "cover_image_url";

interface ProbeResult {
  url: string | null;
  validFormat: boolean;
  reachable: boolean | null;
  statusCode: number | null;
  contentType: string | null;
  error?: string;
}

interface BatchVerifySlot {
  status: "missing" | "invalid" | "broken" | "dimension_mismatch" | "verified";
  ok: boolean;
  url?: string;
  publicId?: string | null;
  statusCode?: number | null;
  mimeType?: string | null;
  width?: number | null;
  height?: number | null;
  aspectRatio?: number | null;
  cloudinaryStatus?: "uploaded" | "external" | "missing";
  supabaseStatus?: "saved" | "blank" | "invalid";
  error?: string;
}

interface BatchVerifyArtist {
  artistId: string;
  artistName: string;
  perceptualDuplicate: boolean;
  slots: Partial<Record<ImageSlot, BatchVerifySlot>>;
}

interface PreviewChangeItem {
  resultId: string;
  artistId: string;
  artistName: string;
  artistSlug: string | null;
  slot: ImageSlot;
  beforeUrl: string | null;
  afterUrl: string | null;
  source: string;
  sourceUrl: string | null;
  confidence: number;
  matchReason: string | null;
  width: number | null;
  height: number | null;
  aspectRatio: number | null;
  aspectRatioStatus: "valid" | "mismatch" | "pending_probe";
  aspectRatioMessage: string;
  cloudinaryStatus: "uploaded" | "pending_upload";
  supabaseStatus: "staged";
}

interface GeneratedAuditReport {
  generatedAt: string;
  summary: {
    artistsAudited: number;
    completeDistinct: number;
    missingProfiles: number;
    missingBanners: number;
    missingCovers: number;
    duplicatesDetected: number;
    invalidUrls: number;
    stagedReady: number;
    failedCount: number;
  };
  rows: Array<{
    artistId: string;
    artistName: string;
    slug: string | null;
    bannerStatus: string;
    coverStatus: string;
    bannerSource: string;
    coverSource: string;
    bannerUrl: string | null;
    coverUrl: string | null;
    bannerPublicId: string | null;
    coverPublicId: string | null;
    verification: string;
  }>;
}

const SLOT_META: Array<{ field: ImageSlot; short: string; label: string }> = [
  { field: "photo_url", short: "P", label: "Profile Photo" },
  { field: "banner_url", short: "B", label: "Banner Image" },
  { field: "cover_image_url", short: "C", label: "Cover Image" },
];

export function ImageIntegritySection({
  reports,
  artists,
  stagedResults,
  summary,
  isProcessingLoop,
  onDetectArtistById,
  onRefresh,
  onNotify,
}: {
  reports: ArtistImageIntegrityReport[];
  artists: AutoDetectionArtistRow[];
  stagedResults: DetectionResultRow[];
  summary: {
    missingPhoto: number;
    missingBanner: number;
    missingCover: number;
    invalidUrl: number;
    selfReusedAsset: number;
    crossArtistDuplicate: number;
  };
  isProcessingLoop: boolean;
  onDetectArtistById: (artistId: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  onNotify: (opts: { title: string; description: string; variant?: "default" | "destructive" }) => void;
}) {
  const [issueFilter, setIssueFilter] = useState<string>("flagged");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [compareTarget, setCompareTarget] = useState<ArtistImageIntegrityReport | null>(null);
  const [probing, setProbing] = useState(false);
  const [probeData, setProbeData] = useState<Record<string, ProbeResult> | null>(null);
  const [clearingField, setClearingField] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [batchVerifyMap, setBatchVerifyMap] = useState<Record<string, BatchVerifyArtist>>({});

  // Preview All Changes & Final Report dialogs
  const [previewAllOpen, setPreviewAllOpen] = useState(false);
  const [previewItems, setPreviewItems] = useState<PreviewChangeItem[]>([]);
  const [reportOpen, setReportOpen] = useState(false);
  const [finalReport, setFinalReport] = useState<GeneratedAuditReport | null>(null);
  const [reportFilter, setReportFilter] = useState<"all" | "incomplete" | "verified">("incomplete");

  const reportByArtistId = useMemo(() => {
    const map = new Map<string, ArtistImageIntegrityReport>();
    for (const r of reports) {
      map.set(r.artist_id, r);
    }
    return map;
  }, [reports]);

  const stagedImagesByArtist = useMemo(() => {
    const map = new Map<string, Partial<Record<ImageSlot, DetectionResultRow>>>();
    for (const r of stagedResults) {
      if (
        r.field_name !== "photo_url" &&
        r.field_name !== "banner_url" &&
        r.field_name !== "cover_image_url"
      ) {
        continue;
      }
      if (r.status !== "found" && r.status !== "needs_review" && r.status !== "failed") {
        continue;
      }
      const existing = map.get(r.artist_id) || {};
      const prev = existing[r.field_name];
      if (!prev || r.confidence > prev.confidence) {
        existing[r.field_name] = r;
      }
      map.set(r.artist_id, existing);
    }
    return map;
  }, [stagedResults]);

  const readyStagedImageIds = useMemo(
    () =>
      stagedResults
        .filter(
          (r) =>
            (r.field_name === "photo_url" ||
              r.field_name === "banner_url" ||
              r.field_name === "cover_image_url") &&
            (r.status === "found" || r.status === "needs_review"),
        )
        .map((r) => r.id),
    [stagedResults],
  );

  const failedImageTasksCount = useMemo(
    () =>
      stagedResults.filter(
        (r) =>
          (r.field_name === "photo_url" ||
            r.field_name === "banner_url" ||
            r.field_name === "cover_image_url") &&
          r.status === "failed",
      ).length,
    [stagedResults],
  );

  const kpiMetrics = useMemo(() => {
    const totalArtists = artists.length;
    const completeProfiles = Math.max(0, totalArtists - reports.length);

    let brokenArtistsCount = 0;
    let duplicateArtistsCount = 0;
    let validSlotsCount = 0;

    for (const artist of artists) {
      const rep = reportByArtistId.get(artist.id);
      const bv = batchVerifyMap[artist.id];
      const hasLiveBroken = Boolean(
        bv && Object.values(bv.slots).some((s) => s && (s.status === "broken" || s.status === "invalid")),
      );
      if (rep?.issues.includes("invalid_url") || hasLiveBroken) {
        brokenArtistsCount += 1;
      }
      if (
        rep?.issues.includes("self_reused_asset") ||
        rep?.issues.includes("cross_artist_duplicate") ||
        bv?.perceptualDuplicate
      ) {
        duplicateArtistsCount += 1;
      }

      for (const slot of ["photo_url", "banner_url", "cover_image_url"] as ImageSlot[]) {
        const val = artist[slot];
        if (!val || !val.trim()) continue;
        const hasSelfReuse =
          slot !== "photo_url" && Boolean(rep?.issues.includes("self_reused_asset"));
        const hasInvalid = Boolean(rep?.issues.includes("invalid_url"));
        const hasCross = Boolean(
          rep?.shared_with_artists.some((s) => s.field === slot),
        );
        const liveSlot = bv?.slots?.[slot];
        const hasLiveErr = Boolean(
          liveSlot && (liveSlot.status === "broken" || liveSlot.status === "invalid"),
        );
        if (!hasSelfReuse && !hasInvalid && !hasCross && !hasLiveErr) {
          validSlotsCount += 1;
        }
      }
    }

    return {
      totalArtists,
      completeProfiles,
      missingPhoto: summary.missingPhoto,
      missingBanner: summary.missingBanner,
      missingCover: summary.missingCover,
      brokenImages: brokenArtistsCount,
      duplicateImages: duplicateArtistsCount,
      verifiedImages: validSlotsCount,
    };
  }, [artists, reports, reportByArtistId, summary, batchVerifyMap]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return artists
      .map((artist) => {
        const rep = reportByArtistId.get(artist.id) || null;
        const staged = stagedImagesByArtist.get(artist.id) || {};
        const batchVerify = batchVerifyMap[artist.id] || null;
        return { artist, rep, staged, batchVerify };
      })
      .filter(({ artist, rep, staged, batchVerify }) => {
        if (issueFilter === "flagged" && !rep) return false;
        if (issueFilter === "complete" && rep) return false;
        if (issueFilter === "staged_ready") {
          const hasStaged = Object.values(staged).some(
            (s) => s && (s.status === "found" || s.status === "needs_review"),
          );
          if (!hasStaged) return false;
        } else if (issueFilter === "duplicate_any") {
          const isDup =
            Boolean(rep?.issues.includes("self_reused_asset")) ||
            Boolean(rep?.issues.includes("cross_artist_duplicate")) ||
            Boolean(batchVerify?.perceptualDuplicate);
          if (!isDup) return false;
        } else if (issueFilter === "invalid_url") {
          const isBroken =
            Boolean(rep?.issues.includes("invalid_url")) ||
            Boolean(
              batchVerify &&
                Object.values(batchVerify.slots).some(
                  (s) => s && (s.status === "broken" || s.status === "invalid"),
                ),
            );
          if (!isBroken) return false;
        } else if (
          issueFilter !== "all" &&
          issueFilter !== "flagged" &&
          issueFilter !== "complete"
        ) {
          if (!rep || !rep.issues.includes(issueFilter as ArtistImageIntegrityReport["issues"][number])) {
            return false;
          }
        }
        if (!q) return true;
        return (
          artist.name.toLowerCase().includes(q) ||
          Boolean(rep?.details.some((d) => d.toLowerCase().includes(q)))
        );
      });
  }, [artists, reportByArtistId, stagedImagesByArtist, batchVerifyMap, issueFilter, search]);

  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const callImageEnrichApi = async (
    action:
      | "scan_all"
      | "find_missing"
      | "preview_all"
      | "verify_images"
      | "apply_verified"
      | "retry_failed"
      | "generate_report",
    payload: Record<string, unknown> = {},
  ) => {
    setBusyAction(action);
    try {
      const res = await fetch("/api/admin/artists/auto-detection/image-enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || `${action} failed`);
      }

      if (action === "scan_all") {
        await onRefresh();
        onNotify({
          title: "Complete Missing Image Audit Finished",
          description: `${json.summary.totalArtists} artists scanned • ${json.summary.missingBanner} missing banners • ${json.summary.missingCover} missing covers • ${json.summary.flaggedCount} flagged.`,
        });
      } else if (action === "find_missing") {
        await onRefresh();
        onNotify({
          title: "Verified Image Discovery Job Started",
          description: `Scanning artists with missing, broken, or reused images.`,
        });
      } else if (action === "preview_all") {
        setPreviewItems((json.previews || []) as PreviewChangeItem[]);
        setPreviewAllOpen(true);
      } else if (action === "verify_images") {
        const nextMap: Record<string, BatchVerifyArtist> = { ...batchVerifyMap };
        for (const item of (json.verifications || []) as BatchVerifyArtist[]) {
          nextMap[item.artistId] = item;
        }
        setBatchVerifyMap(nextMap);
        onNotify({
          title: "HTTP, Dimensions & dHash Verification Complete",
          description: `Verified ${(json.verifications || []).length} artist image sets for 16:9 dimensions, Cloudinary status & dHash collisions.`,
        });
      } else if (action === "apply_verified") {
        await onRefresh();
        onNotify({
          title: "Verified Images Saved to Cloudinary & Supabase",
          description: `Applied ${json.appliedCount ?? json.approvedAppliedCount ?? 0} verified image update(s); skipped ${json.skippedAlreadyPopulatedCount ?? 0} already populated.`,
        });
      } else if (action === "retry_failed") {
        await onRefresh();
        onNotify({
          title: "Retry Image Job Queued",
          description: `Retrying failed artist image discovery tasks.`,
        });
      } else if (action === "generate_report") {
        setFinalReport(json.report as GeneratedAuditReport);
        setReportOpen(true);
      }
    } catch (err) {
      onNotify({
        title: "Image Enrichment Action Failed",
        description: err instanceof Error ? err.message : "Operation failed",
        variant: "destructive",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const openComparison = (rep: ArtistImageIntegrityReport | null, artist: AutoDetectionArtistRow) => {
    setCompareTarget(
      rep || {
        artist_id: artist.id,
        artist_name: artist.name,
        artist_slug: artist.slug ?? null,
        photo_url: artist.photo_url,
        banner_url: artist.banner_url,
        cover_image_url: artist.cover_image_url,
        issues: [],
        shared_with_artists: [],
        details: ["All 3 image slots are present and distinct."],
      },
    );
    setProbeData(null);
  };

  const runLiveProbe = async (artistId: string) => {
    setProbing(true);
    try {
      const res = await fetch("/api/admin/artists/auto-detection/image-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "probe", artistId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Probe failed");
      }
      setProbeData(json.results);
      onNotify({
        title: "Image URL Check Complete",
        description: `Verified HTTP reachability for "${json.artistName}".`,
      });
    } catch (err) {
      onNotify({
        title: "Image Probe Failed",
        description: err instanceof Error ? err.message : "Failed to verify image URLs",
        variant: "destructive",
      });
    } finally {
      setProbing(false);
    }
  };

  const clearImageFields = async (artistId: string, fields: ImageSlot[]) => {
    setClearingField(fields.join(","));
    try {
      const res = await fetch("/api/admin/artists/auto-detection/image-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear_fields", artistId, fields }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to clear fields");
      }
      onNotify({
        title: "Duplicate/Invalid Image Cleared",
        description: `Cleared ${fields.join(", ")} so detection can fetch distinct official artwork.`,
      });
      setCompareTarget(null);
      await onRefresh();
    } catch (err) {
      onNotify({
        title: "Clear Failed",
        description: err instanceof Error ? err.message : "Could not clear field",
        variant: "destructive",
      });
    } finally {
      setClearingField(null);
    }
  };

  const exportFinalReportCsv = () => {
    if (!finalReport) return;
    const header = [
      "Artist Name",
      "Banner Status",
      "Cover Status",
      "Banner Source",
      "Cover Source",
      "Verification",
      "Banner URL",
      "Cover URL",
    ];
    const esc = (v: string | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      header.join(","),
      ...finalReport.rows.map((r) =>
        [
          esc(r.artistName),
          esc(r.bannerStatus),
          esc(r.coverStatus),
          esc(r.bannerSource),
          esc(r.coverSource),
          esc(r.verification),
          esc(r.bannerUrl),
          esc(r.coverUrl),
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tunex-artist-image-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getSlotStatus = (
    artist: AutoDetectionArtistRow,
    rep: ArtistImageIntegrityReport | null,
    staged: Partial<Record<ImageSlot, DetectionResultRow>>,
    batchVerify: BatchVerifyArtist | null,
    slot: ImageSlot,
  ): { label: string; tone: string } => {
    const live = batchVerify?.slots?.[slot];
    if (live) {
      if (live.status === "broken" || live.status === "invalid") {
        return {
          label: `Broken (${live.statusCode ?? "ERR"})`,
          tone: "border-rose-500/40 bg-rose-500/15 text-rose-300",
        };
      }
      if (live.status === "dimension_mismatch") {
        return {
          label: "Ratio Mismatch",
          tone: "border-amber-500/40 bg-amber-500/15 text-amber-200",
        };
      }
      if (live.ok) {
        return {
          label: "Verified 200",
          tone: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
        };
      }
    }

    const url = artist[slot];
    if (!url || !url.trim()) {
      if (staged[slot]?.status === "failed") {
        return { label: "Failed", tone: "border-rose-500/40 bg-rose-500/15 text-rose-300" };
      }
      return staged[slot]?.status === "found" || staged[slot]?.status === "needs_review"
        ? { label: "Staged New", tone: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300" }
        : { label: "Missing", tone: "border-rose-500/40 bg-rose-500/10 text-rose-300" };
    }
    if (rep?.shared_with_artists.some((s) => s.field === slot)) {
      return {
        label: "Cross-Artist Dup",
        tone: "border-rose-500/40 bg-rose-500/15 text-rose-300",
      };
    }
    if (slot !== "photo_url" && rep?.issues.includes("self_reused_asset")) {
      return staged[slot]?.status === "found" || staged[slot]?.status === "needs_review"
        ? { label: "Replacement Staged", tone: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300" }
        : { label: "Reused Asset", tone: "border-amber-500/40 bg-amber-500/10 text-amber-200" };
    }
    if (rep?.issues.includes("invalid_url")) {
      return { label: "Invalid URL", tone: "border-rose-500/40 bg-rose-500/10 text-rose-300" };
    }
    return {
      label: "Distinct Valid",
      tone: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
    };
  };

  const getSlotTelemetry = (
    artist: AutoDetectionArtistRow,
    stagedRow: DetectionResultRow | undefined,
    batchVerify: BatchVerifyArtist | null,
    slot: ImageSlot,
  ) => {
    const live = batchVerify?.slots?.[slot];
    const currentUrl = artist[slot]?.trim() || null;
    const payload = (stagedRow?.detected_payload || {}) as Record<string, unknown>;
    const width =
      live?.width ??
      (typeof payload.verified_width === "number" ? payload.verified_width : null);
    const height =
      live?.height ??
      (typeof payload.verified_height === "number" ? payload.verified_height : null);
    const aspectRatio =
      live?.aspectRatio ??
      (width && height && height > 0 ? Number((width / height).toFixed(2)) : null);
    const isCloudinarySaved = Boolean(currentUrl?.includes("res.cloudinary.com"));
    const isStagedReady =
      stagedRow?.status === "found" || stagedRow?.status === "needs_review";

    const cloudinaryLabel = isCloudinarySaved
      ? "Cloudinary OK"
      : isStagedReady
        ? "Pending Upload"
        : currentUrl
          ? "External URL"
          : "Not Uploaded";
    const cloudinaryTone = isCloudinarySaved
      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
      : isStagedReady
        ? "border-cyan-500/35 bg-cyan-500/10 text-cyan-300"
        : "border-[#263451] bg-[#0D1224] text-[#8291AA]";

    const supabaseLabel = currentUrl
      ? "Supabase Saved"
      : isStagedReady
        ? "Staged"
        : stagedRow?.status === "failed"
          ? "Failed"
          : "Blank";
    const supabaseTone = currentUrl
      ? "border-indigo-500/35 bg-indigo-500/10 text-indigo-200"
      : isStagedReady
        ? "border-cyan-500/35 bg-cyan-500/10 text-cyan-300"
        : stagedRow?.status === "failed"
          ? "border-rose-500/35 bg-rose-500/10 text-rose-300"
          : "border-[#263451] bg-[#0D1224] text-[#8291AA]";

    let ratioLabel = "Unprobed";
    let ratioTone = "border-[#263451] bg-[#0D1224] text-[#8291AA]";
    if (width && height && aspectRatio) {
      if (slot === "photo_url") {
        const ok = width >= 250 && height >= 250 && aspectRatio >= 0.5 && aspectRatio <= 1.75;
        ratioLabel = `${width}×${height} (${aspectRatio}:1)`;
        ratioTone = ok
          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
          : "border-amber-500/35 bg-amber-500/10 text-amber-200";
      } else {
        const ok = width >= 1280 && height >= 720 && aspectRatio >= 1.3 && aspectRatio <= 2.6;
        ratioLabel = `${width}×${height} (${Math.abs(aspectRatio - 1.78) <= 0.12 ? "16:9" : `${aspectRatio}:1`})`;
        ratioTone = ok
          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
          : "border-amber-500/35 bg-amber-500/10 text-amber-200";
      }
    } else if (currentUrl?.includes("w_1600,h_900")) {
      ratioLabel = "1600×900 (16:9)";
      ratioTone = "border-emerald-500/35 bg-emerald-500/10 text-emerald-300";
    }

    return {
      cloudinaryLabel,
      cloudinaryTone,
      supabaseLabel,
      supabaseTone,
      ratioLabel,
      ratioTone,
    };
  };

  const filteredReportRows = useMemo(() => {
    if (!finalReport) return [];
    if (reportFilter === "all") return finalReport.rows;
    if (reportFilter === "verified") {
      return finalReport.rows.filter((r) => r.verification === "Cloudinary + Supabase Verified");
    }
    return finalReport.rows.filter((r) => r.verification !== "Cloudinary + Supabase Verified");
  }, [finalReport, reportFilter]);

  return (
    <div className="space-y-4">
      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
        {[
          { id: "kpi-all", filter: "all", label: "Total Artists", count: kpiMetrics.totalArtists, accent: "text-[#F8FAFC]" },
          { id: "kpi-complete", filter: "complete", label: "Complete Profiles", count: kpiMetrics.completeProfiles, accent: "text-emerald-300" },
          { id: "kpi-photo", filter: "missing_photo", label: "Missing Profiles", count: kpiMetrics.missingPhoto, accent: "text-rose-300" },
          { id: "kpi-banner", filter: "missing_banner", label: "Missing Banners", count: kpiMetrics.missingBanner, accent: "text-amber-300" },
          { id: "kpi-cover", filter: "missing_cover", label: "Missing Covers", count: kpiMetrics.missingCover, accent: "text-amber-200" },
          { id: "kpi-broken", filter: "invalid_url", label: "Broken Images", count: kpiMetrics.brokenImages, accent: "text-rose-300" },
          { id: "kpi-dup", filter: "duplicate_any", label: "Duplicate Images", count: kpiMetrics.duplicateImages, accent: "text-amber-300" },
          { id: "kpi-valid", filter: "complete", label: "Valid Image Slots", count: kpiMetrics.verifiedImages, accent: "text-cyan-300" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setIssueFilter((prev) => (prev === item.filter ? "flagged" : item.filter));
              setPage(1);
            }}
            className={`rounded-xl border p-3 text-left transition-all ${
              issueFilter === item.filter
                ? "border-cyan-400 bg-[#17213B] ring-1 ring-cyan-400/40"
                : "border-[#263451] bg-[#111A32]/75 hover:border-cyan-500/35"
            }`}
          >
            <p className={`font-mono text-lg font-bold ${item.accent}`}>{item.count}</p>
            <p className="text-[11px] text-[#B8C4D9] truncate">{item.label}</p>
          </button>
        ))}
      </div>

      {/* Dedicated Image Integrity Views + Action Toolbar */}
      <Card className="border-[#263451] bg-[#111A32]/75 backdrop-blur-md">
        <CardHeader className="pb-3 pt-4 px-4 space-y-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <CardTitle className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                <Images className="size-4 text-cyan-300" />
                Artist Image Integrity &amp; 16:9 Enrichment Center ({rows.length} shown)
              </CardTitle>
              <p className="text-xs text-[#8291AA] mt-0.5">
                Enforces distinct 1:1 Profile, 1600×900 16:9 Banner, and separate 1600×900 16:9 Cover photos with Cloudinary + Supabase verification.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={busyAction !== null || isProcessingLoop}
                onClick={() => void callImageEnrichApi("scan_all")}
                className="h-8 border-[#263451] bg-[#0D1224] hover:border-cyan-400/50 text-xs"
              >
                {busyAction === "scan_all" ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <ScanSearch className="size-3.5 mr-1.5 text-cyan-300" />
                )}
                Scan All Missing Images
              </Button>

              <Button
                size="sm"
                disabled={busyAction !== null || isProcessingLoop}
                onClick={() =>
                  void callImageEnrichApi("find_missing", {
                    missingField:
                      issueFilter === "missing_photo"
                        ? "photo_url"
                        : issueFilter === "missing_banner"
                          ? "banner_url"
                          : issueFilter === "missing_cover"
                            ? "cover_image_url"
                            : undefined,
                  })
                }
                className="h-8 bg-indigo-600 hover:bg-indigo-500 text-white text-xs"
              >
                {busyAction === "find_missing" ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Sparkles className="size-3.5 mr-1.5" />
                )}
                Find Verified Images
              </Button>

              <Button
                size="sm"
                variant="outline"
                disabled={busyAction !== null}
                onClick={() => void callImageEnrichApi("preview_all")}
                className="h-8 border-indigo-500/35 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/20 text-xs"
              >
                {busyAction === "preview_all" ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Eye className="size-3.5 mr-1.5" />
                )}
                Preview All Changes ({readyStagedImageIds.length})
              </Button>

              <Button
                size="sm"
                variant="outline"
                disabled={busyAction !== null || paginated.length === 0}
                onClick={() =>
                  void callImageEnrichApi("verify_images", {
                    artistIds: paginated.slice(0, 12).map((r) => r.artist.id),
                  })
                }
                className="h-8 border-cyan-500/35 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs"
              >
                {busyAction === "verify_images" ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <ShieldCheck className="size-3.5 mr-1.5" />
                )}
                Verify Page ({Math.min(12, paginated.length)})
              </Button>

              <Button
                size="sm"
                variant="outline"
                disabled={busyAction !== null || readyStagedImageIds.length === 0}
                onClick={() =>
                  void callImageEnrichApi("apply_verified", {
                    resultIds: readyStagedImageIds.slice(0, 30),
                  })
                }
                className="h-8 border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-xs"
              >
                {busyAction === "apply_verified" ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <UploadCloud className="size-3.5 mr-1.5" />
                )}
                Apply Verified Images ({readyStagedImageIds.length})
              </Button>

              <Button
                size="sm"
                variant="outline"
                disabled={busyAction !== null || isProcessingLoop || failedImageTasksCount === 0}
                onClick={() => void callImageEnrichApi("retry_failed")}
                className="h-8 border-amber-500/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 text-xs"
              >
                {busyAction === "retry_failed" ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <RefreshCw className="size-3.5 mr-1.5" />
                )}
                Retry Failed Images ({failedImageTasksCount})
              </Button>

              <Button
                size="sm"
                variant="outline"
                disabled={busyAction !== null}
                onClick={() => void callImageEnrichApi("generate_report")}
                className="h-8 border-cyan-400/40 bg-gradient-to-r from-indigo-500/15 to-cyan-500/15 text-cyan-200 hover:from-indigo-500/25 hover:to-cyan-500/25 text-xs"
              >
                {busyAction === "generate_report" ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="size-3.5 mr-1.5" />
                )}
                Generate Final Report
              </Button>
            </div>
          </div>

          {/* Dedicated Quick Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {[
              { id: "flagged", label: `All Flagged (${reports.length})` },
              { id: "missing_banner", label: `Missing Banner Artists (${kpiMetrics.missingBanner})` },
              { id: "missing_cover", label: `Missing Cover Artists (${kpiMetrics.missingCover})` },
              { id: "invalid_url", label: `Broken Image Detection (${kpiMetrics.brokenImages})` },
              { id: "duplicate_any", label: `Duplicate Image Detection (${kpiMetrics.duplicateImages})` },
              { id: "staged_ready", label: `Staged Verified (${stagedImagesByArtist.size})` },
              { id: "complete", label: `Complete (${kpiMetrics.completeProfiles})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setIssueFilter(pill.id);
                  setPage(1);
                }}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  issueFilter === pill.id
                    ? "border-cyan-400 bg-cyan-500/15 text-cyan-200"
                    : "border-[#263451] bg-[#0D1224] text-[#8291AA] hover:text-[#F8FAFC]"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Select
              value={issueFilter}
              onValueChange={(v) => {
                setIssueFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-60 bg-[#0D1224] border-[#263451] text-xs">
                <SelectValue placeholder="Filter missing image type" />
              </SelectTrigger>
              <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
                <SelectItem value="flagged">Flagged Artists ({reports.length})</SelectItem>
                <SelectItem value="all">All Active Artists ({artists.length})</SelectItem>
                <SelectItem value="complete">Complete &amp; Distinct ({kpiMetrics.completeProfiles})</SelectItem>
                <SelectItem value="staged_ready">With Staged Discovery ({stagedImagesByArtist.size})</SelectItem>
                <SelectItem value="missing_photo">Missing Profile Photo</SelectItem>
                <SelectItem value="missing_banner">Missing Banner Artists ({kpiMetrics.missingBanner})</SelectItem>
                <SelectItem value="missing_cover">Missing Cover Artists ({kpiMetrics.missingCover})</SelectItem>
                <SelectItem value="duplicate_any">Duplicate Image Detection ({kpiMetrics.duplicateImages})</SelectItem>
                <SelectItem value="self_reused_asset">Same-Artist Asset Reuse</SelectItem>
                <SelectItem value="cross_artist_duplicate">Cross-Artist Shared</SelectItem>
                <SelectItem value="invalid_url">Broken / Invalid URL Detection</SelectItem>
              </SelectContent>
            </Select>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-cyan-400/70" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search artist name..."
                className="h-9 pl-8 text-xs bg-[#0D1224] border-[#263451]"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-4 space-y-2.5">
          {paginated.length === 0 ? (
            <div className="rounded-xl border border-[#263451] bg-[#0D1224]/60 py-10 text-center text-xs text-emerald-300">
              No artists match the current image filter.
            </div>
          ) : (
            paginated.map(({ artist, rep, staged, batchVerify }) => (
              <div
                key={artist.id}
                className="rounded-xl border border-[#263451] bg-[#0D1224]/75 p-3 space-y-2.5"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-[#F8FAFC] truncate">
                        {artist.name}
                      </span>
                      {rep ? (
                        rep.issues.map((iss) => (
                          <Badge
                            key={iss}
                            variant="outline"
                            className="border-amber-500/35 bg-amber-500/10 text-amber-200 text-[10px]"
                          >
                            {iss.replace(/_/g, " ")}
                          </Badge>
                        ))
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/35 bg-emerald-500/10 text-emerald-300 text-[10px]"
                        >
                          All 3 Distinct
                        </Badge>
                      )}
                      {batchVerify?.perceptualDuplicate && (
                        <Badge
                          variant="outline"
                          className="border-rose-500/40 bg-rose-500/15 text-rose-300 text-[10px]"
                        >
                          Perceptual Hash Collision
                        </Badge>
                      )}
                    </div>
                    {rep && rep.details.length > 0 && (
                      <p className="text-[11px] text-[#B8C4D9] truncate mt-0.5">
                        {rep.details.join(" • ")}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openComparison(rep, artist)}
                      className="h-8 border-cyan-500/35 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs"
                    >
                      <Eye className="size-3.5 mr-1.5" />
                      Before / After
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void onDetectArtistById(artist.id)}
                      className="h-8 border-indigo-500/35 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/20 text-xs"
                    >
                      <Wand2 className="size-3.5 mr-1.5" />
                      Find Verified
                    </Button>
                  </div>
                </div>

                {/* Slot-by-Slot Before/After, Dimensions, Aspect Ratio, Source, Cloudinary & Supabase Status */}
                <div className="grid gap-2.5 md:grid-cols-3">
                  {SLOT_META.map(({ field, label }) => {
                    const currentUrl = artist[field];
                    const stagedRow = staged[field];
                    const slotStatus = getSlotStatus(artist, rep, staged, batchVerify, field);
                    const telemetry = getSlotTelemetry(artist, stagedRow, batchVerify, field);
                    const isWide = field !== "photo_url";

                    return (
                      <div
                        key={field}
                        className="rounded-lg border border-[#263451]/90 bg-[#111A32]/70 p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-[#F8FAFC]">{label}</span>
                          <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${slotStatus.tone}`}>
                            {slotStatus.label}
                          </Badge>
                        </div>

                        {/* Before vs After visual strip */}
                        <div className="flex items-center gap-2">
                          <div
                            className={`relative shrink-0 overflow-hidden rounded border border-[#263451] bg-[#080B16] ${
                              isWide ? "h-12 w-20" : "size-12"
                            }`}
                          >
                            {currentUrl ? (
                              <SafeImage
                                src={currentUrl}
                                alt={`${artist.name} ${label} current`}
                                fill
                                className="object-cover"
                                sizes="80px"
                              />
                            ) : (
                              <div className="grid size-full place-items-center text-rose-300/80">
                                <ImageOff className="size-4" />
                              </div>
                            )}
                          </div>

                          {stagedRow?.detected_value && (
                            <>
                              <ArrowRight className="size-3.5 text-cyan-400 shrink-0" />
                              <div
                                className={`relative shrink-0 overflow-hidden rounded border border-cyan-500/50 bg-[#080B16] ${
                                  isWide ? "h-12 w-20" : "size-12"
                                }`}
                              >
                                <SafeImage
                                  src={stagedRow.detected_value}
                                  alt={`${artist.name} ${label} candidate`}
                                  fill
                                  className="object-cover"
                                  sizes="80px"
                                />
                              </div>
                            </>
                          )}

                          <div className="min-w-0 flex-1 space-y-1">
                            {stagedRow?.source ? (
                              <div className="flex items-center gap-1 text-[10px] text-cyan-300">
                                <span className="truncate font-medium">
                                  {stagedRow.source} ({Math.round(stagedRow.confidence * 100)}%)
                                </span>
                                {stagedRow.source_url && (
                                  <a
                                    href={stagedRow.source_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-cyan-300 hover:text-cyan-100 shrink-0"
                                    title="Open image verification source"
                                  >
                                    <ExternalLink className="size-3" />
                                  </a>
                                )}
                              </div>
                            ) : (
                              <p className="text-[10px] text-[#8291AA] truncate">
                                {currentUrl ? "Verified in catalogue" : "No URL saved"}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Dimensions / Aspect / Cloudinary / Supabase Status */}
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="outline" className={`text-[9px] px-1.5 py-0 gap-1 ${telemetry.ratioTone}`}>
                            <Maximize2 className="size-2.5" />
                            {telemetry.ratioLabel}
                          </Badge>
                          <Badge variant="outline" className={`text-[9px] px-1.5 py-0 gap-1 ${telemetry.cloudinaryTone}`}>
                            <Cloud className="size-2.5" />
                            {telemetry.cloudinaryLabel}
                          </Badge>
                          <Badge variant="outline" className={`text-[9px] px-1.5 py-0 gap-1 ${telemetry.supabaseTone}`}>
                            <Database className="size-2.5" />
                            {telemetry.supabaseLabel}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-[#8291AA]">
              <span>
                Page {currentPage} of {totalPages} ({rows.length} artists)
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-7 border-[#263451] bg-[#0D1224] text-xs"
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-7 border-[#263451] bg-[#0D1224] text-xs"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Before/After Image Comparison Dialog */}
      <Dialog open={Boolean(compareTarget)} onOpenChange={(o) => !o && setCompareTarget(null)}>
        <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto bg-[#080B16] border-[#263451] text-[#F8FAFC]">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <ShieldAlert className="size-4 text-cyan-300" />
              Before / After Image Verification — {compareTarget?.artist_name}
            </DialogTitle>
            <DialogDescription className="text-[#8291AA]">
              Inspects live HTTP status, 16:9 aspect ratio, dimensions, source verification, Cloudinary upload, and Supabase persistence.
            </DialogDescription>
          </DialogHeader>

          {compareTarget && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                {SLOT_META.map(({ field, label }) => {
                  const url = compareTarget[field];
                  const probe = probeData?.[field];
                  const stagedCandidate = stagedImagesByArtist.get(compareTarget.artist_id)?.[field];
                  const liveBatch = batchVerifyMap[compareTarget.artist_id]?.slots?.[field];
                  const payload = (stagedCandidate?.detected_payload || {}) as Record<string, unknown>;
                  const candW = typeof payload.verified_width === "number" ? payload.verified_width : null;
                  const candH = typeof payload.verified_height === "number" ? payload.verified_height : null;

                  return (
                    <div
                      key={field}
                      className="rounded-xl border border-[#263451] bg-[#111A32] p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">{label}</span>
                        {probe && (
                          <Badge
                            variant="outline"
                            className={
                              probe.reachable
                                ? "border-emerald-500/40 text-emerald-300 text-[10px]"
                                : "border-rose-500/40 text-rose-300 text-[10px]"
                            }
                          >
                            {probe.reachable ? `HTTP ${probe.statusCode}` : probe.error || "Broken"}
                          </Badge>
                        )}
                      </div>

                      <div className="space-y-1">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-[#8291AA]">
                          Before (Current Supabase)
                        </p>
                        <div
                          className={`relative w-full overflow-hidden rounded-lg border border-[#263451] bg-[#0D1224] ${
                            field === "photo_url" ? "aspect-square" : "aspect-video"
                          }`}
                        >
                          {url ? (
                            <SafeImage
                              src={url}
                              alt={label}
                              fill
                              className="object-cover"
                              sizes="260px"
                            />
                          ) : (
                            <div className="grid size-full place-items-center text-xs text-[#8291AA]">
                              Blank
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          <Badge
                            variant="outline"
                            className={`text-[9px] ${
                              url?.includes("res.cloudinary.com")
                                ? "border-emerald-500/35 text-emerald-300"
                                : "border-[#263451] text-[#8291AA]"
                            }`}
                          >
                            {url?.includes("res.cloudinary.com") ? "Cloudinary" : url ? "External" : "No Asset"}
                          </Badge>
                          {liveBatch?.width && liveBatch?.height && (
                            <Badge variant="outline" className="text-[9px] border-cyan-500/35 text-cyan-300">
                              {liveBatch.width}×{liveBatch.height}
                            </Badge>
                          )}
                        </div>
                      </div>

                      {stagedCandidate?.detected_value && (
                        <div className="rounded-lg border border-cyan-500/35 bg-cyan-500/10 p-2 space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[10px] font-medium text-cyan-300 truncate">
                              After ({stagedCandidate.source} • {Math.round(stagedCandidate.confidence * 100)}%)
                            </p>
                            {stagedCandidate.source_url && (
                              <a
                                href={stagedCandidate.source_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-cyan-300 hover:text-cyan-100 shrink-0"
                              >
                                <ExternalLink className="size-3" />
                              </a>
                            )}
                          </div>
                          <div className="relative aspect-video w-full overflow-hidden rounded border border-cyan-500/30 bg-[#080B16]">
                            <SafeImage
                              src={stagedCandidate.detected_value}
                              alt="Staged candidate"
                              fill
                              className="object-cover"
                              sizes="240px"
                            />
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {candW && candH && (
                              <Badge variant="outline" className="text-[9px] border-cyan-500/35 text-cyan-200">
                                {candW}×{candH} ({Number((candW / candH).toFixed(2))}:1)
                              </Badge>
                            )}
                            <Badge variant="outline" className="text-[9px] border-indigo-500/35 text-indigo-200">
                              {stagedCandidate.detected_value.includes("res.cloudinary.com")
                                ? "Cloudinary Ready"
                                : "Uploads on Apply"}
                            </Badge>
                          </div>
                        </div>
                      )}

                      {url && field !== "photo_url" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={clearingField !== null}
                          onClick={() => void clearImageFields(compareTarget.artist_id, [field])}
                          className="w-full h-7 border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-[11px]"
                        >
                          <Trash2 className="size-3 mr-1" />
                          Clear {label}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              {compareTarget.shared_with_artists.length > 0 && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                    <AlertTriangle className="size-4" /> Cross-Artist Image Collision Detected
                  </div>
                  {compareTarget.shared_with_artists.map((s, idx) => (
                    <p key={idx} className="text-xs text-rose-200">
                      • Shared with <strong>{s.artist_name}</strong> ({s.field}):{" "}
                      <span className="font-mono text-[10px] break-all">{s.shared_url}</span>
                    </p>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-[#263451] bg-[#111A32]/70 p-3 text-xs text-[#B8C4D9] space-y-1">
                {compareTarget.details.map((d, i) => (
                  <p key={i} className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-cyan-400 shrink-0" /> {d}
                  </p>
                ))}
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            {compareTarget && (
              <>
                <Button
                  variant="outline"
                  disabled={probing}
                  onClick={() => void runLiveProbe(compareTarget.artist_id)}
                  className="border-cyan-500/35 bg-cyan-500/10 text-cyan-300"
                >
                  {probing && <Loader2 className="size-3.5 mr-1.5 animate-spin" />}
                  Verify Live HTTP URLs
                </Button>
                {compareTarget.issues.includes("self_reused_asset") && (
                  <Button
                    variant="outline"
                    disabled={clearingField !== null}
                    onClick={() =>
                      void clearImageFields(compareTarget.artist_id, [
                        "banner_url",
                        "cover_image_url",
                      ])
                    }
                    className="border-amber-500/35 bg-amber-500/10 text-amber-200"
                  >
                    <Trash2 className="size-3.5 mr-1.5" />
                    Clear Reused Banner &amp; Cover
                  </Button>
                )}
              </>
            )}
            <Button variant="ghost" onClick={() => setCompareTarget(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview All Changes Dialog */}
      <Dialog open={previewAllOpen} onOpenChange={setPreviewAllOpen}>
        <DialogContent className="max-w-4xl max-h-[88vh] bg-[#080B16] border-[#263451] text-[#F8FAFC]">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <Eye className="size-4 text-cyan-300" />
              Preview All Staged Image Changes ({previewItems.length})
            </DialogTitle>
            <DialogDescription className="text-[#8291AA]">
              Review Before/After previews, dimensions, 16:9 aspect ratio validation, source verification, and Cloudinary readiness before applying.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[55vh] pr-3">
            {previewItems.length === 0 ? (
              <div className="rounded-xl border border-[#263451] bg-[#111A32]/60 py-10 text-center text-xs text-[#8291AA]">
                No staged image candidates currently pending. Click &ldquo;Find Verified Images&rdquo; to discover missing banners &amp; covers.
              </div>
            ) : (
              <div className="space-y-3">
                {previewItems.map((item) => (
                  <div
                    key={item.resultId}
                    className="rounded-xl border border-[#263451] bg-[#111A32]/80 p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{item.artistName}</span>
                        <Badge variant="outline" className="border-indigo-500/35 text-indigo-200 text-[10px]">
                          {item.slot === "banner_url"
                            ? "Banner Image"
                            : item.slot === "cover_image_url"
                              ? "Cover Image"
                              : "Profile Photo"}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={
                            item.aspectRatioStatus === "valid"
                              ? "border-emerald-500/40 text-emerald-300 text-[10px]"
                              : "border-amber-500/40 text-amber-200 text-[10px]"
                          }
                        >
                          {item.aspectRatioMessage}
                        </Badge>
                        <Badge variant="outline" className="border-cyan-500/35 text-cyan-300 text-[10px]">
                          {item.source} ({Math.round(item.confidence * 100)}%)
                        </Badge>
                        <Badge variant="outline" className="border-indigo-500/35 text-indigo-200 text-[10px]">
                          {item.cloudinaryStatus === "uploaded" ? "Cloudinary OK" : "Uploads to Cloudinary"}
                        </Badge>
                      </div>
                    </div>

                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                      <div className="space-y-1">
                        <p className="text-[10px] text-[#8291AA]">Before</p>
                        <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-[#263451] bg-[#080B16]">
                          {item.beforeUrl ? (
                            <SafeImage src={item.beforeUrl} alt="Before" fill className="object-cover" sizes="240px" />
                          ) : (
                            <div className="grid size-full place-items-center text-xs text-rose-300">Blank</div>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="size-4 text-cyan-400" />
                      <div className="space-y-1">
                        <p className="text-[10px] text-cyan-300 flex items-center gap-1">
                          After (16:9 Verified)
                          {item.sourceUrl && (
                            <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="hover:text-cyan-100">
                              <ExternalLink className="size-3" />
                            </a>
                          )}
                        </p>
                        <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-cyan-500/40 bg-[#080B16]">
                          {item.afterUrl && (
                            <SafeImage src={item.afterUrl} alt="After" fill className="object-cover" sizes="240px" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setPreviewAllOpen(false)}>
              Close
            </Button>
            {previewItems.length > 0 && (
              <Button
                disabled={busyAction !== null}
                onClick={async () => {
                  setPreviewAllOpen(false);
                  await callImageEnrichApi("apply_verified", {
                    resultIds: previewItems.slice(0, 30).map((p) => p.resultId),
                  });
                }}
                className="bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs"
              >
                <UploadCloud className="size-3.5 mr-1.5" />
                Apply Verified Batch ({Math.min(30, previewItems.length)})
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Final Database-Backed Audit Report Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] bg-[#080B16] border-[#263451] text-[#F8FAFC]">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <FileSpreadsheet className="size-4 text-cyan-300" />
              Final Database-Backed Image Audit Report
            </DialogTitle>
            <DialogDescription className="text-[#8291AA]">
              Live snapshot computed directly from Supabase artists, Cloudinary public IDs, and verification metadata.
            </DialogDescription>
          </DialogHeader>

          {finalReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { label: "Artists Audited", val: finalReport.summary.artistsAudited, cls: "text-[#F8FAFC]" },
                  { label: "Complete & Distinct", val: finalReport.summary.completeDistinct, cls: "text-emerald-300" },
                  { label: "Missing Banners", val: finalReport.summary.missingBanners, cls: "text-amber-300" },
                  { label: "Missing Covers", val: finalReport.summary.missingCovers, cls: "text-amber-200" },
                  { label: "Duplicates / Invalid", val: finalReport.summary.duplicatesDetected + finalReport.summary.invalidUrls, cls: "text-rose-300" },
                ].map((m) => (
                  <div key={m.label} className="rounded-lg border border-[#263451] bg-[#111A32] p-2.5">
                    <p className={`font-mono text-lg font-bold ${m.cls}`}>{m.val}</p>
                    <p className="text-[10px] text-[#8291AA]">{m.label}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {[
                    { id: "incomplete", label: "Incomplete / Blank" },
                    { id: "verified", label: "Cloudinary + Supabase Verified" },
                    { id: "all", label: `All (${finalReport.rows.length})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setReportFilter(f.id as "all" | "incomplete" | "verified")}
                      className={`rounded-md border px-2.5 py-1 text-[11px] ${
                        reportFilter === f.id
                          ? "border-cyan-400 bg-cyan-500/15 text-cyan-200"
                          : "border-[#263451] bg-[#111A32] text-[#8291AA]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={exportFinalReportCsv}
                  className="h-7 border-cyan-500/35 bg-cyan-500/10 text-cyan-300 text-xs"
                >
                  <Download className="size-3.5 mr-1.5" />
                  Export CSV
                </Button>
              </div>

              <ScrollArea className="h-[46vh] rounded-lg border border-[#263451]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#111A32] text-[#B8C4D9] border-b border-[#263451]">
                    <tr>
                      <th className="p-2.5">Artist Name</th>
                      <th className="p-2.5">Banner Status</th>
                      <th className="p-2.5">Cover Status</th>
                      <th className="p-2.5">Source</th>
                      <th className="p-2.5">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#263451]/60">
                    {filteredReportRows.slice(0, 250).map((row) => (
                      <tr key={row.artistId} className="hover:bg-[#111A32]/50">
                        <td className="p-2.5 font-medium text-[#F8FAFC]">{row.artistName}</td>
                        <td className="p-2.5 text-[#B8C4D9]">{row.bannerStatus}</td>
                        <td className="p-2.5 text-[#B8C4D9]">{row.coverStatus}</td>
                        <td className="p-2.5 text-[11px] text-cyan-300">
                          B: {row.bannerSource} / C: {row.coverSource}
                        </td>
                        <td className="p-2.5">
                          <Badge
                            variant="outline"
                            className={
                              row.verification === "Cloudinary + Supabase Verified"
                                ? "border-emerald-500/40 text-emerald-300 text-[10px]"
                                : "border-amber-500/40 text-amber-200 text-[10px]"
                            }
                          >
                            {row.verification}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollArea>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setReportOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
