/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { getStorageStats, getStorageFiles, deleteStorageFile, deleteUnusedFiles, deleteBrokenFiles, cleanupOrphanFiles } from "../actions/storage";
import { useAdminAuth } from "../components/AdminAuthGuard";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPageHeader } from "../components/AdminPageHeader";
import {
  HardDrive,
  Trash2,
   ImageIcon,
  Music,
  Video,
  Database,
  FileText,
  RefreshCw,
   AlertTriangle,
   CheckCircle,
   XCircle,
} from "lucide-react";

const bucketConfig: Record<string, { label: string; icon: React.ElementType; color: string; accent: string }> = {
  songs: { label: "Songs", icon: Music, color: "text-violet-400", accent: "from-violet-500 to-cyan-600" },
  covers: { label: "Covers", icon: ImageIcon, color: "text-cyan-400", accent: "from-cyan-500 to-cyan-600" },
  videos: { label: "Videos", icon: Video, color: "text-cyan-400", accent: "from-cyan-500 to-crimson-600" },
  posters: { label: "Posters", icon: ImageIcon, color: "text-indigo-400", accent: "from-indigo-500 to-violet-600" },
};

const MAX_STORAGE = 50 * 1024 * 1024 * 1024;

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith("audio")) return <Music className="size-4 text-violet-400" />;
  if (mimeType.startsWith("image")) return <ImageIcon className="size-4 text-cyan-400" />;
  if (mimeType.startsWith("video")) return <Video className="size-4 text-cyan-400" />;
  return <FileText className="size-4 text-violet-300/70" />;
}

