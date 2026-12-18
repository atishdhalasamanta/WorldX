"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertTriangle,
  CheckCircle,
  Copy,
  ExternalLink,
  Loader2,
  Trash2,
  Users,
  Edit,
  Music2,
  Image as ImageIcon,
  FileQuestion,
  UserX,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  bulkEditSongs,
  bulkAssignArtist,
  detectDuplicateSongs,
  diagnoseMediaIntegrity,
  deleteSong,
  type DuplicateCluster,
  type MediaDiagnosticReport,
  type BulkEditSongPayload,
} from "@/app/admin/actions/songs";
import { useToast } from "@/components/ui/use-toast";
import Link from "next/link";

/* ========================================================================= */
/* 1. Bulk Edit Modal                                                        */
/* ========================================================================= */

interface BulkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedIds: string[];
  onSuccess: () => void;
  genres: string[];
}

const LANGUAGES = [
  "Hindi",
  "English",
  "Punjabi",
  "Bengali",
  "Odia",
  "Tamil",
  "Telugu",
  "Spanish",
  "Other",
];

const MOODS = [
  "Happy",
  "Chill",
  "Focus",
  "Workout",
  "Romantic",
  "Party",
  "Sad",
  "Travel",
  "Devotional",
];

export function BulkEditModal({
  isOpen,
  onClose,
  selectedIds,
  onSuccess,
  genres: _genres,
}: BulkEditModalProps) {
  const { toast } = useToast();
  const [status, setStatus] = useState<string>("keep");
  const [genre, setGenre] = useState<string>("");
  const [language, setLanguage] = useState<string>("keep");
  const [mood, setMood] = useState<string>("keep");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const payload: BulkEditSongPayload = {};
      if (status !== "keep") payload.status = status as BulkEditSongPayload["status"];
      if (genre.trim()) payload.genre = genre.trim();
      if (language !== "keep") payload.language = language;
      if (mood !== "keep") payload.mood = mood;

      const res = await bulkEditSongs(selectedIds, payload);
      if (res.success) {
        toast({ title: "Success", description: `Updated ${res.count} songs` });
        onSuccess();
        onClose();
      }
    } catch {
      toast({ title: "Error", description: "Bulk edit failed", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-[#080d22]/95 border-violet-500/30 text-slate-100 max-w-lg rounded-2xl shadow-2xl shadow-cyan-950/40 backdrop-blur-2xl">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="grid size-10 place-items-center rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-400">
              <Edit className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                Bulk Edit Songs ({selectedIds.length} Selected)
              </DialogTitle>
              <DialogDescription className="text-violet-300/60 text-xs">
                Fields left unchanged or empty will retain their existing values across all selected songs.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Status */}
          <div>
            <label className="text-xs font-semibold text-violet-200">Status</label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="mt-1 bg-violet-950/40 border-violet-500/20 text-xs">
                <SelectValue placeholder="Keep unchanged" />
              </SelectTrigger>
              <SelectContent className="bg-[#090618] border-violet-500/20 text-tx-primary">
                <SelectItem value="keep">Keep Unchanged</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Genre */}
          <div>
            <label className="text-xs font-semibold text-violet-200">Genre (Leave blank to keep)</label>
            <Input
              placeholder="e.g. Pop, Bollywood, Devotional..."
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="mt-1 bg-violet-950/40 border-violet-500/20 text-xs text-tx-metadata"
            />
          </div>

          {/* Language */}
          <div>
            <label className="text-xs font-semibold text-violet-200">Language</label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="mt-1 bg-violet-950/40 border-violet-500/20 text-xs">
                <SelectValue placeholder="Keep unchanged" />
              </SelectTrigger>
              <SelectContent className="bg-[#090618] border-violet-500/20 text-tx-primary">
                <SelectItem value="keep">Keep Unchanged</SelectItem>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l} value={l}>{l}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Mood */}
          <div>
            <label className="text-xs font-semibold text-violet-200">Mood (Discovery)</label>
            <Select value={mood} onValueChange={setMood}>
              <SelectTrigger className="mt-1 bg-violet-950/40 border-violet-500/20 text-xs">
                <SelectValue placeholder="Keep unchanged" />
              </SelectTrigger>
              <SelectContent className="bg-[#090618] border-violet-500/20 text-tx-primary">
                <SelectItem value="keep">Keep Unchanged</SelectItem>
                {MOODS.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting} className="text-violet-300">
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="bg-gradient-to-r from-cyan-500 to-violet-600 text-tx-primary font-semibold"
          >
            {isSubmitting ? <Loader2 className="size-4 animate-spin mr-1" /> : null} Apply Updates
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ========================================================================= */
/* 2. Bulk Assign Artist Modal                                               */
/* ========================================================================= */

