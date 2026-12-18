"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { getReports, getReportStats, updateReportStatus, type Report } from "../actions/reports";
import { getModerationQueue, approveModerationItem, rejectModerationItem } from "../actions/admin-pages";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminPageHeader } from "../components/AdminPageHeader";
import {
  diagnoseMediaIntegrity,
  deleteSong,
  type MediaDiagnosticReport,
} from "../actions/songs";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import Link from "next/link";
import {
  Search,
  CheckCircle,
  XCircle,
  Eye,
  Flag,
  Music2,
  User,
  FileText,
  AlertTriangle,
  ShieldCheck,
  ExternalLink,
  Loader2,
  RefreshCw,
  Trash2,
  Image as ImageIcon,
  UserX,
  FileQuestion,
} from "lucide-react";
export default function AdminReportsPage() {

  interface ModerationItem {
    id: string;
    entity_type: string;
    title: string | null;
    artist: string | null;
    genre: string | null;
    status: string;
    rejection_reason: string | null;
  }

  interface Stats {
    pending: number;
    reviewing: number;
    resolved: number;
    dismissed: number;
  }

  const [reports, setReports] = useState<Report[]>([]);
  const [moderationQueue, setModerationQueue] = useState<ModerationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "reviewing" | "resolved" | "dismissed">("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "song" | "playlist" | "artist" | "comment" | "user">("all");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectingItem, setRejectingItem] = useState<ModerationItem | null>(null);
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [resolveTarget, setResolveTarget] = useState<Report | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [actionTaken, setActionTaken] = useState("");
  const [stats, setStats] = useState<Stats>({ pending: 0, reviewing: 0, resolved: 0, dismissed: 0 });
  const { toast } = useToast();

  const [healthReport, setHealthReport] = useState<MediaDiagnosticReport | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthTab, setHealthTab] = useState<"overview" | "audio" | "covers" | "artists" | "metadata">("overview");
  const [songToDelete, setSongToDelete] = useState<{ id: string; title: string } | null>(null);
  const [deletingSong, setDeletingSong] = useState(false);

  const runHealthAudit = useCallback(async () => {
    setHealthLoading(true);
    try {
      const res = await diagnoseMediaIntegrity();
      setHealthReport(res);
    } catch {
      toast({ title: "Error", description: "Media health check failed", variant: "destructive" });
    } finally {
      setHealthLoading(false);
    }
  }, [toast]);

  const confirmDeleteSong = async () => {
    if (!songToDelete) return;
    setDeletingSong(true);
    try {
      const res = await deleteSong(songToDelete.id);
      if (res.success) {
        toast({ title: "Success", description: `"${songToDelete.title}" deleted.` });
        runHealthAudit();
      }
    } catch {
      toast({ title: "Error", description: "Failed to delete song", variant: "destructive" });
    } finally {
      setDeletingSong(false);
      setSongToDelete(null);
    }
  };

  useEffect(() => {
    let isMounted = true;
    void diagnoseMediaIntegrity()
      .then((res) => {
        if (isMounted) {
          setHealthReport(res);
          setHealthLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          toast({ title: "Error", description: "Media health check failed", variant: "destructive" });
          setHealthLoading(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [toast]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [reportsData, modResult, statsData] = await Promise.all([
          getReports({ status: statusFilter === "all" ? undefined : statusFilter, reported_type: typeFilter === "all" ? undefined : typeFilter }),
          getModerationQueue(),
          getReportStats(),
        ]);
        setReports(reportsData);
        if (modResult.success) setModerationQueue(modResult.data || []);
        setStats(statsData);
      } catch (err) {
        console.error("Failed to load reports:", err);
        toast({ title: "Error", description: "Failed to load reports", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Set up real-time subscription
    const channel = supabase
      .channel('reports-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [statusFilter, typeFilter, toast]);

  const filteredReports = reports.filter((report) =>
    report.reported_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.reason?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.reporter_email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredModeration = moderationQueue.filter((item) =>
    item.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.artist?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.genre?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  async function handleResolveReport(status: "resolved" | "dismissed") {
    if (!resolveTarget) return;
    try {
      await updateReportStatus(resolveTarget.id, status, "admin-id", "Admin Name", "admin@tunex.com", adminNotes, actionTaken);
      setReports((prev) => prev.map((r) => (r.id === resolveTarget.id ? { ...r, status, admin_notes: adminNotes, action_taken: actionTaken } : r)));
      toast({ title: status === "resolved" ? "Report resolved" : "Report dismissed", description: `The report has been ${status === "resolved" ? "resolved" : "dismissed"}.` });
      setResolveDialogOpen(false);
      setResolveTarget(null);
      setAdminNotes("");
      setActionTaken("");
    } catch (err) {
      console.error("Failed to resolve report:", err);
      toast({ title: "Error", description: "Failed to resolve report", variant: "destructive" });
    }
  }

  function openResolveDialog(report: Report) {
    setResolveTarget(report);
    setAdminNotes(report.admin_notes || "");
    setActionTaken(report.action_taken || "");
    setResolveDialogOpen(true);
  }

  async function handleApproveModeration(id: string) {
    const result = await approveModerationItem(id);
    if (result.success) {
      setModerationQueue((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: "approved" } : item))
      );
      toast({ title: "Item approved", description: "The content has been approved." });
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function handleRejectModeration(id: string) {
    const result = await rejectModerationItem(id, rejectReason);
    if (result.success) {
      setModerationQueue((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: "rejected", rejection_reason: rejectReason } : item))
      );
      setRejectDialogOpen(false);
      setRejectReason("");
      setRejectingItem(null);
      toast({ title: "Item rejected", description: "The content has been rejected." });
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-cyan-500/20 text-cyan-400">Pending</Badge>;
      case "reviewing":
        return <Badge className="bg-blue-500/20 text-blue-400">Reviewing</Badge>;
      case "resolved":
        return <Badge className="bg-cyan-500/20 text-cyan-400">Resolved</Badge>;
      case "dismissed":
        return <Badge className="bg-cyan-500/20 text-cyan-400">Dismissed</Badge>;
      default:
        return <Badge className="bg-violet-950/40 text-violet-300/70">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Reports & Moderation"
        description="Inspect reported songs, playlists, abusive comments, and manage the moderation approval pipeline."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Reports" },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/70" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reports and moderation..."
              className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | "pending" | "reviewing" | "resolved" | "dismissed")}
            className="border-violet-500/20 bg-violet-950/40 text-tx-primary px-3 py-2 rounded-md focus:ring-violet-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="reviewing">Reviewing</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "all" | "song" | "playlist" | "artist" | "comment" | "user")}
            className="border-violet-500/20 bg-violet-950/40 text-tx-metadata px-3 py-2 rounded-md focus:ring-violet-500"
          >
            <option value="all">All Types</option>
            <option value="song">Song</option>
            <option value="playlist">Playlist</option>
            <option value="artist">Artist</option>
            <option value="comment">Comment</option>
            <option value="user">User</option>
          </select>
        </div>
        <div className="flex gap-2">
          <div className="rounded-lg bg-cyan-500/10 px-3 py-2">
            <p className="text-xs text-cyan-400">Pending</p>
            <p className="text-lg font-bold text-cyan-300">{stats.pending || 0}</p>
          </div>
          <div className="rounded-lg bg-blue-500/10 px-3 py-2">
            <p className="text-xs text-blue-400">Reviewing</p>
            <p className="text-lg font-bold text-blue-300">{stats.reviewing || 0}</p>
          </div>
          <div className="rounded-lg bg-cyan-500/10 px-3 py-2">
            <p className="text-xs text-cyan-400">Resolved</p>
            <p className="text-lg font-bold text-cyan-300">{stats.resolved || 0}</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="reports" className="space-y-4">
        <TabsList className="bg-violet-950/40 border-violet-500/20">
          <TabsTrigger value="reports" className="data-[state=active]:bg-cyan-600/20 data-[state=active]:text-cyan-300">
            <Flag className="mr-2 size-4" />
            Reports
          </TabsTrigger>
          <TabsTrigger value="moderation" className="data-[state=active]:bg-cyan-600/20 data-[state=active]:text-cyan-300">
            <AlertTriangle className="mr-2 size-4" />
            Moderation Queue
          </TabsTrigger>
          <TabsTrigger value="media-health" className="data-[state=active]:bg-cyan-600/20 data-[state=active]:text-cyan-300">
            <ShieldCheck className="mr-2 size-4" />
            Media Health Monitor
            {healthReport && (healthReport.brokenAudio.length + healthReport.brokenCovers.length > 0) && (
              <Badge variant="outline" className="ml-2 bg-rose-500/20 text-rose-300 border-rose-500/30 text-[10px] px-1.5 py-0">
                {healthReport.brokenAudio.length + healthReport.brokenCovers.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-xl border border-violet-500/20 bg-violet-950/40"
          >
            {loading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full bg-violet-950/30" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-violet-500/20 hover:bg-transparent">
                    <TableHead className="text-violet-300/70">Type</TableHead>
                    <TableHead className="text-violet-300/70">Reported Item</TableHead>
                    <TableHead className="text-violet-300/70">Reason</TableHead>
                    <TableHead className="text-violet-300/70">Reporter</TableHead>
                    <TableHead className="text-violet-300/70">Status</TableHead>
                    <TableHead className="text-right text-violet-300/70">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReports.length > 0 ? (
                    filteredReports.map((report, index) => (
                      <motion.tr
                        key={report.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="border-violet-500/15 hover:bg-violet-950/40 transition-colors"
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {report.reported_type === "song" && <Music2 className="size-4 text-blue-400" />}
                            {report.reported_type === "playlist" && <FileText className="size-4 text-purple-400" />}
                            {report.reported_type === "artist" && <User className="size-4 text-cyan-400" />}
                            {report.reported_type === "comment" && <FileText className="size-4 text-cyan-400" />}
                            {report.reported_type === "user" && <User className="size-4 text-violet-400" />}
                            <span className="text-tx-metadata capitalize">{report.reported_type}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-tx-metadata">{report.reported_name || report.reported_id}</TableCell>
                        <TableCell className="text-violet-200/90">{report.reason}</TableCell>
                        <TableCell className="text-violet-300/70">{report.reporter_email || "anonymous"}</TableCell>
                        <TableCell>{getStatusBadge(report.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {(report.status === "pending" || report.status === "reviewing") && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openResolveDialog(report)}
                                 className="h-8 w-8 text-cyan-400 hover:bg-cyan-500/10"
                              >
                                <CheckCircle className="size-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setSelectedReport(report)}
                              className="h-8 w-8 text-violet-300/70 hover:bg-violet-950/30"
                            >
                              <Eye className="size-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-violet-300/70 py-8">
                        No reports found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </motion.div>
        </TabsContent>

        <TabsContent value="moderation" className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-xl border border-violet-500/20 bg-violet-950/40"
          >
            {loading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full bg-violet-950/30" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-violet-500/20 hover:bg-transparent">
                    <TableHead className="text-violet-300/70">Type</TableHead>
                    <TableHead className="text-violet-300/70">Title</TableHead>
                    <TableHead className="text-violet-300/70">Artist</TableHead>
                    <TableHead className="text-violet-300/70">Genre</TableHead>
                    <TableHead className="text-violet-300/70">Status</TableHead>
                    <TableHead className="text-right text-violet-300/70">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredModeration.length > 0 ? (
                    filteredModeration.map((item, index) => (
                      <motion.tr
                        key={item.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="border-violet-500/15 hover:bg-violet-950/40 transition-colors"
                      >
                        <TableCell>
                          <Badge className={item.entity_type === "song" ? "bg-blue-500/20 text-blue-400" : "bg-purple-500/20 text-purple-400"}>
                            {item.entity_type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-tx-heading">{item.title}</TableCell>
                        <TableCell className="text-violet-200/90">{item.artist || "Unknown"}</TableCell>
                        <TableCell className="text-violet-200/90">{item.genre || "Unknown"}</TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                              item.status === "pending"
                                ? "bg-lime-500/20 text-lime-400"
                                : item.status === "approved"
                                 ? "bg-cyan-500/20 text-cyan-400"
                                 : "bg-cyan-500/20 text-cyan-400"
                            }`}
                          >
                            {item.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          {item.status === "pending" && (
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleApproveModeration(item.id)}
                                 className="h-8 w-8 text-cyan-400 hover:bg-cyan-500/10"
                              >
                                <CheckCircle className="size-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setRejectingItem(item);
                                  setRejectDialogOpen(true);
                                }}
                                className="h-8 w-8 text-cyan-400 hover:bg-cyan-500/10"
                              >
                                <XCircle className="size-4" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </motion.tr>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-violet-300/70 py-8">
                        No items in moderation queue
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </motion.div>
        </TabsContent>

        {/* Tab 3: Media & Catalogue Health Monitor */}
        <TabsContent value="media-health" className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-xl border border-violet-500/20 bg-violet-950/40 p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-violet-500/15">
              <div>
                <h3 className="text-lg font-bold text-tx-heading flex items-center gap-2">
                  <ShieldCheck className="size-5 text-cyan-400" /> Catalogue & Media Integrity Monitor
                </h3>
                <p className="text-xs text-violet-300/60 mt-0.5">
                  Automated validation inspecting media streams, artwork URLs, artist database relationships, and essential metadata across all published tracks.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {healthReport && (
                  <Badge
                    variant="outline"
                    className={
                      healthReport.totalChecked > 0 &&
                      healthReport.healthyCount / healthReport.totalChecked >= 0.9
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-xs px-2.5 py-1"
                        : "bg-amber-500/10 text-amber-400 border-amber-500/30 text-xs px-2.5 py-1"
                    }
                  >
                    {healthReport.totalChecked > 0
                      ? `${Math.round((healthReport.healthyCount / healthReport.totalChecked) * 100)}% Healthy`
                      : "No Data"}
                  </Badge>
                )}
                <Button
                  variant="outline"
                  onClick={runHealthAudit}
                  disabled={healthLoading}
                  className="border-violet-500/20 text-cyan-300 hover:bg-cyan-500/10 text-xs"
                >
                  <RefreshCw className={`size-3.5 mr-1.5 ${healthLoading ? "animate-spin" : ""}`} />
                  Re-audit Catalogue
                </Button>
              </div>
            </div>

            {healthLoading ? (
              <div className="py-20 flex flex-col items-center justify-center text-center">
                <Loader2 className="size-8 animate-spin text-cyan-400 mb-2" />
                <p className="text-xs text-violet-300/70">Scanning catalogue audio URLs, cover art, and metadata...</p>
              </div>
            ) : healthReport ? (
              <div className="space-y-5">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-center">
                  <div className="rounded-xl border border-violet-500/20 bg-black/30 p-3">
                    <span className="text-xl font-bold text-tx-primary">{healthReport.totalChecked}</span>
                    <p className="text-[11px] text-violet-300/60 mt-0.5">Total Songs</p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <span className="text-xl font-bold text-emerald-400">{healthReport.healthyCount}</span>
                    <p className="text-[11px] text-emerald-300/60 mt-0.5">Fully Healthy</p>
                  </div>
                  <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
                    <span className="text-xl font-bold text-rose-400">{healthReport.brokenAudio.length}</span>
                    <p className="text-[11px] text-rose-300/60 mt-0.5">Broken Audio</p>
                  </div>
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                    <span className="text-xl font-bold text-amber-400">{healthReport.brokenCovers.length}</span>
                    <p className="text-[11px] text-amber-300/60 mt-0.5">Broken Covers</p>
                  </div>
                  <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-3">
                    <span className="text-xl font-bold text-violet-300">{healthReport.missingArtists.length}</span>
                    <p className="text-[11px] text-violet-300/60 mt-0.5">Unlinked Artists</p>
                  </div>
                  <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3">
                    <span className="text-xl font-bold text-blue-300">{healthReport.missingMetadata.length}</span>
                    <p className="text-[11px] text-blue-300/60 mt-0.5">Missing Meta</p>
                  </div>
                </div>

                {/* Sub tabs */}
                <Tabs value={healthTab} onValueChange={(val) => setHealthTab(val as typeof healthTab)} className="w-full">
                  <TabsList className="bg-black/40 border border-violet-500/20 p-1 flex flex-wrap gap-1 rounded-xl w-full h-auto">
                    <TabsTrigger value="overview" className="text-xs data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300">
                      Overview
                    </TabsTrigger>
                    <TabsTrigger value="audio" className="text-xs data-[state=active]:bg-rose-500/20 data-[state=active]:text-rose-300">
                      Audio Streams ({healthReport.brokenAudio.length})
                    </TabsTrigger>
                    <TabsTrigger value="covers" className="text-xs data-[state=active]:bg-amber-500/20 data-[state=active]:text-amber-300">
                      Cover Artwork ({healthReport.brokenCovers.length})
                    </TabsTrigger>
                    <TabsTrigger value="artists" className="text-xs data-[state=active]:bg-violet-500/20 data-[state=active]:text-violet-300">
                      Artist Links ({healthReport.missingArtists.length})
                    </TabsTrigger>
                    <TabsTrigger value="metadata" className="text-xs data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-300">
                      Incomplete Metadata ({healthReport.missingMetadata.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="pt-3">
                    {healthReport.brokenAudio.length === 0 &&
                    healthReport.brokenCovers.length === 0 &&
                    healthReport.missingArtists.length === 0 &&
                    healthReport.missingMetadata.length === 0 ? (
                      <div className="p-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-center">
                        <CheckCircle className="size-10 text-emerald-400 mx-auto mb-2" />
                        <p className="text-sm font-bold text-tx-primary">Catalogue 100% Validated</p>
                        <p className="text-xs text-emerald-300/70 mt-1">Every published song has valid stream URLs, cover artwork, verified artist relationships, and complete metadata.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div
                          onClick={() => setHealthTab("audio")}
                          className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 cursor-pointer transition flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2.5">
                            <Music2 className="size-4 text-rose-400" />
                            <div>
                              <p className="font-semibold text-tx-heading">Broken Audio Streams</p>
                              <p className="text-[10px] text-violet-300/60">Songs with missing or unplayable audio URLs</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-rose-500/20 text-rose-300 border-rose-500/30">
                            {healthReport.brokenAudio.length}
                          </Badge>
                        </div>

                        <div
                          onClick={() => setHealthTab("covers")}
                          className="p-3.5 rounded-xl border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 cursor-pointer transition flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2.5">
                            <ImageIcon className="size-4 text-amber-400" />
                            <div>
                              <p className="font-semibold text-tx-heading">Missing / Broken Covers</p>
                              <p className="text-[10px] text-violet-300/60">Songs missing valid album or song artwork</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-amber-500/20 text-amber-300 border-amber-500/30">
                            {healthReport.brokenCovers.length}
                          </Badge>
                        </div>

                        <div
                          onClick={() => setHealthTab("artists")}
                          className="p-3.5 rounded-xl border border-violet-500/20 bg-violet-500/5 hover:bg-violet-500/10 cursor-pointer transition flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2.5">
                            <UserX className="size-4 text-violet-400" />
                            <div>
                              <p className="font-semibold text-tx-heading">Unlinked Artist Entities</p>
                              <p className="text-[10px] text-violet-300/60">Tracks lacking verified row in artist relations</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-violet-500/20 text-violet-300 border-violet-500/30">
                            {healthReport.missingArtists.length}
                          </Badge>
                        </div>

                        <div
                          onClick={() => setHealthTab("metadata")}
                          className="p-3.5 rounded-xl border border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 cursor-pointer transition flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2.5">
                            <FileQuestion className="size-4 text-blue-400" />
                            <div>
                              <p className="font-semibold text-tx-heading">Incomplete Metadata</p>
                              <p className="text-[10px] text-violet-300/60">Gaps in duration, genre, or language</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                            {healthReport.missingMetadata.length}
                          </Badge>
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="audio" className="pt-2">
                    {healthReport.brokenAudio.length === 0 ? (
                      <div className="p-6 text-center text-xs text-emerald-300 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                        No broken audio stream URLs found.
                      </div>
                    ) : (
                      <ScrollArea className="h-80 pr-2">
                        <div className="space-y-2">
                          {healthReport.brokenAudio.map((item) => (
                            <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs gap-3">
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-tx-heading truncate">{item.title}</p>
                                <p className="text-[11px] text-violet-300/60 truncate">{item.artist || "Unknown Artist"}</p>
                                <Badge variant="outline" className="mt-1 text-[10px] bg-rose-500/20 text-rose-300 border-rose-500/30">
                                  {item.issue}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <Link
                                  href={`/admin/songs/${item.id}/edit`}
                                  className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 transition flex items-center gap-1 text-[11px]"
                                >
                                  Fix <ExternalLink className="size-3" />
                                </Link>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setSongToDelete({ id: item.id, title: item.title })}
                                  className="h-7 px-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/20"
                                  title="Delete Track"
                                >
                                  <Trash2 className="size-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </TabsContent>

                  <TabsContent value="covers" className="pt-2">
                    {healthReport.brokenCovers.length === 0 ? (
                      <div className="p-6 text-center text-xs text-emerald-300 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                        All cover artwork links are valid.
                      </div>
                    ) : (
                      <ScrollArea className="h-80 pr-2">
                        <div className="space-y-2">
                          {healthReport.brokenCovers.map((item) => (
                            <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs gap-3">
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-tx-heading truncate">{item.title}</p>
                                <p className="text-[11px] text-violet-300/60 truncate">{item.artist || "Unknown Artist"}</p>
                                <Badge variant="outline" className="mt-1 text-[10px] bg-amber-500/20 text-amber-300 border-amber-500/30">
                                  {item.issue}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <Link
                                  href={`/admin/songs/${item.id}/edit`}
                                  className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 transition flex items-center gap-1 text-[11px]"
                                >
                                  Fix Artwork <ExternalLink className="size-3" />
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </TabsContent>

                  <TabsContent value="artists" className="pt-2">
                    {healthReport.missingArtists.length === 0 ? (
                      <div className="p-6 text-center text-xs text-emerald-300 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                        All songs are linked to verified artist profiles.
                      </div>
                    ) : (
                      <ScrollArea className="h-80 pr-2">
                        <div className="space-y-2">
                          {healthReport.missingArtists.map((item) => (
                            <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-violet-500/10 border border-violet-500/20 text-xs gap-3">
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-tx-heading truncate">{item.title}</p>
                                <p className="text-[11px] text-violet-300/60 truncate">Artist Text: {item.artist}</p>
                                <Badge variant="outline" className="mt-1 text-[10px] bg-violet-500/20 text-violet-300 border-violet-500/30">
                                  {item.issue}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <Link
                                  href={`/admin/songs/${item.id}/edit`}
                                  className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 transition flex items-center gap-1 text-[11px]"
                                >
                                  Link Artist <ExternalLink className="size-3" />
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </TabsContent>

                  <TabsContent value="metadata" className="pt-2">
                    {healthReport.missingMetadata.length === 0 ? (
                      <div className="p-6 text-center text-xs text-emerald-300 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                        All songs have complete metadata entries.
                      </div>
                    ) : (
                      <ScrollArea className="h-80 pr-2">
                        <div className="space-y-2">
                          {healthReport.missingMetadata.map((item) => (
                            <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs gap-3">
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-tx-heading truncate">{item.title}</p>
                                <p className="text-[11px] text-violet-300/60 truncate">{item.artist || "Unknown Artist"}</p>
                                <Badge variant="outline" className="mt-1 text-[10px] bg-blue-500/20 text-blue-300 border-blue-500/30">
                                  {item.issue}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <Link
                                  href={`/admin/songs/${item.id}/edit`}
                                  className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 transition flex items-center gap-1 text-[11px]"
                                >
                                  Edit Metadata <ExternalLink className="size-3" />
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            ) : null}
          </motion.div>
        </TabsContent>
      </Tabs>

      {/* Explicit Confirmation Dialog Before Permanent Deletion */}
      <AlertDialog open={!!songToDelete} onOpenChange={(open) => !open && setSongToDelete(null)}>
        <AlertDialogContent className="bg-[#090618] border-rose-500/30 text-tx-heading max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-rose-400 flex items-center gap-2">
              <AlertTriangle className="size-4" /> Confirm Song Deletion
            </AlertDialogTitle>
            <AlertDialogDescription className="text-violet-200/70 text-xs leading-relaxed">
              Are you sure you want to permanently delete <span className="font-semibold text-white">&quot;{songToDelete?.title}&quot;</span>? This track has broken media assets. This action is irreversible and requires explicit confirmation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel
              disabled={deletingSong}
              className="bg-white/5 border-violet-500/20 text-tx-heading hover:bg-white/10 text-xs"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDeleteSong();
              }}
              disabled={deletingSong}
              className="bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs"
            >
              {deletingSong ? <Loader2 className="size-3 animate-spin mr-1" /> : <Trash2 className="size-3 mr-1" />}
              Permanently Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading">
          <DialogHeader>
            <DialogTitle>Report Details</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              View report information
            </DialogDescription>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-violet-300/50 uppercase tracking-wider">Type</p>
                  <p className="text-sm text-tx-primary capitalize">{selectedReport.reported_type}</p>
                </div>
                <div>
                  <p className="text-xs text-violet-300/50 uppercase tracking-wider">Status</p>
                  <p className="text-sm text-tx-primary capitalize">{selectedReport.status}</p>
                </div>
                <div>
                  <p className="text-xs text-violet-300/50 uppercase tracking-wider">Reported Item</p>
                  <p className="text-sm text-tx-primary">{selectedReport.reported_name || selectedReport.reported_id}</p>
                </div>
                <div>
                  <p className="text-xs text-violet-300/50 uppercase tracking-wider">Reporter</p>
                  <p className="text-sm text-tx-primary">{selectedReport.reporter_email || "anonymous"}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-violet-300/50 uppercase tracking-wider">Reason</p>
                  <p className="text-sm text-tx-primary">{selectedReport.reason}</p>
                </div>
                {selectedReport.description && (
                  <div className="col-span-2">
                    <p className="text-xs text-violet-300/50 uppercase tracking-wider">Description</p>
                    <p className="text-sm text-tx-primary">{selectedReport.description}</p>
                  </div>
                )}
                {selectedReport.admin_notes && (
                  <div className="col-span-2">
                    <p className="text-xs text-violet-300/50 uppercase tracking-wider">Admin Notes</p>
                    <p className="text-sm text-tx-primary">{selectedReport.admin_notes}</p>
                  </div>
                )}
                {selectedReport.action_taken && (
                  <div className="col-span-2">
                    <p className="text-xs text-violet-300/50 uppercase tracking-wider">Action Taken</p>
                    <p className="text-sm text-tx-primary">{selectedReport.action_taken}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading">
          <DialogHeader>
            <DialogTitle>Reject Content</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              Provide a reason for rejection
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); if (rejectingItem) handleRejectModeration(rejectingItem.id); }} className="space-y-4">
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason..."
              className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
            />
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectDialogOpen(false)}
                className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-cyan-600 hover:bg-cyan-700"
              >
                Reject
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading">
          <DialogHeader>
            <DialogTitle>Resolve Report</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              Mark this report as resolved or dismissed with optional notes
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Admin Notes</label>
              <Textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Enter admin notes..."
                className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Action Taken</label>
              <Textarea
                value={actionTaken}
                onChange={(e) => setActionTaken(e.target.value)}
                placeholder="Describe the action taken..."
                className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setResolveDialogOpen(false)}
                className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
              >
                Cancel
              </Button>
              <Button
                onClick={() => handleResolveReport("dismissed")}
                className="bg-cyan-600 hover:bg-cyan-700"
              >
                Dismiss
              </Button>
              <Button
                onClick={() => handleResolveReport("resolved")}
                className="bg-cyan-600 hover:bg-cyan-700"
              >
                Resolve
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

