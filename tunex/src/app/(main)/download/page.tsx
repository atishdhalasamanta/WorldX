"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AuthLoadingSkeleton } from "@/components/auth/AuthLoadingUI";
import { motion } from "framer-motion";
import {
  Download,
  Play,
  Video,
  Trash2,
  MoreHorizontal,
  Search,
  Clock,
  HardDrive,
  Music2,
  Film,
  ChevronRight,
  XCircle,
  CheckCircle2,
  AlertCircle,
  WifiOff,
  HardDriveDownload,
  RefreshCw,
} from "lucide-react";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { toast } from "sonner";
import {
  getUserDownloads,
  getUserDownloadStats,
  removeDownload,
  clearDownloadHistory,
} from "@/app/actions/downloads";
import { checkPremiumEntitlement } from "@/lib/premium-entitlement";
import {
  cacheTrackForOffline,
  getOfflinePlayableUrl,
  getOfflineStorageStats,
  readOfflineManifest,
  removeOfflineCachedTrack,
  type OfflineTrackEntry,
} from "@/lib/downloads/offline-cache";
import type { DownloadRecord, DownloadFilter } from "@/lib/downloads/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const FILTERS: { value: DownloadFilter; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: "all", label: "All Downloads", icon: Download },
  { value: "music", label: "Music", icon: Music2 },
  { value: "video", label: "Video", icon: Film },
  { value: "recent", label: "Recently Added", icon: Clock },
];

const STATUS_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; label: string }> = {
  downloading: { icon: Download, color: "text-blue-400", label: "Downloading" },
  completed: { icon: CheckCircle2, color: "text-emerald-400", label: "Completed" },
  failed: { icon: XCircle, color: "text-cyan-400", label: "Failed" },
  cancelled: { icon: AlertCircle, color: "text-violet-300/70", label: "Cancelled" },
};