interface BulkAssignArtistModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedIds: string[];
  artists: { id: string; name: string }[];
  onSuccess: () => void;
}

export function BulkAssignArtistModal({
  isOpen,
  onClose,
  selectedIds,
  artists,
  onSuccess,
}: BulkAssignArtistModalProps) {
  const { toast } = useToast();
  const [selectedArtistId, setSelectedArtistId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAssign = async () => {
    if (!selectedArtistId) return;
    setIsSubmitting(true);
    try {
      const artObj = artists.find((a) => a.id === selectedArtistId);
      const res = await bulkAssignArtist(selectedIds, selectedArtistId, artObj?.name);
      if (res.success) {
        toast({ title: "Success", description: `Assigned ${res.count} songs to ${artObj?.name}` });
        onSuccess();
        onClose();
      }
    } catch {
      toast({ title: "Error", description: "Artist assignment failed", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-[#080d22]/95 border-violet-500/30 text-slate-100 max-w-md rounded-2xl shadow-2xl shadow-cyan-950/40 backdrop-blur-2xl">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="grid size-10 place-items-center rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-400">
              <Users className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                Assign Artist ({selectedIds.length} Tracks)
              </DialogTitle>
              <DialogDescription className="text-violet-300/60 text-xs">
                Link all selected songs to an artist in the TuneX catalog
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-3">
          <label className="text-xs font-semibold text-violet-200">Select Target Artist</label>
          <Select value={selectedArtistId} onValueChange={setSelectedArtistId}>
            <SelectTrigger className="mt-1 bg-violet-950/40 border-violet-500/20 text-xs">
              <SelectValue placeholder="Choose an artist..." />
            </SelectTrigger>
            <SelectContent className="bg-[#090618] border-violet-500/20 text-tx-metadata max-h-60 overflow-y-auto">
              {artists.map((a) => (
                <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting} className="text-violet-300">
            Cancel
          </Button>
          <Button
            onClick={handleAssign}
            disabled={!selectedArtistId || isSubmitting}
            className="bg-cyan-600 hover:bg-cyan-500 text-tx-primary font-semibold"
          >
            {isSubmitting ? <Loader2 className="size-4 animate-spin mr-1" /> : null} Assign Artist
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ========================================================================= */
/* 3. Duplicate Detection Modal                                              */
/* ========================================================================= */

interface DuplicateDetectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

export function DuplicateDetectionModal({
  isOpen,
  onClose,
  onRefresh,
}: DuplicateDetectionModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [clusters, setClusters] = useState<DuplicateCluster[]>([]);
  const [songToDelete, setSongToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const runDetection = async () => {
    setLoading(true);
    try {
      const res = await detectDuplicateSongs();
      setClusters(res);
    } catch {
      toast({ title: "Error", description: "Failed to detect duplicates", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- Detection must run when modal opens */
  useEffect(() => {
    if (isOpen) {
      runDetection();
    }
  }, [isOpen]);
  /* eslint-enable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */

  const confirmDeleteDuplicate = async () => {
    if (!songToDelete) return;
    setIsDeleting(true);
    try {
      const res = await deleteSong(songToDelete.id);
      if (res.success) {
        toast({ title: "Success", description: `"${songToDelete.title}" deleted successfully.` });
        onRefresh();
        runDetection();
      } else {
        toast({ title: "Error", description: "Failed to delete duplicate", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Could not delete duplicate", variant: "destructive" });
    } finally {
      setIsDeleting(false);
      setSongToDelete(null);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="bg-[#090618] border-violet-500/20 text-tx-heading max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Copy className="size-4 text-cyan-400" /> Duplicate Detection Tool
            </DialogTitle>
            <DialogDescription className="text-violet-300/60 text-xs">
              Scans for matching normalized titles, identical audio files, and duplicate metadata.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 py-2 pr-1 scrollbar-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center p-10 text-center">
                <Loader2 className="size-8 animate-spin text-cyan-400 mb-2" />
                <p className="text-xs text-violet-300/60">Scanning entire song catalogue for duplicates...</p>
              </div>
            ) : clusters.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 text-center">
                <CheckCircle className="size-10 text-emerald-400 mb-2" />
                <p className="text-sm font-bold text-tx-primary">No Duplicates Found</p>
                <p className="text-xs text-emerald-300/60 mt-1">
                  Your song database is clean and deduplicated.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-violet-300/70 pb-2 border-b border-violet-500/10">
                  <span>Found {clusters.length} potential duplicate cluster(s)</span>
                  <Button size="sm" variant="ghost" onClick={runDetection} className="text-cyan-300 h-7 text-xs">
                    Re-scan
                  </Button>
                </div>

                {clusters.map((cluster, cIdx) => (
                  <div key={cluster.groupKey || cIdx} className="rounded-xl border border-violet-500/20 bg-white/[0.02] p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-[10px] bg-cyan-500/10 text-cyan-300 border-cyan-500/30">
                        Reason: {cluster.reason.replace(/_/g, " ")}
                      </Badge>
                      <span className="text-[10px] text-violet-300/50">{cluster.songs.length} versions</span>
                    </div>

                    <div className="space-y-1.5">
                      {cluster.songs.map((song) => (
                        <div key={song.id} className="flex items-center justify-between gap-3 p-2 rounded-lg bg-black/40 text-xs">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-tx-heading truncate">{song.title}</p>
                            <p className="text-[11px] text-violet-300/60 truncate">{song.artist} • {song.plays} plays</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Link
                              href={`/admin/songs/${song.id}/edit`}
                              className="p-1 text-violet-300 hover:text-tx-hover transition"
                              title="Edit Song"
                            >
                              <ExternalLink className="size-3.5" />
                            </Link>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSongToDelete({ id: song.id, title: song.title })}
                              disabled={isDeleting && songToDelete?.id === song.id}
                              className="h-7 px-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
                              title="Delete Duplicate"
                            >
                              <Trash2 className="size-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={onClose} className="text-violet-300">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Explicit Confirmation Dialog Before Permanent Deletion */}
      <AlertDialog open={!!songToDelete} onOpenChange={(open) => !open && setSongToDelete(null)}>
        <AlertDialogContent className="bg-[#090618] border-rose-500/30 text-tx-heading max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-rose-400 flex items-center gap-2">
              <AlertTriangle className="size-4" /> Confirm Song Deletion
            </AlertDialogTitle>
            <AlertDialogDescription className="text-violet-200/70 text-xs leading-relaxed">
              Are you sure you want to permanently delete <span className="font-semibold text-white">&quot;{songToDelete?.title}&quot;</span>? This action is irreversible and removes the song and all associated references from the catalogue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel
              disabled={isDeleting}
              className="bg-white/5 border-violet-500/20 text-tx-heading hover:bg-white/10 text-xs"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDeleteDuplicate();
              }}
              disabled={isDeleting}
              className="bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs"
            >
              {isDeleting ? <Loader2 className="size-3 animate-spin mr-1" /> : <Trash2 className="size-3 mr-1" />}
              Permanently Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/* ========================================================================= */
/* 4. Media Diagnostic Modal                                                 */
/* ========================================================================= */

interface MediaDiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefresh?: () => void;
}

export function MediaDiagnosticsModal({ isOpen, onClose, onRefresh }: MediaDiagnosticsModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<MediaDiagnosticReport | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [songToDelete, setSongToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const runDiagnostics = async () => {
    setLoading(true);
    try {
      const res = await diagnoseMediaIntegrity();
      setReport(res);
    } catch {
      toast({ title: "Error", description: "Diagnostics failed", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- Diagnostics must run when modal opens */
  useEffect(() => {
    if (isOpen) {
      runDiagnostics();
    }
  }, [isOpen]);
  /* eslint-enable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */

  const confirmDeleteSong = async () => {
    if (!songToDelete) return;
    setIsDeleting(true);
    try {
      const res = await deleteSong(songToDelete.id);
      if (res.success) {
        toast({ title: "Success", description: `"${songToDelete.title}" deleted from catalogue.` });
        onRefresh?.();
        runDiagnostics();
      } else {
        toast({ title: "Error", description: "Failed to delete song", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Could not delete song", variant: "destructive" });
    } finally {
      setIsDeleting(false);
      setSongToDelete(null);
    }
  };

  const totalIssues = report
    ? report.brokenCovers.length +
      report.brokenAudio.length +
      report.missingArtists.length +
      report.missingMetadata.length
    : 0;

  const healthPercent = report && report.totalChecked > 0
    ? Math.round((report.healthyCount / report.totalChecked) * 100)
    : 100;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="bg-[#090618] border-violet-500/20 text-tx-heading max-w-3xl max-h-[88vh] flex flex-col p-6">
          <DialogHeader className="pb-3 border-b border-violet-500/10">
            <div className="flex items-center justify-between pr-6">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <ShieldCheck className="size-5 text-cyan-400" /> Catalogue & Media Quality Control
              </DialogTitle>
              {report && (
                <Badge
                  variant="outline"
                  className={
                    healthPercent >= 90
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-xs"
                      : healthPercent >= 75
                      ? "bg-amber-500/10 text-amber-400 border-amber-500/30 text-xs"
                      : "bg-rose-500/10 text-rose-400 border-rose-500/30 text-xs"
                  }
                >
                  {healthPercent}% Healthy
                </Badge>
              )}
            </div>
            <DialogDescription className="text-violet-300/60 text-xs">
              Automated audit inspecting stream URLs, artwork validity, artist database links, and required metadata across all published catalogue songs.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 py-2 pr-1 scrollbar-hidden min-h-[360px]">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <Loader2 className="size-8 animate-spin text-cyan-400 mb-2" />
                <p className="text-xs text-violet-300/70">Scanning catalogue metadata, artwork links, and audio stream integrity...</p>
              </div>
            ) : report ? (
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="bg-violet-950/40 border border-violet-500/20 p-1 flex flex-wrap gap-1 rounded-xl mb-4 w-full h-auto">
                  <TabsTrigger
                    value="overview"
                    className="text-xs data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 text-tx-metadata"
                  >
                    Overview
                  </TabsTrigger>
                  <TabsTrigger
                    value="audio"
                    className="text-xs data-[state=active]:bg-rose-500/20 data-[state=active]:text-rose-300 text-tx-metadata"
                  >
                    Audio ({report.brokenAudio.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="covers"
                    className="text-xs data-[state=active]:bg-amber-500/20 data-[state=active]:text-amber-300 text-tx-metadata"
                  >
                    Artwork ({report.brokenCovers.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="artists"
                    className="text-xs data-[state=active]:bg-violet-500/20 data-[state=active]:text-violet-300 text-tx-metadata"
                  >
                    Artists ({report.missingArtists.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="metadata"
                    className="text-xs data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-300 text-tx-metadata"
                  >
                    Metadata ({report.missingMetadata.length})
                  </TabsTrigger>
                </TabsList>

                {/* Tab 1: Overview */}
                <TabsContent value="overview" className="space-y-4 mt-0">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-xl border border-violet-500/20 bg-violet-950/20 p-3 text-center">
                      <span className="text-xl font-bold text-tx-primary">{report.totalChecked}</span>
                      <p className="text-[11px] text-violet-300/60 mt-0.5">Total Checked</p>
                    </div>
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-center">
                      <span className="text-xl font-bold text-emerald-400">{report.healthyCount}</span>
                      <p className="text-[11px] text-emerald-300/60 mt-0.5">Fully Healthy</p>
                    </div>
                    <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-center">
                      <span className="text-xl font-bold text-rose-400">{report.brokenAudio.length}</span>
                      <p className="text-[11px] text-rose-300/60 mt-0.5">Broken Streams</p>
                    </div>
                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-center">
                      <span className="text-xl font-bold text-amber-400">{totalIssues}</span>
                      <p className="text-[11px] text-amber-300/60 mt-0.5">Total Action Items</p>
                    </div>
                  </div>

                  {totalIssues === 0 ? (
                    <div className="p-8 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 text-center space-y-2">
                      <CheckCircle className="size-10 text-emerald-400 mx-auto" />
                      <p className="text-sm font-bold text-tx-primary">Catalogue 100% Validated</p>
                      <p className="text-xs text-emerald-300/70 max-w-md mx-auto">
                        All songs have verified audio links, valid artwork URLs, linked artist entities, and required duration & metadata fields.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-violet-200">Quality Control Action Summary</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setActiveTab("audio")}
                          className="flex items-center justify-between p-3 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 text-left transition"
                        >
                          <div className="flex items-center gap-2">
                            <Music2 className="size-4 text-rose-400" />
                            <div>
                              <p className="font-semibold text-tx-heading">Audio Streams</p>
                              <p className="text-[10px] text-violet-300/60">Missing or invalid HTTP links</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-rose-500/20 text-rose-300 border-rose-500/30">
                            {report.brokenAudio.length}
                          </Badge>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveTab("covers")}
                          className="flex items-center justify-between p-3 rounded-xl border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 text-left transition"
                        >
                          <div className="flex items-center gap-2">
                            <ImageIcon className="size-4 text-amber-400" />
                            <div>
                              <p className="font-semibold text-tx-heading">Artwork & Covers</p>
                              <p className="text-[10px] text-violet-300/60">Empty or broken image URLs</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-amber-500/20 text-amber-300 border-amber-500/30">
                            {report.brokenCovers.length}
                          </Badge>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveTab("artists")}
                          className="flex items-center justify-between p-3 rounded-xl border border-violet-500/20 bg-violet-500/5 hover:bg-violet-500/10 text-left transition"
                        >
                          <div className="flex items-center gap-2">
                            <UserX className="size-4 text-violet-400" />
                            <div>
                              <p className="font-semibold text-tx-heading">Artist Relationships</p>
                              <p className="text-[10px] text-violet-300/60">Songs unlinked to artist rows</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-violet-500/20 text-violet-300 border-violet-500/30">
                            {report.missingArtists.length}
                          </Badge>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveTab("metadata")}
                          className="flex items-center justify-between p-3 rounded-xl border border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 text-left transition"
                        >
                          <div className="flex items-center gap-2">
                            <FileQuestion className="size-4 text-blue-400" />
                            <div>
                              <p className="font-semibold text-tx-heading">Metadata Gaps</p>
                              <p className="text-[10px] text-violet-300/60">Missing genre, duration, language</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                            {report.missingMetadata.length}
                          </Badge>
                        </button>
                      </div>
                    </div>
                  )}
                </TabsContent>

                {/* Tab 2: Broken Audio */}
                <TabsContent value="audio" className="space-y-3 mt-0">
                  <div className="flex items-center justify-between text-xs text-rose-300">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Music2 className="size-3.5" /> Broken Audio Streams ({report.brokenAudio.length})
                    </span>
                    <span className="text-violet-300/60 text-[11px]">Unplayable tracks in catalogue</span>
                  </div>

                  {report.brokenAudio.length === 0 ? (
                    <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-center text-xs text-emerald-300">
                      All songs have valid audio stream URLs.
                    </div>
                  ) : (
                    <ScrollArea className="h-72 pr-2">
                      <div className="space-y-2">
                        {report.brokenAudio.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs gap-3"
                          >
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
                                title="Delete Unplayable Track"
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

                {/* Tab 3: Broken Artwork */}
                <TabsContent value="covers" className="space-y-3 mt-0">
                  <div className="flex items-center justify-between text-xs text-amber-300">
                    <span className="font-semibold flex items-center gap-1.5">
                      <ImageIcon className="size-3.5" /> Missing or Broken Cover Artwork ({report.brokenCovers.length})
                    </span>
                    <span className="text-violet-300/60 text-[11px]">Visual quality issues</span>
                  </div>

                  {report.brokenCovers.length === 0 ? (
                    <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-center text-xs text-emerald-300">
                      All songs have valid cover artwork URLs.
                    </div>
                  ) : (
                    <ScrollArea className="h-72 pr-2">
                      <div className="space-y-2">
                        {report.brokenCovers.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs gap-3"
                          >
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
                                Fix Cover <ExternalLink className="size-3" />
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </TabsContent>

                {/* Tab 4: Missing Artist Relationships */}
                <TabsContent value="artists" className="space-y-3 mt-0">
                  <div className="flex items-center justify-between text-xs text-violet-300">
                    <span className="font-semibold flex items-center gap-1.5">
                      <UserX className="size-3.5" /> Missing Verified Artist Links ({report.missingArtists.length})
                    </span>
                    <span className="text-violet-300/60 text-[11px]">Unlinked to artist table</span>
                  </div>

                  {report.missingArtists.length === 0 ? (
                    <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-center text-xs text-emerald-300">
                      All songs are linked to verified artist profiles.
                    </div>
                  ) : (
                    <ScrollArea className="h-72 pr-2">
                      <div className="space-y-2">
                        {report.missingArtists.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-xs gap-3"
                          >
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

                {/* Tab 5: Incomplete Metadata */}
                <TabsContent value="metadata" className="space-y-3 mt-0">
                  <div className="flex items-center justify-between text-xs text-blue-300">
                    <span className="font-semibold flex items-center gap-1.5">
                      <FileQuestion className="size-3.5" /> Incomplete Metadata ({report.missingMetadata.length})
                    </span>
                    <span className="text-violet-300/60 text-[11px]">Duration, genre, or language gaps</span>
                  </div>

                  {report.missingMetadata.length === 0 ? (
                    <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-center text-xs text-emerald-300">
                      All songs have complete metadata entries.
                    </div>
                  ) : (
                    <ScrollArea className="h-72 pr-2">
                      <div className="space-y-2">
                        {report.missingMetadata.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs gap-3"
                          >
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
            ) : null}
          </div>

          <DialogFooter className="pt-3 border-t border-violet-500/10 flex items-center justify-between gap-2 sm:justify-between">
            <Button
              variant="ghost"
              onClick={runDiagnostics}
              disabled={loading}
              className="text-cyan-300 hover:text-cyan-200 hover:bg-cyan-500/10 text-xs flex items-center gap-1.5"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              Re-run Audit
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="border-violet-500/20 text-tx-primary hover:bg-white/5 text-xs"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Explicit Confirmation Dialog Before Permanent Deletion */}
      <AlertDialog open={!!songToDelete} onOpenChange={(open) => !open && setSongToDelete(null)}>
        <AlertDialogContent className="bg-[#090618] border-rose-500/30 text-tx-heading max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-rose-400 flex items-center gap-2">
              <AlertTriangle className="size-4" /> Confirm Song Deletion
            </AlertDialogTitle>
            <AlertDialogDescription className="text-violet-200/70 text-xs leading-relaxed">
              Are you sure you want to permanently delete <span className="font-semibold text-white">&quot;{songToDelete?.title}&quot;</span>? This track has broken or unplayable media assets. This action is irreversible and requires explicit confirmation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel
              disabled={isDeleting}
              className="bg-white/5 border-violet-500/20 text-tx-heading hover:bg-white/10 text-xs"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDeleteSong();
              }}
              disabled={isDeleting}
              className="bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs"
            >
              {isDeleting ? <Loader2 className="size-3 animate-spin mr-1" /> : <Trash2 className="size-3 mr-1" />}
              Permanently Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