export default function AdminStoragePage() {
  useAdminAuth();
  const { toast } = useToast();
  const [stats, setStats] = useState<Record<string,  any> | null>(null);
  const [files, setFiles] = useState<Record<string,  any>[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cleaningUp, setCleaningUp] = useState(false);
  const [cleanupOpen, setCleanupOpen] = useState(false);
  const [fileTypeFilter, setFileTypeFilter] = useState<"all" | "song" | "video" | "image" | "other">("all");
  const [fileStatusFilter, setFileStatusFilter] = useState<"all" | "active" | "unused" | "broken" | "orphan">("all");

  const fetchData = useCallback(async () => {
    try {
      setRefreshing(true);
      const [statsData, filesData] = await Promise.all([
        getStorageStats(),
        getStorageFiles(fileTypeFilter === "all" ? undefined : fileTypeFilter, fileStatusFilter === "all" ? undefined : fileStatusFilter),
      ]);
      setStats(statsData);
      setFiles(filesData);
    } catch (err) {
      console.error("Failed to load storage data:", err);
      toast({ title: "Error", description: "Failed to load storage data", variant: "destructive" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fileTypeFilter, fileStatusFilter, toast]);

  useEffect(() => {
    queueMicrotask(() => {
      fetchData();
    });

    // Set up real-time subscription for storage changes
    const channel = supabase
      .channel('storage-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData]);

  async function handleCleanup() {
    setCleaningUp(true);
    setCleanupOpen(false);
    const result = await deleteUnusedFiles();
    if (result.success) {
      toast({
        title: "Storage cleaned successfully",
        description: `${result.deleted} unused files have been removed from storage.`,
        variant: "default",
      });
      const refreshed = await getStorageStats();
      const refreshedFiles = await getStorageFiles();
      setStats(refreshed);
      setFiles(refreshedFiles);
    } else {
      toast({
        title: "Cleanup failed",
        description: result.error || "An error occurred during cleanup.",
        variant: "destructive",
      });
    }
    setCleaningUp(false);
  }

  async function handleDeleteBroken() {
    setCleaningUp(true);
    const result = await deleteBrokenFiles();
    if (result.success) {
      toast({
        title: "Broken files deleted",
        description: `${result.deleted} broken files have been removed from storage.`,
        variant: "default",
      });
      const refreshed = await getStorageStats();
      const refreshedFiles = await getStorageFiles();
      setStats(refreshed);
      setFiles(refreshedFiles);
    } else {
      toast({
        title: "Deletion failed",
        description: result.error || "An error occurred during deletion.",
        variant: "destructive",
      });
    }
    setCleaningUp(false);
  }

  async function handleCleanupOrphans() {
    setCleaningUp(true);
    const result = await cleanupOrphanFiles();
    if (result.success) {
      toast({
        title: "Orphan files cleaned",
        description: `${result.deleted} orphan files have been removed from storage.`,
        variant: "default",
      });
      const refreshed = await getStorageStats();
      const refreshedFiles = await getStorageFiles();
      setStats(refreshed);
      setFiles(refreshedFiles);
    } else {
      toast({
        title: "Cleanup failed",
        description: result.error || "An error occurred during cleanup.",
        variant: "destructive",
      });
    }
    setCleaningUp(false);
  }

  async function handleDeleteFile(path: string) {
    const result = await deleteStorageFile(path);
    if (result.success) {
      toast({ title: "File deleted", description: "File has been deleted successfully." });
      const refreshed = await getStorageStats();
      const refreshedFiles = await getStorageFiles();
      setStats(refreshed);
      setFiles(refreshedFiles);
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  const totalSize = stats?.totalSize || 0;
  const totalFiles = stats?.totalFiles || 0;
  const usagePercentage = Math.min((totalSize / MAX_STORAGE) * 100, 100);

  const summaryCards = [
    { title: "Total Storage", value: formatBytes(totalSize), icon: HardDrive, accent: "from-cyan-500 to-violet-600" },
    { title: "Total Files", value: totalFiles.toLocaleString(), icon: Database, accent: "from-violet-500 to-crimson-600" },
    { title: "Unused Files", value: `${stats?.unusedFiles || 0}`, icon: AlertTriangle, accent: "from-cyan-500 to-cyan-600" },
    { title: "Broken Files", value: `${stats?.brokenFiles || 0}`, icon: XCircle, accent: "from-cyan-500 to-crimson-600" },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Storage Manager"
        description="Monitor cloud storage buckets, audio and cover asset capacities, and clean up orphaned files."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Storage" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={refreshing}
            className="border-cyan-500/20 bg-[#090b18] text-slate-200 hover:bg-cyan-950/30 hover:text-cyan-300"
          >
            <RefreshCw className={cn("mr-2 size-4 text-cyan-400", refreshing && "animate-spin")} />
            Refresh Capacity
          </Button>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-violet-500/20 bg-[#111A32]/85 p-5 backdrop-blur-xl"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-cyan-400" />
            <span className="text-sm font-medium text-violet-200/90">Storage Usage</span>
          </div>
          <span className="text-xs text-violet-300/50">{formatBytes(totalSize)} of 50 GB</span>
        </div>
        <div className="w-full h-4 rounded-full bg-violet-950/40 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${usagePercentage}%` }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className={cn(
              "h-full rounded-full bg-gradient-to-r",
              usagePercentage > 80 ? "from-cyan-500 to-crimson-600" : "from-violet-500 to-cyan-600"
            )}
          />
        </div>
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-violet-300/50">{usagePercentage.toFixed(2)}% used</span>
          {usagePercentage > 80 && (
            <Badge className="bg-cyan-500/10 text-cyan-400 border-cyan-500/20 text-xs">
              <AlertTriangle className="size-3 mr-1" />
              Near Capacity
            </Badge>
          )}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {summaryCards.map((card, index) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.1 }}
          >
            <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.05] transition-all duration-300 group">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className={cn("grid size-10 place-items-center rounded-xl bg-gradient-to-br shadow-lg", card.accent)}>
                    <card.icon className="size-5 text-tx-metadata" />
                  </div>
                  <CheckCircle className="size-4 text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-xs font-medium text-violet-300/50 uppercase tracking-wider mb-1">{card.title}</p>
                <p className="text-2xl font-bold text-tx-heading">{loading ? <Skeleton className="h-8 w-24 bg-violet-950/30" /> : card.value}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid gap-6 lg:grid-cols-3"
      >
        <Card className="lg:col-span-2 border-violet-500/20 bg-[#0f021a]/[0.03] hover:border-violet-500/20/20 transition-all duration-300">
          <CardHeader>
            <CardTitle className="text-tx-heading flex items-center gap-2">
              <Database className="size-5 text-cyan-400" />
              Storage Buckets
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="h-32 w-full rounded-xl bg-violet-950/30" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {stats?.buckets?.map((bucket: Record<string,  any>, index: number) => {
                  const config = bucketConfig[bucket.bucket] || { label: bucket.bucket, icon: HardDrive, color: "text-violet-300/70", accent: "from-violet-500 to-cyan-600" };
                  const Icon = config.icon;
                  const bucketPercent = totalSize > 0 ? (bucket.totalSize / totalSize) * 100 : 0;
                  const recentFiles = bucket.files?.slice(0, 4) || [];

                  return (
                    <motion.div
                      key={bucket.bucket}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.1 * index }}
                    >
                      <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.05] transition-all duration-300 h-full">
                        <CardContent className="p-5 space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={cn("grid size-10 place-items-center rounded-xl bg-gradient-to-br shadow-lg", config.accent)}>
                                <Icon className="size-5 text-tx-heading" />
                              </div>
                              <div>
                                <h3 className="text-sm font-semibold text-tx-heading capitalize">{config.label}</h3>
                                <p className="text-xs text-violet-300/50">{bucket.totalFiles} files</p>
                              </div>
                            </div>
                            <Badge className={cn("bg-violet-950/40 border-violet-500/20 text-xs", config.color)}>
                              {bucketPercent.toFixed(1)}%
                            </Badge>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-violet-300/50">Size</span>
                              <span className="text-tx-primary font-medium">{formatBytes(bucket.totalSize)}</span>
                            </div>
                            <Progress value={bucketPercent} className="h-2 bg-violet-950/40" indicatorClassName={cn("bg-gradient-to-r", config.accent)} />
                          </div>

                          <div className="space-y-2">
                            <p className="text-xs text-violet-300/50 uppercase tracking-wider font-medium">Recent Files</p>
                            <div className="space-y-1.5">
                              {recentFiles.map((file: Record<string,  any>) => (
                                <div key={file.name} className="flex items-center justify-between rounded-lg border border-violet-500/15 bg-[#090b18]/60 px-3 py-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    {getFileIcon(file.mimeType)}
                                    <span className="text-xs text-violet-200/90 truncate">{file.name}</span>
                                  </div>
                                  <span className="text-xs text-violet-300/50 ml-2">{formatBytes(file.size)}</span>
                                </div>
                              ))}
                              {bucket.files?.length > 4 && (
                                <p className="text-xs text-violet-300/45 text-right">+{bucket.files.length - 4} more</p>
                              )}
                              {recentFiles.length === 0 && (
                                <p className="text-xs text-violet-300/45 text-center py-2">No files</p>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] hover:border-violet-500/20/20 transition-all duration-300">
          <CardHeader>
            <CardTitle className="text-tx-heading flex items-center gap-2">
              <RefreshCw className="size-5 text-violet-400" />
              Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <p className="text-xs text-violet-300/50 uppercase tracking-wider font-medium">Maintenance</p>
              <Button
                onClick={() => setCleanupOpen(true)}
                disabled={cleaningUp}
                className="w-full bg-gradient-to-r from-cyan-600 to-cyan-600 hover:from-cyan-500 hover:to-cyan-500 text-tx-primary shadow-lg shadow-cyan-500/20"
              >
                <Trash2 className="mr-2 size-4" />
                Cleanup Unused Files
              </Button>
              <Button
                onClick={handleDeleteBroken}
                disabled={cleaningUp}
                className="w-full bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500 text-tx-primary shadow-lg shadow-cyan-500/20"
              >
                <XCircle className="mr-2 size-4" />
                Delete Broken Files
              </Button>
              <Button
                onClick={handleCleanupOrphans}
                disabled={cleaningUp}
                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-tx-primary shadow-lg shadow-purple-500/20"
              >
                <RefreshCw className="mr-2 size-4" />
                Cleanup Orphan Files
              </Button>
              <Button
                onClick={() => { getStorageStats().then(setStats); getStorageFiles().then(setFiles); }}
                variant="outline"
                className="w-full border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30 hover:text-tx-hover"
              >
                <RefreshCw className={cn("mr-2 size-4", cleaningUp && "animate-spin")} />
                Refresh Stats
              </Button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-violet-300/50 uppercase tracking-wider font-medium">Storage Breakdown</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-lg border border-violet-500/15 bg-[#090b18]/60 px-3 py-2">
                  <span className="text-xs text-violet-300/70">Songs</span>
                  <span className="text-xs text-tx-primary font-medium">{formatBytes(stats?.songsSize || 0)}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-violet-500/15 bg-[#090b18]/60 px-3 py-2">
                  <span className="text-xs text-violet-300/70">Videos</span>
                  <span className="text-xs text-tx-primary font-medium">{formatBytes(stats?.videosSize || 0)}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-violet-500/15 bg-[#090b18]/60 px-3 py-2">
                  <span className="text-xs text-violet-300/70">Images</span>
                  <span className="text-xs text-tx-primary font-medium">{formatBytes(stats?.imagesSize || 0)}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-violet-500/15 bg-[#090b18]/60 px-3 py-2">
                  <span className="text-xs text-violet-300/70">Unused</span>
                  <span className="text-xs text-cyan-400 font-medium">{formatBytes(stats?.unusedSize || 0)}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-violet-500/15 bg-[#090b18]/60 px-3 py-2">
                  <span className="text-xs text-violet-300/70">Broken</span>
                  <span className="text-xs text-cyan-400 font-medium">{formatBytes(stats?.brokenSize || 0)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-violet-300/50 uppercase tracking-wider font-medium">Filters</p>
              <div className="space-y-2">
                <select
                  value={fileTypeFilter}
                  onChange={(e) => setFileTypeFilter(e.target.value as "all" | "song" | "video" | "image" | "other")}
                  className="w-full border-violet-500/20 bg-violet-950/40 text-tx-primary px-3 py-2 rounded-md focus:ring-violet-500"
                >
                  <option value="all">All Types</option>
                  <option value="song">Songs</option>
                  <option value="video">Videos</option>
                  <option value="image">Images</option>
                  <option value="other">Other</option>
                </select>
                <select
                  value={fileStatusFilter}
                  onChange={(e) => setFileStatusFilter(e.target.value as "all" | "active" | "unused" | "broken" | "orphan")}
                  className="w-full border-violet-500/20 bg-violet-950/40 text-tx-primary px-3 py-2 rounded-md focus:ring-violet-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="unused">Unused</option>
                  <option value="broken">Broken</option>
                  <option value="orphan">Orphan</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] hover:border-violet-500/20/20 transition-all duration-300">
          <CardHeader>
            <CardTitle className="text-tx-heading flex items-center gap-2">
              <FileText className="size-5 text-cyan-400" />
              All Files ({files.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full bg-violet-950/30 rounded-lg" />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-violet-500/15 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-violet-500/15 hover:bg-[#090b18]/60">
                      <TableHead className="text-violet-300/50 text-xs uppercase tracking-wider">Name</TableHead>
                      <TableHead className="text-violet-300/50 text-xs uppercase tracking-wider">Type</TableHead>
                      <TableHead className="text-violet-300/50 text-xs uppercase tracking-wider">Status</TableHead>
                      <TableHead className="text-violet-300/50 text-xs uppercase tracking-wider">Size</TableHead>
                      <TableHead className="text-violet-300/50 text-xs uppercase tracking-wider text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {files.length > 0 ? (
                      files.map((file: Record<string,  any>) => (
                        <TableRow key={file.id} className="border-violet-500/15 hover:bg-[#090b18]/60">
                          <TableCell className="text-sm text-tx-primary py-3">{file.name}</TableCell>
                          <TableCell className="py-3">
                            <div className="flex items-center gap-2">
                              {file.type === "song" && <Music className="size-4 text-violet-400" />}
                              {file.type === "video" && <Video className="size-4 text-cyan-400" />}
                              {file.type === "image" && <ImageIcon className="size-4 text-cyan-400" />}
                              {file.type === "other" && <FileText className="size-4 text-violet-300/70" />}
                              <span className="text-xs text-violet-300/50 capitalize">{file.type}</span>
                            </div>
                          </TableCell>
                          <TableCell className="py-3">
                            <Badge
                              className={cn(
                                "text-xs",
                                 file.status === "active" ? "bg-cyan-500/20 text-cyan-400" :
                                file.status === "unused" ? "bg-cyan-500/20 text-cyan-400" :
                                file.status === "broken" ? "bg-cyan-500/20 text-cyan-400" :
                                "bg-purple-500/20 text-purple-400"
                              )}
                            >
                              {file.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-violet-300/70 py-3">{formatBytes(file.size)}</TableCell>
                          <TableCell className="text-right py-3">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteFile(file.path)}
                              className="h-8 w-8 text-cyan-400 hover:bg-cyan-500/10"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-violet-300/50 py-8">
                          No files found in storage
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <AlertDialog open={cleanupOpen} onOpenChange={setCleanupOpen}>
        <AlertDialogContent className="border-violet-500/20 bg-[#111A32] text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-cyan-400" />
              Confirm Cleanup
            </AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              This will permanently delete {stats?.unusedFiles || 0} unused files ({formatBytes(stats?.unusedSize || 0)}). This action cannot be undone. Are you sure you want to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCleanup}
              disabled={cleaningUp}
              className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500 text-tx-primary"
            >
              {cleaningUp ? "Cleaning..." : "Confirm Cleanup"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

