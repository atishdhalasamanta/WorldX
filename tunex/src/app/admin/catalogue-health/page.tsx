"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Music2,
  Video,
  FileText,
  ImageOff,
  Copy,
  Users,
  ExternalLink,
  Search,
} from "lucide-react";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { AdminSection } from "../components/AdminSection";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

interface CatalogueHealthMetrics {
  totalSongs: number;
  publishedSongs: number;
  unpublishedSongs: number;
  validAudioCount: number;
  brokenAudioCount: number;
  videoEnabledCount: number;
  videoClaimedWithoutUrlCount: number;
  lrcLyricsCount: number;
  plainLyricsCount: number;
  missingLyricsCount: number;
  missingCoverCount: number;
  missingGenreCount: number;
  missingMoodCount: number;
  missingLanguageCount: number;
  missingDurationCount: number;
  downloadRestrictedCount: number;
  totalArtists: number;
  verifiedArtistsCount: number;
  artistsMissingPhotoCount: number;
  duplicateSongGroupsCount: number;
  duplicateArtistGroupsCount: number;
}

interface CatalogueIssue {
  id: string;
  title: string;
  artist: string;
  published: boolean;
  problems: string[];
  severity: "critical" | "warning" | "info";
}

interface CatalogueHealthResponse {
  success: boolean;
  healthScore: number;
  metrics: CatalogueHealthMetrics;
  issues: CatalogueIssue[];
  duplicateSongs: Array<Array<{ id: string; title: string; artist: string }>>;
  duplicateArtists: Array<Array<{ id: string; name: string }>>;
  scannedAt: string;
  error?: string;
}