function DownloadPageContent() {
  const { isSignedIn, user, isLoaded } = useUser();
  const userId = user?.id;
  const { playSong: requestPlaySong, addToQueueNext: requestAddToQueueNext } = usePlaybackAccess();

  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [premiumEntitlement, setPremiumEntitlement] = useState<{ 
    isPremium: boolean;
    monthlyDownloadsRemaining: number;
    dailyDownloadsRemaining: number;
  } | null>(null);
  const [stats, setStats] = useState<{ 
    totalDownloads: number; 
    availableOffline: number; 
    recentlyDownloaded: string | null;
    monthlyDownloadsRemaining: number;
    dailyDownloadsRemaining: number;
    isPremium: boolean;
  }>({ totalDownloads: 0, availableOffline: 0, recentlyDownloaded: null, monthlyDownloadsRemaining: 10, dailyDownloadsRemaining: 3, isPremium: false });
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<DownloadFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [storageUsed, setStorageUsed] = useState(0);
  const [offlineManifest, setOfflineManifest] = useState<Record<string, OfflineTrackEntry>>({});
  const [offlineProgress, setOfflineProgress] = useState<Record<string, number>>({});
  const [browserQuotaBytes, setBrowserQuotaBytes] = useState<number | null>(null);

  const refreshOfflineState = useCallback(async () => {
    setOfflineManifest(readOfflineManifest());
    const st = await getOfflineStorageStats();
    setBrowserQuotaBytes(st.quotaBytes);
    if (st.cachedBytes > 0) {
      setStorageUsed(st.cachedBytes);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void refreshOfflineState();
    }, 0);
    return () => clearTimeout(id);
  }, [refreshOfflineState]);

  useEffect(() => {
    if (!isSignedIn || !userId) {
      if (isLoaded && !isSignedIn) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoading(false);
      }
      return;
    }

    let isMounted = true;

    async function loadDataInner() {
      if (!userId) return;
      const uid = userId;
      try {
        const [downloadsData, statsData] = await Promise.all([getUserDownloads(uid), getUserDownloadStats(uid)]);
        if (!isMounted) return;
        setDownloads(downloadsData);
        setStats(statsData);
        const totalSize = downloadsData.reduce((sum, d) => sum + (d.file_size || 0), 0);
        setStorageUsed(totalSize);

        const entitlement = await checkPremiumEntitlement(uid);
        if (!isMounted) return;
        setPremiumEntitlement({
          isPremium: entitlement.isPremium,
          monthlyDownloadsRemaining: entitlement.monthlyDownloadsRemaining,
          dailyDownloadsRemaining: entitlement.dailyDownloadsRemaining,
        });
      } catch (error) {
        if (!isMounted) return;
        console.error("Failed to load download data:", error);
        toast.error("Failed to load downloads");
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadDataInner();
    return () => { isMounted = false; };
  }, [isSignedIn, userId, isLoaded]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const filteredDownloads = useMemo(() => {
    let result = [...downloads];
    if (activeFilter === "music") result = result.filter((d) => d.download_type === "audio");
    else if (activeFilter === "video") result = result.filter((d) => d.download_type === "video" || d.songs?.has_video);
    else if (activeFilter === "recent") {
      const oneWeekAgo = new Date(); oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      result = result.filter((d) => new Date(d.created_at) >= oneWeekAgo);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((d) => d.songs?.title?.toLowerCase().includes(q) || d.songs?.artist?.toLowerCase().includes(q) || d.songs?.album?.toLowerCase().includes(q));
    }
    return result;
  }, [downloads, activeFilter, searchQuery]);

  const handlePlay = useCallback(async (download: DownloadRecord) => {
    if (!download.songs) return;
    const offlineBlobUrl = await getOfflinePlayableUrl(download.songs.id);
    if (offlineBlobUrl) {
      requestPlaySong({
        id: download.songs.id,
        title: download.songs.title,
        artist: download.songs.artist,
        image: download.songs.cover_url || "/covers/default.png",
        audio: offlineBlobUrl,
        album: download.songs.album || undefined,
        duration: download.songs.duration ?? undefined,
        videoUrl: download.songs.video_url || undefined,
        hasVideo: download.songs.has_video ?? undefined,
      });
      toast.success("Playing from local offline cache");
      return;
    }
    if (!isOnline) {
      toast.error("Track not cached for offline playback", {
        description: "Connect to the internet to save this track to offline storage first.",
      });
      return;
    }
    requestPlaySong({ id: download.songs.id, title: download.songs.title, artist: download.songs.artist, image: download.songs.cover_url || "/covers/default.png", audio: download.file_url || "", album: download.songs.album || undefined, duration: download.songs.duration ?? undefined, videoUrl: download.songs.video_url || undefined, hasVideo: download.songs.has_video ?? undefined });
  }, [requestPlaySong, isOnline]);

  const handleSaveOffline = useCallback(async (download: DownloadRecord) => {
    if (!download.songs) return;
    const sid = download.songs.id;
    setOfflineProgress((prev) => ({ ...prev, [sid]: 5 }));
    const res = await cacheTrackForOffline({
      songId: sid,
      title: download.songs.title,
      artist: download.songs.artist,
      coverUrl: download.songs.cover_url || undefined,
      onProgress: (pct) => setOfflineProgress((prev) => ({ ...prev, [sid]: pct })),
    });
    if (res.ok) {
      await refreshOfflineState();
      toast.success(`"${download.songs.title}" saved for offline playback`);
    } else {
      toast.error(res.error || "Could not save track offline");
    }
    setOfflineProgress((prev) => {
      const next = { ...prev };
      delete next[sid];
      return next;
    });
  }, [refreshOfflineState]);

  const handleRemove = useCallback(async (downloadId: string, songId?: string) => {
    if (!userId) return;
    setRemovingIds((prev) => new Set(prev).add(downloadId));
    if (songId) {
      await removeOfflineCachedTrack(songId);
    }
    const result = await removeDownload(userId, downloadId);
    if (result.success) {
      setDownloads((prev) => prev.filter((d) => d.id !== downloadId));
      setStats((prev) => ({ ...prev, totalDownloads: Math.max(0, prev.totalDownloads - 1), availableOffline: Math.max(0, prev.availableOffline - 1) }));
      await refreshOfflineState();
      toast.success("Download & offline cache removed");
    } else {
      toast.error("Failed to remove download");
    }
    setRemovingIds((prev) => { const next = new Set(prev); next.delete(downloadId); return next; });
  }, [userId, refreshOfflineState]);

  const handleClearHistory = useCallback(async () => {
    if (!userId) return;
    const result = await clearDownloadHistory(userId);
    if (result.success) {
      setDownloads([]);
      setStats({ totalDownloads: 0, availableOffline: 0, recentlyDownloaded: null, monthlyDownloadsRemaining: 0, dailyDownloadsRemaining: 0, isPremium: false });
      setStorageUsed(0);
      toast.success("History cleared");
    } else {
      toast.error("Failed to clear history");
    }
    setClearDialogOpen(false);
  }, [userId]);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  if (!isLoaded) {
    return (
      <div className="fixed inset-x-0 top-20 bottom-24 overflow-y-auto bg-[#090b18] px-4 py-6 sm:px-6 lg:left-[308px] lg:px-8 scrollbar-hidden">
        <AuthLoadingSkeleton
          title="Verifying Offline Library"
          subtitle="Synchronizing your downloaded tracks..."
        />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="fixed inset-x-0 top-20 bottom-24 overflow-y-auto bg-[#090b18] px-4 py-6 sm:px-6 lg:left-[308px] lg:px-8 scrollbar-hidden">
        <div className="mx-auto flex min-h-[60vh] w-full max-w-[1500px] flex-col items-center justify-center text-center">
          <div className="grid size-20 place-items-center rounded-full border border-violet-500/20 bg-[#0f021a]/[0.03]">
            <Download className="size-10 text-violet-300/50" />
          </div>
          <h2 className="mt-6 text-2xl font-bold text-tx-heading">Sign in to manage your downloads</h2>
          <p className="mt-3 max-w-md text-sm text-violet-300/70">Download your favorite music and keep listening when you&apos;re offline.</p>
          <Button asChild className="mt-8 rounded-2xl border border-[#7c3aed]/20 bg-gradient-to-r from-[#3B0764] to-[#4C1D95] px-8 py-3 text-[#e0f2fe]">
            <Link href="/user/login?redirect_url=%2Fdownload">Sign In</Link>
          </Button>
        </div>
      </div>
    );
  }

  const sections = [
    { key: "downloading", label: "Active Downloads", icon: Download, items: filteredDownloads.filter((d) => d.status === "downloading"), color: "text-blue-400" },
    { key: "completed", label: "Completed", icon: CheckCircle2, items: filteredDownloads.filter((d) => d.status === "completed"), color: "text-emerald-400" },
    { key: "failed", label: "Failed", icon: XCircle, items: filteredDownloads.filter((d) => d.status === "failed"), color: "text-cyan-400" },
  ];

  return (
    <div className="fixed inset-x-0 top-20 bottom-24 overflow-y-auto bg-[#090b18] px-4 py-6 sm:px-6 lg:left-[308px] lg:px-8 scrollbar-hidden">
      <div className="mx-auto w-full max-w-[1500px]">
        {!isOnline && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4">
            <WifiOff className="size-5 text-cyan-400" />
            <div>
              <p className="text-sm font-medium text-tx-primary">You&apos;re offline</p>
              <p className="text-xs text-violet-300/70">Only downloaded content is available.</p>
            </div>
          </div>
        )}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative mb-8 overflow-hidden rounded-[28px] border border-violet-500/20 bg-gradient-to-br from-[#150525] via-[#0f0005] to-[#090b18] p-6 sm:p-8 lg:p-10">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(124, 56, 237,0.12)_0%,_transparent_55%)]" />
          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-violet-400">Download Center</p>
              <h1 className="mt-3 text-3xl font-black text-tx-heading sm:text-4xl lg:text-5xl">Your Music. <span className="bg-gradient-to-r from-violet-400 via-cyan-400 to-cyan-400 bg-clip-text text-transparent">Ready Offline.</span></h1>
              <p className="mt-3 max-w-xl text-sm text-violet-300/70 sm:text-base">Download your favorite music and keep listening when you&apos;re offline.</p>
            </div>
            <div className="w-full lg:w-96">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" />
                <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search downloads..." className="h-12 rounded-2xl border-violet-500/20 bg-[#0f021a]/[0.04] pl-11 pr-4 text-sm text-tx-heading placeholder:text-violet-300/50" />
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] p-5">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20"><Download className="size-5 text-violet-400" /></div>
              <div><p className="text-xs text-violet-300/70">Total Downloads</p><p className="text-xl font-bold text-tx-heading">{stats.totalDownloads}</p></div>
            </div>
          </div>
          <div className="rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] p-5">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20"><HardDrive className="size-5 text-green-400" /></div>
              <div>
                <p className="text-xs text-violet-300/70">Offline Storage Used</p>
                <p className="text-xl font-bold text-tx-heading">
                  {formatSize(storageUsed)}
                  {browserQuotaBytes ? <span className="text-xs font-normal text-cyan-300/70"> / {formatSize(browserQuotaBytes)}</span> : null}
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] p-5">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-500/20"><Clock className="size-5 text-cyan-400" /></div>
              <div>
                <p className="text-xs text-violet-300/70">Cached Offline</p>
                <p className="text-xl font-bold text-tx-heading">{Object.keys(offlineManifest).length} / {stats.availableOffline}</p>
              </div>
            </div>
          </div>
          <div className={cn("rounded-2xl border p-5", premiumEntitlement?.isPremium ? "bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border-purple-500/30" : "bg-[#0f021a]/[0.03] border-violet-500/20")}>
            <div className="flex items-center gap-3">
              <div className={cn("grid size-10 place-items-center rounded-xl", premiumEntitlement?.isPremium ? "bg-gradient-to-br from-purple-500/20 to-indigo-500/20" : "bg-gradient-to-br from-blue-500/20 to-cyan-500/20")}>
                {premiumEntitlement?.isPremium ? <div className="text-purple-400 font-bold text-xs">PRO</div> : <div className="text-blue-400 font-bold text-xs">FREE</div>}
              </div>
              <div>
                <p className="text-xs text-violet-300/70">{premiumEntitlement?.isPremium ? "Premium Plan" : "Free Plan"}</p>
                <p className="text-sm font-bold text-tx-primary">
                  {premiumEntitlement?.isPremium ? "Unlimited" : `${premiumEntitlement?.monthlyDownloadsRemaining || 0}/mo`}
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {!premiumEntitlement?.isPremium && premiumEntitlement && (premiumEntitlement.monthlyDownloadsRemaining === 0 || premiumEntitlement.dailyDownloadsRemaining === 0) && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8 p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-purple-600/10 to-indigo-600/5 border border-purple-500/20">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-tx-heading mb-1">You&apos;ve reached your free download limit.</h3>
                <p className="text-sm text-violet-300/70">Upgrade to Premium for unlimited downloads, high-quality audio, video downloads, and more.</p>
              </div>
              <div className="flex gap-3">
                <Button className="bg-gradient-to-r from-purple-600 to-indigo-600 text-tx-heading hover:from-purple-700 hover:to-indigo-700 rounded-xl">Upgrade to Premium</Button>
                <Button variant="ghost" className="border border-violet-500/20 text-violet-200/90 hover:bg-violet-950/40 rounded-xl">Continue Listening</Button>
              </div>
            </div>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mb-6 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hidden">
          {FILTERS.map((filter) => {
            const Icon = filter.icon;
            const isActive = activeFilter === filter.value;
            return (
              <button key={filter.value} onClick={() => setActiveFilter(filter.value)} className={cn("flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-medium transition-all whitespace-nowrap", isActive ? "bg-gradient-to-r from-violet-500/20 to-cyan-500/20 text-violet-300 border border-violet-500/30" : "border border-transparent text-violet-300/70 hover:border-violet-500/20 hover:bg-violet-950/40 hover:text-tx-hover")}>
                <Icon className="size-4" /> {filter.label}
              </button>
            );
          })}
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="space-y-6">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => <div key={i} className="flex items-center gap-4 rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] p-4"><Skeleton className="h-16 w-16 shrink-0 rounded-xl bg-violet-950/30" /><div className="min-w-0 flex-1 space-y-2"><Skeleton className="h-4 w-48 rounded bg-violet-950/30" /><Skeleton className="h-3 w-32 rounded bg-violet-950/30" /></div></div>)
          ) : sections.map((section) => (
            <div key={section.key}>
              <div className="flex items-center gap-2 mb-3">
                <section.icon className={cn("size-5", section.color)} />
                <h3 className="text-lg font-bold text-tx-heading">{section.label}</h3>
                <span className="text-xs text-violet-300/50">({section.items.length})</span>
              </div>
              {section.items.length === 0 ? (
                <div className="text-center py-8 text-violet-300/50 text-sm rounded-2xl border border-dashed border-violet-500/20 bg-[#0f021a]/[0.01]">No {section.label.toLowerCase()} yet</div>
              ) : (
                <div className="space-y-2">
                  {section.items.map((download) => {
                    const statusCfg = STATUS_CONFIG[download.status] || STATUS_CONFIG.completed;
                    const StatusIcon = statusCfg.icon;
                    return (
                      <motion.div key={download.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn("group flex items-center gap-4 rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] p-4 transition-all hover:bg-[#0f021a]/[0.06]", removingIds.has(download.id) ? "opacity-50" : "")}>
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#0f0520] cursor-pointer" onClick={() => download.songs && handlePlay(download)}>
                          {download.songs?.cover_url ? <SafeImage src={download.songs.cover_url} alt={download.songs.title} fill sizes="64px" className="object-cover" /> : <div className="flex h-full w-full items-center justify-center"><Music2 className="size-6 text-violet-300/45" /></div>}
                        </div>
                        <div className="min-w-0 flex-1 cursor-pointer" onClick={() => download.songs && handlePlay(download)}>
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-tx-heading">{download.songs?.title || "Unknown Track"}</p>
                            {download.songs && offlineManifest[download.songs.id] && (
                              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 shrink-0">
                                Offline Ready
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-violet-300/70">{download.songs?.artist || "Unknown Artist"}</p>
                          <div className="mt-1 flex items-center gap-2 text-[10px] text-violet-300/50">
                            <span className={cn("flex items-center gap-1", statusCfg.color)}><StatusIcon className="size-3" /> {statusCfg.label}</span>
                            {download.file_size && <span>{formatSize(download.file_size)}</span>}
                            <span>•</span>
                            <span>{new Date(download.created_at).toLocaleDateString()}</span>
                          </div>
                          {download.songs && offlineProgress[download.songs.id] !== undefined && (
                            <div className="mt-2 h-1.5 w-full max-w-xs rounded-full bg-cyan-950/60 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-[#6366F1] to-[#06B6D4] transition-all"
                                style={{ width: `${offlineProgress[download.songs.id]}%` }}
                              />
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {download.songs && !offlineManifest[download.songs.id] && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={offlineProgress[download.songs.id] !== undefined || !isOnline}
                              onClick={() => void handleSaveOffline(download)}
                              className="h-8 rounded-xl border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs gap-1"
                              title="Cache track for offline listening"
                            >
                              {offlineProgress[download.songs.id] !== undefined ? (
                                <><RefreshCw className="size-3.5 animate-spin" /> {offlineProgress[download.songs.id]}%</>
                              ) : (
                                <><HardDriveDownload className="size-3.5" /> Save Offline</>
                              )}
                            </Button>
                          )}
                          {download.download_type === "video" || download.songs?.has_video ? (
                            <Button size="icon" variant="ghost" onClick={() => download.songs && handlePlay(download)} className="h-9 w-9 rounded-xl text-violet-300/70 hover:bg-violet-950/30 hover:text-tx-hover" title="Play video"><Video className="size-4" /></Button>
                          ) : null}
                          <Button size="icon" variant="ghost" onClick={() => download.songs && handlePlay(download)} className="h-9 w-9 rounded-xl text-violet-300/70 hover:bg-violet-950/30 hover:text-tx-hover" title="Play"><Play className="size-4" /></Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl text-violet-300/70 hover:bg-violet-950/30 hover:text-tx-hover"><MoreHorizontal className="size-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48 rounded-xl border-violet-500/20 bg-[#0f0520]/95 backdrop-blur-xl">
                              <DropdownMenuItem onClick={() => download.songs && handlePlay(download)} className="cursor-pointer text-violet-200/90 focus:bg-violet-950/40 focus:text-tx-hover"><Play className="mr-2 size-4" /> Play</DropdownMenuItem>
                              {download.songs && <DropdownMenuItem onClick={() => { const song = { id: download.songs!.id, title: download.songs!.title, artist: download.songs!.artist, image: download.songs!.cover_url || "/covers/default.png", audio: download.file_url || "", album: download.songs!.album || undefined, duration: download.songs!.duration ?? undefined }; if (requestAddToQueueNext(song)) { toast("Added to queue next"); } }} className="cursor-pointer text-violet-200/90 focus:bg-violet-950/40 focus:text-tx-hover"><ChevronRight className="mr-2 size-4" /> Play next</DropdownMenuItem>}
                              <DropdownMenuItem onClick={() => void handleRemove(download.id, download.songs?.id)} className="cursor-pointer text-cyan-400 focus:bg-cyan-500/10 focus:text-cyan-300"><Trash2 className="mr-2 size-4" /> Remove download</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <Button size="sm" variant="ghost" onClick={() => void handleRemove(download.id, download.songs?.id)} disabled={removingIds.has(download.id)} className="h-9 rounded-xl text-violet-300/50 hover:text-cyan-400 hover:bg-cyan-500/10" title="Remove"><Trash2 className="size-4" /></Button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </motion.div>

        {downloads.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 flex justify-center">
            <Button variant="ghost" onClick={() => setClearDialogOpen(true)} className="rounded-2xl border border-violet-500/20 text-violet-300/70 hover:border-cyan-500/30 hover:bg-cyan-500/10 hover:text-cyan-400">
              <Trash2 className="mr-2 size-4" /> Clear History
            </Button>
          </motion.div>
        )}

        <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
          <AlertDialogContent className="border-violet-500/20 bg-[#0f0520]/95 backdrop-blur-xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-tx-primary">Clear download history?</AlertDialogTitle>
              <AlertDialogDescription className="text-violet-300/70">This will remove all your download records. This action cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/40 hover:text-tx-hover">Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleClearHistory} className="bg-cyan-600 text-tx-primary hover:bg-cyan-700">Clear History</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

export default function DownloadPage() {
  return (
    <AuthGuard
      title="Verifying Offline Library"
      subtitle="Securing your TuneX offline downloads..."
    >
      <DownloadPageContent />
    </AuthGuard>
  );
}

