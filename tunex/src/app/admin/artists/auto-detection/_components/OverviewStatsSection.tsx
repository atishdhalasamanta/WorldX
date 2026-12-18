"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Sparkles,
  Clock,
  ShieldCheck,
  ImageOff,
  FileText,
  Layers,
  Globe,
  Link2Off,
  Copy,
  AlertOctagon,
  Image as ImageIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/utils";
import type {
  AutoDetectionFilterKey,
  AutoDetectionMetrics,
  CommandCenterTab,
  WorkflowStatusKey,
} from "./types";

interface StatCardDef {
  id: string;
  label: string;
  value: number;
  sublabel: string;
  icon: typeof Users;
  accent: string;
  activeBorder: string;
  onClick: () => void;
  isActive?: boolean;
}

const chartConfig = {
  complete: {
    label: "Populated",
    color: "#06B6D4",
  },
  missing: {
    label: "Missing",
    color: "#6366F1",
  },
} satisfies ChartConfig;

export function OverviewStatsSection({
  metrics,
  activeTab,
  activeFilter,
  statusFilter,
  onSelectStat,
}: {
  metrics: AutoDetectionMetrics | undefined;
  activeTab: CommandCenterTab;
  activeFilter: AutoDetectionFilterKey;
  statusFilter: WorkflowStatusKey;
  onSelectStat: (opts: {
    tab: CommandCenterTab;
    filter?: AutoDetectionFilterKey;
    status?: WorkflowStatusKey;
    field?:
      | "all"
      | "photo_url"
      | "banner_url"
      | "cover_image_url"
      | "bio"
      | "country"
      | "genres"
      | "instagram_url"
      | "facebook_url"
      | "twitter_url"
      | "youtube_url"
      | "website_url"
      | "threads_url";
  }) => void;
}) {
  const cards: StatCardDef[] = useMemo(() => {
    const m = metrics;
    return [
      {
        id: "total",
        label: "Total Artists",
        value: m?.totalArtists ?? 0,
        sublabel: `${m?.completeArtistsCount ?? 0} complete`,
        icon: Users,
        accent: "text-indigo-300 border-indigo-500/30 bg-indigo-500/10",
        activeBorder: "border-indigo-400 ring-1 ring-indigo-400/40",
        isActive: activeTab === "artists" && activeFilter === "all" && statusFilter === "all",
        onClick: () => onSelectStat({ tab: "artists", filter: "all", status: "all", field: "all" }),
      },
      {
        id: "detected",
        label: "Detected Artists",
        value: m?.detectedArtistsCount ?? 0,
        sublabel: `${m?.autoCreatedCount ?? 0} auto-created`,
        icon: Sparkles,
        accent: "text-cyan-300 border-cyan-500/30 bg-cyan-500/10",
        activeBorder: "border-cyan-400 ring-1 ring-cyan-400/40",
        isActive: activeTab === "artists" && activeFilter === "auto_created",
        onClick: () =>
          onSelectStat({ tab: "artists", filter: "auto_created", status: "all", field: "all" }),
      },
      {
        id: "pending_review",
        label: "Pending Review",
        value: m?.pendingReviewCount ?? 0,
        sublabel: `${(m?.resultsByStatus.found ?? 0) + (m?.resultsByStatus.needs_review ?? 0)} staged fields`,
        icon: Clock,
        accent: "text-amber-300 border-amber-500/30 bg-amber-500/10",
        activeBorder: "border-amber-400 ring-1 ring-amber-400/40",
        isActive: activeTab === "artists" && activeFilter === "pending_artist",
        onClick: () =>
          onSelectStat({ tab: "artists", filter: "pending_artist", status: "all", field: "all" }),
      },
      {
        id: "verified",
        label: "Verified Artists",
        value: m?.verifiedArtistsCount ?? 0,
        sublabel: `${m?.unverifiedArtistsCount ?? 0} unverified`,
        icon: ShieldCheck,
        accent: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
        activeBorder: "border-emerald-400 ring-1 ring-emerald-400/40",
        isActive: activeTab === "artists" && activeFilter === "verified_artist",
        onClick: () =>
          onSelectStat({ tab: "artists", filter: "verified_artist", status: "all", field: "all" }),
      },
      {
        id: "missing_photo",
        label: "Missing Profile Images",
        value: m?.missingByField.photo_url ?? 0,
        sublabel: "photo_url blank",
        icon: ImageOff,
        accent: "text-rose-300 border-rose-500/30 bg-rose-500/10",
        activeBorder: "border-rose-400 ring-1 ring-rose-400/40",
        isActive: activeFilter === "missing_photo_url",
        onClick: () =>
          onSelectStat({
            tab: "artists",
            filter: "missing_photo_url",
            status: "all",
            field: "photo_url",
          }),
      },
      {
        id: "missing_banner",
        label: "Missing Banners",
        value: m?.missingByField.banner_url ?? 0,
        sublabel: `${m?.imageIntegritySummary.selfReusedAsset ?? 0} asset reuse`,
        icon: ImageIcon,
        accent: "text-rose-300 border-rose-500/30 bg-rose-500/10",
        activeBorder: "border-rose-400 ring-1 ring-rose-400/40",
        isActive: activeFilter === "missing_banner_url",
        onClick: () =>
          onSelectStat({
            tab: "artists",
            filter: "missing_banner_url",
            status: "all",
            field: "banner_url",
          }),
      },
      {
        id: "missing_cover",
        label: "Missing Covers",
        value: m?.missingByField.cover_image_url ?? 0,
        sublabel: `${m?.imageIntegrityIssuesCount ?? 0} integrity flags`,
        icon: ImageIcon,
        accent: "text-fuchsia-300 border-fuchsia-500/30 bg-fuchsia-500/10",
        activeBorder: "border-fuchsia-400 ring-1 ring-fuchsia-400/40",
        isActive: activeFilter === "missing_cover_image_url" || activeTab === "images",
        onClick: () =>
          onSelectStat({
            tab: (m?.missingByField.cover_image_url ?? 0) > 0 ? "artists" : "images",
            filter: (m?.missingByField.cover_image_url ?? 0) > 0 ? "missing_cover_image_url" : "image_issues",
            status: "all",
            field: (m?.missingByField.cover_image_url ?? 0) > 0 ? "cover_image_url" : "all",
          }),
      },
      {
        id: "missing_bio",
        label: "Missing Bios",
        value: m?.missingByField.bio ?? 0,
        sublabel: "Wikipedia / editorial",
        icon: FileText,
        accent: "text-indigo-300 border-indigo-500/30 bg-indigo-500/10",
        activeBorder: "border-indigo-400 ring-1 ring-indigo-400/40",
        isActive: activeFilter === "missing_bio",
        onClick: () =>
          onSelectStat({ tab: "artists", filter: "missing_bio", status: "all", field: "bio" }),
      },
      {
        id: "missing_genres",
        label: "Missing Genres",
        value: m?.missingByField.genres ?? 0,
        sublabel: "MusicBrainz tags",
        icon: Layers,
        accent: "text-violet-300 border-violet-500/30 bg-violet-500/10",
        activeBorder: "border-violet-400 ring-1 ring-violet-400/40",
        isActive: activeFilter === "missing_genres",
        onClick: () =>
          onSelectStat({ tab: "artists", filter: "missing_genres", status: "all", field: "genres" }),
      },
      {
        id: "missing_country",
        label: "Missing Countries",
        value: m?.missingByField.country ?? 0,
        sublabel: "Origin / area",
        icon: Globe,
        accent: "text-sky-300 border-sky-500/30 bg-sky-500/10",
        activeBorder: "border-sky-400 ring-1 ring-sky-400/40",
        isActive: activeFilter === "missing_country",
        onClick: () =>
          onSelectStat({
            tab: "artists",
            filter: "missing_country",
            status: "all",
            field: "country",
          }),
      },
      {
        id: "missing_socials",
        label: "Missing Social Links",
        value: m?.missingSocialLinksCount ?? 0,
        sublabel: `${m?.unverifiedSocialLinksCount ?? 0} unverified`,
        icon: Link2Off,
        accent: "text-cyan-300 border-cyan-500/30 bg-cyan-500/10",
        activeBorder: "border-cyan-400 ring-1 ring-cyan-400/40",
        isActive: activeFilter === "missing_any_social",
        onClick: () =>
          onSelectStat({
            tab: "artists",
            filter: "missing_any_social",
            status: "all",
            field: "all",
          }),
      },
      {
        id: "duplicates",
        label: "Duplicate Candidates",
        value: m?.duplicatePairsCount ?? 0,
        sublabel: `${m?.duplicateWarningsCount ?? 0} artist alerts`,
        icon: Copy,
        accent: "text-pink-300 border-pink-500/30 bg-pink-500/10",
        activeBorder: "border-pink-400 ring-1 ring-pink-400/40",
        isActive: activeTab === "duplicates" || activeFilter === "duplicate_warnings",
        onClick: () =>
          onSelectStat({
            tab: "duplicates",
            filter: "duplicate_warnings",
            status: "all",
            field: "all",
          }),
      },
      {
        id: "failed",
        label: "Failed Enrichment Tasks",
        value: m?.resultsByStatus.failed ?? 0,
        sublabel: "Retryable queue",
        icon: AlertOctagon,
        accent: "text-red-300 border-red-500/35 bg-red-500/10",
        activeBorder: "border-red-400 ring-1 ring-red-400/40",
        isActive: activeFilter === "failed_tasks" || statusFilter === "failed",
        onClick: () =>
          onSelectStat({
            tab: "queue",
            filter: "all",
            status: "failed",
            field: "all",
          }),
      },
    ];
  }, [metrics, activeTab, activeFilter, statusFilter, onSelectStat]);

  const chartData = useMemo(() => {
    const total = metrics?.totalArtists ?? 0;
    const mb = metrics?.missingByField;
    if (!mb || total === 0) return [];
    const items: Array<{ field: string; missing: number; complete: number }> = [
      { field: "Photo", missing: mb.photo_url, complete: Math.max(0, total - mb.photo_url) },
      { field: "Banner", missing: mb.banner_url, complete: Math.max(0, total - mb.banner_url) },
      { field: "Cover", missing: mb.cover_image_url, complete: Math.max(0, total - mb.cover_image_url) },
      { field: "Bio", missing: mb.bio, complete: Math.max(0, total - mb.bio) },
      { field: "Country", missing: mb.country, complete: Math.max(0, total - mb.country) },
      { field: "Genres", missing: mb.genres, complete: Math.max(0, total - mb.genres) },
      { field: "IG", missing: mb.instagram_url, complete: Math.max(0, total - mb.instagram_url) },
      { field: "FB", missing: mb.facebook_url, complete: Math.max(0, total - mb.facebook_url) },
      { field: "X", missing: mb.twitter_url, complete: Math.max(0, total - mb.twitter_url) },
      { field: "YT", missing: mb.youtube_url, complete: Math.max(0, total - mb.youtube_url) },
      { field: "Web", missing: mb.website_url, complete: Math.max(0, total - mb.website_url) },
      { field: "Threads", missing: mb.threads_url, complete: Math.max(0, total - mb.threads_url) },
    ];
    return items;
  }, [metrics]);

  return (
    <div className="space-y-4">
      {/* 13 Clickable Real-Time KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.button
              key={card.id}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: Math.min(idx * 0.02, 0.25) }}
              onClick={card.onClick}
              className={cn(
                "group relative flex flex-col justify-between rounded-xl border bg-[#111A32]/75 p-3 text-left backdrop-blur-md transition-all hover:bg-[#17213B]/80",
                card.isActive ? card.activeBorder : "border-[#263451] hover:border-cyan-500/40",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cn("inline-flex rounded-lg border p-1.5", card.accent)}>
                  <Icon className="size-3.5" />
                </span>
                <span className="font-display text-xl font-bold tracking-tight text-[#F8FAFC]">
                  {card.value.toLocaleString()}
                </span>
              </div>
              <div className="mt-2">
                <p className="text-[11px] font-semibold text-[#F8FAFC] truncate group-hover:text-cyan-300 transition-colors">
                  {card.label}
                </p>
                <p className="text-[10px] text-[#8291AA] truncate">{card.sublabel}</p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Compact Real Database Telemetry Chart */}
      {chartData.length > 0 && (
        <Card className="border-[#263451] bg-[#111A32]/70 backdrop-blur-md">
          <CardHeader className="pb-2 pt-3.5 px-4 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="font-display text-xs font-semibold uppercase tracking-wider text-cyan-300">
                12-Field Catalogue Coverage Telemetry
              </CardTitle>
              <p className="text-[11px] text-[#8291AA] mt-0.5">
                Live populated vs missing counts across {metrics?.totalArtists ?? 0} active artists
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#B8C4D9]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#06B6D4]" /> Populated
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#6366F1]" /> Missing
              </span>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <ChartContainer config={chartConfig} className="h-[150px] w-full">
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#263451" strokeDasharray="3 3" />
                <XAxis
                  dataKey="field"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#8291AA", fontSize: 10 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#8291AA", fontSize: 10 }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="complete" stackId="a" fill="#06B6D4" radius={[0, 0, 2, 2]} />
                <Bar dataKey="missing" stackId="a" fill="#6366F1" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