export default function AdminCatalogueHealthPage() {
  const [data, setData] = useState<CatalogueHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterText, setFilterText] = useState("");
  const [severityFilter, setSeverityFilter] = useState<"all" | "critical" | "warning" | "info">("all");

  const loadDiagnostics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/catalogue-health", {
        cache: "no-store",
        credentials: "include",
      });
      const json = (await res.json()) as CatalogueHealthResponse;
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to load catalogue diagnostics");
      }
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load catalogue health");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadDiagnostics();
    }, 0);
    return () => clearTimeout(id);
  }, [loadDiagnostics]);

  const filteredIssues = useMemo(() => {
    if (!data?.issues) return [];
    const q = filterText.trim().toLowerCase();
    return data.issues.filter((item) => {
      if (severityFilter !== "all" && item.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.artist.toLowerCase().includes(q) ||
        item.problems.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [data, filterText, severityFilter]);

  const metrics = data?.metrics;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Catalogue Health & Diagnostics"
        description="Real-time audit of audio streams, lyrics synchronization coverage, video availability, metadata gaps, and duplicate records."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Catalogue & Studio" },
          { label: "Catalogue Health" },
        ]}
        actions={
          <Button
            onClick={() => void loadDiagnostics()}
            disabled={loading}
            className="gap-2 bg-gradient-to-r from-indigo-500 to-cyan-500 text-white hover:opacity-90"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Re-scan Catalogue
          </Button>
        }
      />

      {error && (
        <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/40 p-4 text-sm text-cyan-100">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl bg-[#111A32]/70" />
          ))}
        </div>
      ) : (
        metrics &&
        data && (
          <>
            {/* Overview Score & Core Totals */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-cyan-500/25 bg-[#0d1224]/80 p-5">
                <div className="flex items-center justify-between text-xs uppercase tracking-wider text-cyan-300/80">
                  <span>Catalogue Health Score</span>
                  <ShieldCheck className="h-4 w-4 text-cyan-400" />
                </div>
                <p className="mt-2 text-3xl font-bold text-white">{data.healthScore}%</p>
                <p className="mt-1 text-xs text-indigo-200/70">
                  Scanned {metrics.totalSongs} tracks &amp; {metrics.totalArtists} artists
                </p>
              </div>

              <div className="rounded-2xl border border-indigo-500/25 bg-[#0d1224]/80 p-5">
                <div className="flex items-center justify-between text-xs uppercase tracking-wider text-indigo-300/80">
                  <span>Audio Stream Health</span>
                  <Music2 className="h-4 w-4 text-indigo-400" />
                </div>
                <p className="mt-2 text-3xl font-bold text-white">
                  {metrics.validAudioCount}/{metrics.totalSongs}
                </p>
                <p className="mt-1 text-xs text-cyan-200/70">
                  {metrics.brokenAudioCount} broken/missing URLs • {metrics.unpublishedSongs} drafts
                </p>
              </div>

              <div className="rounded-2xl border border-cyan-500/25 bg-[#0d1224]/80 p-5">
                <div className="flex items-center justify-between text-xs uppercase tracking-wider text-cyan-300/80">
                  <span>Lyrics Coverage</span>
                  <FileText className="h-4 w-4 text-cyan-400" />
                </div>
                <p className="mt-2 text-3xl font-bold text-white">
                  {metrics.lrcLyricsCount + metrics.plainLyricsCount}/{metrics.totalSongs}
                </p>
                <p className="mt-1 text-xs text-indigo-200/70">
                  {metrics.lrcLyricsCount} LRC timed • {metrics.plainLyricsCount} plain •{" "}
                  {metrics.missingLyricsCount} missing
                </p>
              </div>

              <div className="rounded-2xl border border-indigo-500/25 bg-[#0d1224]/80 p-5">
                <div className="flex items-center justify-between text-xs uppercase tracking-wider text-indigo-300/80">
                  <span>Video &amp; Assets</span>
                  <Video className="h-4 w-4 text-indigo-400" />
                </div>
                <p className="mt-2 text-3xl font-bold text-white">{metrics.videoEnabledCount}</p>
                <p className="mt-1 text-xs text-cyan-200/70">
                  Valid video tracks • {metrics.videoClaimedWithoutUrlCount} missing video URL
                </p>
              </div>
            </div>

            {/* Metadata Breakdown */}
            <AdminSection
              title="Metadata & Duplicate Signals"
              description="Live counts of missing metadata attributes across published and draft tracks."
            >
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: "Missing Cover", value: metrics.missingCoverCount, icon: ImageOff },
                  { label: "Missing Genre", value: metrics.missingGenreCount, icon: AlertTriangle },
                  { label: "Missing Mood", value: metrics.missingMoodCount, icon: AlertTriangle },
                  { label: "Missing Language", value: metrics.missingLanguageCount, icon: AlertTriangle },
                  { label: "Dup Song Groups", value: metrics.duplicateSongGroupsCount, icon: Copy },
                  { label: "Dup Artist Groups", value: metrics.duplicateArtistGroupsCount, icon: Users },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-indigo-500/20 bg-[#080b16]/70 p-3.5"
                    >
                      <div className="flex items-center justify-between text-[11px] text-indigo-200/70">
                        <span>{stat.label}</span>
                        <Icon className="h-3.5 w-3.5 text-cyan-400" />
                      </div>
                      <p className="mt-1.5 text-xl font-semibold text-white">{stat.value}</p>
                    </div>
                  );
                })}
              </div>
            </AdminSection>

            {/* Track Diagnostics Table */}
            <AdminSection
              title="Track Diagnostics"
              description="Tracks needing metadata enrichment, lyrics, or stream repair."
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-cyan-400/70" />
                  <Input
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder="Filter by track, artist, or issue..."
                    className="border-indigo-500/30 bg-[#080b16] pl-9 text-sm text-white"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {(["all", "critical", "warning", "info"] as const).map((sev) => (
                    <Button
                      key={sev}
                      type="button"
                      size="sm"
                      variant={severityFilter === sev ? "default" : "outline"}
                      onClick={() => setSeverityFilter(sev)}
                      className={
                        severityFilter === sev
                          ? "bg-indigo-600 text-white"
                          : "border-indigo-500/30 bg-[#080b16] text-indigo-200 hover:bg-indigo-500/20"
                      }
                    >
                      {sev.charAt(0).toUpperCase() + sev.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>

              {filteredIssues.length === 0 ? (
                <div className="flex items-center gap-3 rounded-xl border border-cyan-500/20 bg-cyan-950/20 p-5 text-sm text-cyan-100">
                  <CheckCircle2 className="h-5 w-5 text-cyan-400" />
                  <span>No tracks match the current diagnostic filter.</span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredIssues.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-500/20 bg-[#080b16]/80 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-semibold text-white">{item.title}</span>
                          <span className="text-xs text-cyan-200/70">by {item.artist}</span>
                          <Badge
                            variant="outline"
                            className={
                              item.severity === "critical"
                                ? "border-indigo-400 bg-indigo-500/20 text-indigo-200"
                                : item.severity === "warning"
                                ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                                : "border-slate-500/40 bg-slate-800/40 text-slate-300"
                            }
                          >
                            {item.severity}
                          </Badge>
                          {!item.published && (
                            <Badge variant="outline" className="border-indigo-500/30 text-indigo-300">
                              Draft
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {item.problems.map((p) => (
                            <span
                              key={p}
                              className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-[11px] text-cyan-200"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      </div>
                      <Link
                        href={`/admin/songs?q=${encodeURIComponent(item.title)}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
                      >
                        <span>Inspect Track</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </AdminSection>

            {/* Duplicate Groups */}
            {(data.duplicateSongs.length > 0 || data.duplicateArtists.length > 0) && (
              <AdminSection
                title="Potential Duplicate Records"
                description="Matched by normalized title/artist or artist name."
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-indigo-500/20 bg-[#080b16]/70 p-4">
                    <h3 className="text-sm font-semibold text-cyan-200">Duplicate Songs</h3>
                    {data.duplicateSongs.length === 0 ? (
                      <p className="text-xs text-indigo-200/60">No duplicate song groups detected.</p>
                    ) : (
                      data.duplicateSongs.map((group, idx) => (
                        <div key={idx} className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5 text-xs">
                          <p className="font-medium text-white">
                            {group[0]?.title} — {group[0]?.artist}
                          </p>
                          <p className="text-cyan-300/70">{group.length} matching records</p>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="space-y-2 rounded-xl border border-indigo-500/20 bg-[#080b16]/70 p-4">
                    <h3 className="text-sm font-semibold text-cyan-200">Duplicate Artists</h3>
                    {data.duplicateArtists.length === 0 ? (
                      <p className="text-xs text-indigo-200/60">No duplicate artist names detected.</p>
                    ) : (
                      data.duplicateArtists.map((group, idx) => (
                        <div key={idx} className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5 text-xs">
                          <p className="font-medium text-white">{group[0]?.name}</p>
                          <p className="text-cyan-300/70">{group.length} matching records</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </AdminSection>
            )}
          </>
        )
      )}
    </div>
  );
}
