"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { getArtists, verifyArtist, rejectArtist, updateArtist, deleteArtist, bulkDeleteArtists, bulkVerifyArtists, bulkRejectArtists, bulkFeatureArtists, getArtistStats, getArtistGenres, getArtistCountries, getArtistFollowersCount, getArtistAlbumsCount, getArtistSongsList, getArtistsSongsCounts, type Artist } from "../actions/artists";
import SafeImage from "@/components/ui/SafeImage";
import { getArtistAnalytics } from "../actions/admin-pages";
import { ArtistCard } from "@/components/shared/ArtistCard";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { AdminEmptyState } from "../components/AdminEmptyState";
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
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  MoreVertical,
  Trash2,
  CheckCircle,
  CheckCircle2,
  BarChart3,
  X,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Edit3,
  XCircle,
  Eye,
  Star,
  Loader2,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

const ITEMS_PER_PAGE = 10;

const getVerificationLabel = (status: string) => {
  switch (status) {
    case "verified":
      return "Verified";
    case "pending":
      return "Pending";
    case "rejected":
      return "Rejected";
    case "unverified":
    default:
      return "Unverified";
  }
};

const getArtistInitials = (name: string | null | undefined): string => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

function ArtistAvatar({ artist }: { artist: Artist }) {
  const [imageError, setImageError] = useState(false);
  const src = artist.cover_image_url || artist.photo_url;

  if (!src || imageError) {
    return (
      <div className="flex size-full items-center justify-center bg-gradient-to-br from-violet-500 to-cyan-600 text-sm font-bold text-tx-metadata">
        {getArtistInitials(artist.name)}
      </div>
    );
  }

  return (
    <SafeImage
      src={src}
      alt={artist.name || "Artist"}
      fill
      className="object-cover"
      sizes="40px"
      onError={() => setImageError(true)}
    />
  );
}

export default function AdminArtistsPage() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewArtist, setViewArtist] = useState<Artist | null>(null);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<{ totalPlays: number; totalSongs: number; topSongs: { id: string; title: string; artist: string; plays: number; likes: number }[]; followersCount: number; albumsCount: number } | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [editArtistOpen, setEditArtistOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    country: "",
    genres: "",
    bio: "",
    display_name: "",
  });
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Artist | null>(null);
  const [verifyDialogOpen, setVerifyDialogOpen] = useState(false);
  const [verifyTarget, setVerifyTarget] = useState<Artist | null>(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<Artist | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "unverified" | "pending" | "verified" | "rejected">("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
  const [previewArtist, setPreviewArtist] = useState<Artist | null>(null);
  const [previewArtistSongs, setPreviewArtistSongs] = useState<Array<{ id: string; title: string; artist: string }>>([]);
  const [previewSongsLoading, setPreviewSongsLoading] = useState(false);
  const [stats, setStats] = useState<{ unverified: number; pending: number; verified: number; rejected: number; total: number }>({ unverified: 0, pending: 0, verified: 0, rejected: 0, total: 0 });
  const [genres, setGenres] = useState<string[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [artistSongsCounts, setArtistSongsCounts] = useState<Record<string, number>>({});
  const [selectedArtists, setSelectedArtists] = useState<Set<string>>(new Set());
  const [bulkActionDialogOpen, setBulkActionDialogOpen] = useState(false);
  const [bulkActionType, setBulkActionType] = useState<"delete" | "verify" | "reject" | "feature" | "unfeature">("delete");
  const [bulkRejectReason, setBulkRejectReason] = useState("");
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  const { toast } = useToast();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [artistsData, statsData, genresData, countriesData] = await Promise.all([
        getArtists({
          verification_status: statusFilter === "all" ? undefined : statusFilter,
          genre: genreFilter === "all" ? undefined : genreFilter,
          country: countryFilter === "all" ? undefined : countryFilter,
          is_active: activeFilter === "all" ? undefined : activeFilter === "active",
        }),
        getArtistStats(),
        getArtistGenres(),
        getArtistCountries(),
      ]);
      setArtists(artistsData);
      setStats(statsData);
      setGenres(genresData);
      setCountries(countriesData);
    } catch (err: unknown) {
      console.error("Failed to load artists:", err);
      const errMsg = err instanceof Error ? err.message : String(err);
      if (
        errMsg.includes("was not found on the server") ||
        errMsg.includes("Failed to find Server Action")
      ) {
        window.location.reload();
        return;
      }
      toast({ title: "Error", description: "Failed to load artists", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, genreFilter, countryFilter, activeFilter, toast]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();

    const channel = supabase
      .channel("artists-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "artists" }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData]);

  const filteredArtists = useMemo(
    () =>
      artists.filter(
        (artist) =>
          artist.name?.toLowerCase().includes(search.toLowerCase()) ||
          artist.display_name?.toLowerCase().includes(search.toLowerCase()) ||
          artist.country?.toLowerCase().includes(search.toLowerCase())
      ),
    [artists, search]
  );

  const totalPages = Math.ceil(filteredArtists.length / ITEMS_PER_PAGE);
  const paginatedArtists = useMemo(
    () => filteredArtists.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [filteredArtists, currentPage]
  );

  const paginatedArtistIdsKey = useMemo(
    () => paginatedArtists.map((a) => a.id).join(","),
    [paginatedArtists]
  );

  useEffect(() => {
    if (!paginatedArtistIdsKey) return;
    const ids = paginatedArtistIdsKey.split(",").filter(Boolean);
    const missingIds = ids.filter((id) => artistSongsCounts[id] === undefined);
    if (missingIds.length === 0) return;

    let isMounted = true;
    getArtistsSongsCounts(missingIds)
      .then((counts) => {
        if (!isMounted) return;
        setArtistSongsCounts((prev) => {
          const next = { ...prev };
          for (const id of missingIds) {
            next[id] = counts?.[id] ?? 0;
          }
          return next;
        });
      })
      .catch((err: unknown) => {
        const errMsg = err instanceof Error ? err.message : String(err);
        if (
          errMsg.includes("was not found on the server") ||
          errMsg.includes("Failed to find Server Action")
        ) {
          window.location.reload();
          return;
        }
        if (!isMounted) return;
        setArtistSongsCounts((prev) => {
          const next = { ...prev };
          for (const id of missingIds) {
            next[id] = next[id] ?? 0;
          }
          return next;
        });
      });

    return () => {
      isMounted = false;
    };
  }, [paginatedArtistIdsKey, artistSongsCounts]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentPage(1);
  }, [search]);

  async function handleEditArtist() {
    if (!viewArtist) return;
    try {
      const payload = new FormData();
      payload.append("name", editForm.name);
      payload.append("display_name", editForm.display_name);
      payload.append("country", editForm.country);
      payload.append("genres", editForm.genres);
      payload.append("bio", editForm.bio);

      const result = await updateArtist(viewArtist.id, payload);

      if (!result.success) {
        throw new Error(result.error);
      }

      setArtists((prev) =>
        prev.map((a) =>
          a.id === viewArtist.id
            ? { ...a, name: editForm.name, country: editForm.country, genres: editForm.genres.split(",").map((g: string) => g.trim()), bio: editForm.bio, display_name: editForm.display_name }
            : a
        )
      );
      toast({ title: "Artist updated", description: "Artist details have been updated." });
      setEditArtistOpen(false);
      setViewArtist(null);
    } catch (err) {
      console.error("Failed to update artist:", err);
      toast({ title: "Error", description: "Failed to update artist", variant: "destructive" });
    }
  }

  async function openAnalytics(artist: Artist) {
    setViewArtist(artist);
    setAnalyticsOpen(true);
    setAnalyticsLoading(true);
    const result = await getArtistAnalytics(artist.id);
    if (result.success && result.data) {
      const [followersResult, albumsResult] = await Promise.all([
        getArtistFollowersCount(artist.id),
        getArtistAlbumsCount(artist.id),
      ]);
      setAnalyticsData({
        ...(result.data as unknown as { totalPlays: number; totalSongs: number; topSongs: { id: string; title: string; artist: string; plays: number; likes: number }[] }),
        followersCount: followersResult,
        albumsCount: albumsResult,
      });
    }
    setAnalyticsLoading(false);
  }

  function openVerifyDialog(artist: Artist) {
    setVerifyTarget(artist);
    setVerifyDialogOpen(true);
  }

  async function handleVerify() {
    if (!verifyTarget) return;
    try {
      await verifyArtist(verifyTarget.id, "admin-id", "Admin Name", "admin@tunex.com");
      setArtists((prev) => prev.map((a) => (a.id === verifyTarget.id ? { ...a, verification_status: "verified" } : a)));
      toast({ title: "Artist verified", description: "The artist has been verified." });
      setVerifyDialogOpen(false);
      setVerifyTarget(null);
    } catch (err) {
      console.error("Failed to verify artist:", err);
      toast({ title: "Error", description: "Failed to verify artist", variant: "destructive" });
    }
  }

  function openRejectDialog(artist: Artist) {
    setRejectTarget(artist);
    setRejectionReason("");
    setRejectDialogOpen(true);
  }

  async function handleReject() {
    if (!rejectTarget || !rejectionReason.trim()) return;
    try {
      await rejectArtist(rejectTarget.id, "admin-id", "Admin Name", "admin@tunex.com", rejectionReason);
      setArtists((prev) => prev.map((a) => (a.id === rejectTarget.id ? { ...a, verification_status: "rejected", rejection_reason: rejectionReason } : a)));
      toast({ title: "Artist rejected", description: "The artist has been rejected." });
      setRejectDialogOpen(false);
      setRejectTarget(null);
      setRejectionReason("");
    } catch (err) {
      console.error("Failed to reject artist:", err);
      toast({ title: "Error", description: "Failed to reject artist", variant: "destructive" });
    }
  }

  function openDeleteConfirm(artist: Artist) {
    setDeleteTarget(artist);
    setDeleteDialogOpen(true);
  }

  function openPreview(artist: Artist) {
    setPreviewArtist(artist);
    setPreviewSongsLoading(true);
    setPreviewArtistSongs([]);
    getArtistSongsList(artist.id)
      .then((songs) => setPreviewArtistSongs(songs))
      .catch((err) => console.error("Failed to load preview artist songs:", err))
      .finally(() => setPreviewSongsLoading(false));
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const result = await deleteArtist(deleteTarget.id);
      if (!result.success) {
        throw new Error(result.error);
      }
      setArtists((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      toast({ title: "Artist deleted", description: "The artist has been deleted." });
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    } catch (err) {
      console.error("Failed to delete artist:", err);
      toast({ title: "Error", description: err instanceof Error ? err.message : "Failed to delete artist", variant: "destructive" });
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedArtists(new Set(paginatedArtists.map((a) => a.id)));
    } else {
      setSelectedArtists(new Set());
    }
  };

  const handleSelectArtist = (id: string, checked: boolean) => {
    setSelectedArtists((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  async function handleExecuteBulkAction() {
    if (selectedArtists.size === 0) return;
    setIsBulkProcessing(true);
    const ids = Array.from(selectedArtists);
    try {
      if (bulkActionType === "delete") {
        const res = await bulkDeleteArtists(ids);
        if (res.success) {
          setArtists((prev) => prev.filter((a) => !selectedArtists.has(a.id)));
          toast({ title: "Artists deleted", description: `Deleted ${ids.length} artists.` });
        } else {
          throw new Error(res.error);
        }
      } else if (bulkActionType === "verify") {
        await bulkVerifyArtists(ids, "admin-id", "Admin", "admin@tunex.com");
        setArtists((prev) =>
          prev.map((a) => (selectedArtists.has(a.id) ? { ...a, verification_status: "verified" } : a))
        );
        toast({ title: "Artists verified", description: `Verified ${ids.length} artists.` });
      } else if (bulkActionType === "reject") {
        await bulkRejectArtists(
          ids,
          "admin-id",
          "Admin",
          "admin@tunex.com",
          bulkRejectReason.trim() || "Rejected in bulk admin review"
        );
        setArtists((prev) =>
          prev.map((a) =>
            selectedArtists.has(a.id)
              ? { ...a, verification_status: "rejected", rejection_reason: bulkRejectReason.trim() || "Rejected in bulk admin review" }
              : a
          )
        );
        toast({ title: "Artists rejected", description: `Rejected ${ids.length} artists.` });
      } else if (bulkActionType === "feature") {
        await bulkFeatureArtists(ids, true);
        toast({ title: "Artists featured", description: `Featured ${ids.length} artists.` });
      } else if (bulkActionType === "unfeature") {
        await bulkFeatureArtists(ids, false);
        toast({ title: "Artists unfeatured", description: `Unfeatured ${ids.length} artists.` });
      }
      setSelectedArtists(new Set());
      setBulkActionDialogOpen(false);
    } catch (err: unknown) {
      console.error("Bulk action failed:", err);
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to execute bulk action",
        variant: "destructive",
      });
    } finally {
      setIsBulkProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Artist Management"
        description="Manage all artists"
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Artists" },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" asChild className="border-cyan-500/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20">
              <Link href="/admin/artists/auto-detection">
                <Sparkles className="mr-2 size-4 text-cyan-400" />
                Auto-Detection
                {stats.pending > 0 && (
                  <Badge className="ml-2 bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px]">
                    {stats.pending} pending
                  </Badge>
                )}
              </Link>
            </Button>
            <Button asChild className="bg-gradient-to-r from-[#8b5cf6] to-cyan-600 hover:from-[#7c3aed] hover:to-cyan-700">
              <Link href="/admin/artists/add">
                <UserPlus className="mr-2 size-4" /> Add Artist
              </Link>
            </Button>
          </div>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-cyan-400/60" />
            <Input
              placeholder="Search artists..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border-cyan-500/20 bg-[#070e1e]/80 pl-9 text-slate-100 placeholder:text-slate-500 focus-visible:ring-cyan-500 rounded-xl"
            />
            {search && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 size-6 -translate-y-1/2 text-slate-400 hover:text-cyan-200"
                onClick={() => setSearch("")}
              >
                <X className="size-3" />
              </Button>
            )}
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="border border-cyan-500/20 bg-[#070e1e] text-slate-200 px-3 py-2 rounded-xl text-xs focus:ring-1 focus:ring-cyan-400 outline-none"
          >
            <option value="all">All Verification</option>
            <option value="unverified">Unverified</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value as typeof activeFilter)}
            className="border border-cyan-500/20 bg-[#070e1e] text-slate-200 px-3 py-2 rounded-xl text-xs focus:ring-1 focus:ring-cyan-400 outline-none"
          >
            <option value="all">All Activity</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className="border border-cyan-500/20 bg-[#070e1e] text-slate-200 px-3 py-2 rounded-xl text-xs focus:ring-1 focus:ring-cyan-400 outline-none"
          >
            <option value="all">All Genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="border border-cyan-500/20 bg-[#070e1e] text-slate-200 px-3 py-2 rounded-xl text-xs focus:ring-1 focus:ring-cyan-400 outline-none"
          >
            <option value="all">All Countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <div className="rounded-xl border border-cyan-500/15 bg-cyan-500/10 px-3 py-1.5 text-center">
            <p className="text-[10px] text-cyan-400 uppercase tracking-wider font-semibold">Unverified</p>
            <p className="text-base font-bold text-cyan-200">{stats.unverified || 0}</p>
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-center">
            <p className="text-[10px] text-amber-400 uppercase tracking-wider font-semibold">Pending</p>
            <p className="text-base font-bold text-amber-300">{stats.pending || 0}</p>
          </div>
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-center">
            <p className="text-[10px] text-emerald-400 uppercase tracking-wider font-semibold">Verified</p>
            <p className="text-base font-bold text-emerald-300">{stats.verified || 0}</p>
          </div>
        </div>
      </motion.div>

      {selectedArtists.size > 0 && (
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-cyan-500/30 bg-[#061026]/90 backdrop-blur-md shadow-lg shadow-cyan-950/40">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-cyan-300">
              {selectedArtists.size} artist{selectedArtists.size > 1 ? "s" : ""} selected
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedArtists(new Set())}
              className="h-7 text-xs text-slate-400 hover:text-slate-200"
            >
              Clear selection
            </Button>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBulkActionType("verify");
                setBulkActionDialogOpen(true);
              }}
              className="h-8 border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-xs rounded-lg"
            >
              <CheckCircle2 className="mr-1.5 size-3.5" /> Verify
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBulkActionType("reject");
                setBulkRejectReason("");
                setBulkActionDialogOpen(true);
              }}
              className="h-8 border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 text-xs rounded-lg"
            >
              <XCircle className="mr-1.5 size-3.5" /> Reject
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBulkActionType("feature");
                setBulkActionDialogOpen(true);
              }}
              className="h-8 border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs rounded-lg"
            >
              <Star className="mr-1.5 size-3.5" /> Feature
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                setBulkActionType("delete");
                setBulkActionDialogOpen(true);
              }}
              className="h-8 bg-rose-600 hover:bg-rose-700 text-xs rounded-lg shadow-md shadow-rose-900/20"
            >
              <Trash2 className="mr-1.5 size-3.5" /> Delete
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-cyan-500/15 bg-[#111A32]/80 backdrop-blur-xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-[#8b5cf6]/10 animate-pulse" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-32 bg-[#8b5cf6]/10 rounded animate-pulse" />
                  <div className="h-3 w-48 bg-[#8b5cf6]/10 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-[#8b5cf6]/10 hover:bg-transparent">
                <TableHead className="text-[#8B5CF6]/70 w-10">
                  <Checkbox
                    checked={
                      selectedArtists.size === paginatedArtists.length &&
                      paginatedArtists.length > 0
                    }
                    onCheckedChange={(checked) => handleSelectAll(!!checked)}
                  />
                </TableHead>
                <TableHead className="text-[#8B5CF6]/70">Avatar</TableHead>
                <TableHead className="text-[#8B5CF6]/70">Name</TableHead>
                <TableHead className="text-[#8B5CF6]/70">Display Name</TableHead>
                <TableHead className="text-[#8B5CF6]/70">Country</TableHead>
                <TableHead className="text-[#8B5CF6]/70">Genres</TableHead>
                <TableHead className="text-[#8B5CF6]/70">Status</TableHead>
                <TableHead className="text-[#8B5CF6]/70">Songs</TableHead>
                <TableHead className="text-[#8B5CF6]/70">Followers</TableHead>
                <TableHead className="text-[#8B5CF6]/70">Add Date</TableHead>
                <TableHead className="text-[#8B5CF6]/70 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
            <TableBody>
                {paginatedArtists.length > 0 ? (
                  paginatedArtists.map((artist: Artist) => (
                  <TableRow key={artist.id} className="border-violet-500/15 hover:bg-violet-950/40">
                    <TableCell className="w-10">
                      <Checkbox
                        checked={selectedArtists.has(artist.id)}
                        onCheckedChange={(checked) => handleSelectArtist(artist.id, !!checked)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="relative size-10 overflow-hidden rounded-lg bg-violet-950/40">
                        <ArtistAvatar artist={artist} />
                      </div>
                    </TableCell>
                    <TableCell className="text-tx-metadata font-medium">
                      <div className="flex items-center gap-1.5">
                        <p>{artist.name}</p>
                        {artist.is_verified && (
                          <CheckCircle2 className="size-3.5 text-cyan-400" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-violet-300/70">
                      {artist.display_name || "Not added"}
                    </TableCell>
                    <TableCell className="text-violet-300/70">{artist.country || "Not added"}</TableCell>
                    <TableCell className="text-violet-300/70">
                      {artist.genres?.slice(0, 2).join(", ") || "Not added"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <div className="flex gap-1.5 flex-wrap">
                          <Badge
                            className={
                              artist.verification_status === "verified"
                                ? "bg-emerald-500/20 text-emerald-400"
                                : artist.verification_status === "pending"
                                ? "bg-cyan-500/20 text-cyan-400"
                                : artist.verification_status === "rejected"
                                ? "bg-red-500/20 text-red-400"
                                : "bg-violet-950/40 text-violet-300/70"
                            }
                          >
                            {getVerificationLabel(artist.verification_status)}
                          </Badge>
                          {artist.is_featured && (
                            <Badge className="bg-violet-500/20 text-violet-400">
                              * Featured
                            </Badge>
                          )}
                          {artist.is_active ? (
                            <Badge className="bg-blue-500/20 text-blue-400">
                              Active
                            </Badge>
                          ) : (
                            <Badge className="bg-violet-950/40 text-violet-300/70">
                              Inactive
                            </Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-violet-300/70 text-sm font-medium">{artistSongsCounts[artist.id] ?? "—"}</TableCell>
                    <TableCell className="text-violet-300/70 text-sm">{artist.followers?.toLocaleString() || 0}</TableCell>
                    <TableCell className="text-violet-300/70 text-xs">
                      {artist.created_at
                        ? new Date(artist.created_at).toLocaleDateString()
                        : "N/A"}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-violet-300/70 hover:text-tx-hover">
                            <MoreVertical className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-[#0d1117] border-violet-500/20">
                          <DropdownMenuItem asChild className="text-tx-metadata hover:bg-violet-950/30">
                            <Link href={`/admin/artists/${artist.id}/edit`}>
                              <Edit3 className="mr-2 size-4" /> Edit
                            </Link>
                          </DropdownMenuItem>
                          {artist.verification_status === "pending" && (
                            <DropdownMenuItem onClick={() => openVerifyDialog(artist)} className="text-tx-metadata hover:bg-violet-950/30">
                              <CheckCircle className="mr-2 size-4" /> Verify Artist
                            </DropdownMenuItem>
                          )}
                          {artist.verification_status === "pending" && (
                            <DropdownMenuItem onClick={() => openRejectDialog(artist)} className="text-tx-metadata hover:bg-violet-950/30">
                              <XCircle className="mr-2 size-4" /> Reject Artist
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => openAnalytics(artist)} className="text-tx-metadata hover:bg-violet-950/30">
                            <BarChart3 className="mr-2 size-4" /> Analytics
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openPreview(artist)} className="text-tx-metadata hover:bg-violet-950/30">
                            <Eye className="mr-2 size-4" /> Preview
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openDeleteConfirm(artist)} className="text-cyan-400 hover:bg-cyan-500/10">
                            <Trash2 className="mr-2 size-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={9}>
                    <AdminEmptyState
                      icon={<UserPlus className="size-6" />}
                      title="No artists found"
                      description="Try adjusting your search or filter criteria."
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
            </Table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-violet-300/70">
            Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredArtists.length)} of{" "}
            {filteredArtists.length} artists
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30 disabled:opacity-50"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-sm text-tx-primary">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30 disabled:opacity-50"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={editArtistOpen} onOpenChange={setEditArtistOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading">
          <DialogHeader>
            <DialogTitle>Edit Artist</DialogTitle>
            <DialogDescription className="text-violet-300/70">Update artist details</DialogDescription>
          </DialogHeader>
          {viewArtist && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-violet-300/50 uppercase tracking-wider block mb-1">Name</label>
                <Input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="border-violet-500/20 bg-violet-950/40 text-tx-primary focus-visible:ring-violet-500"
                />
              </div>
              <div>
                <label className="text-xs text-violet-300/50 uppercase tracking-wider block mb-1">Display Name</label>
                <Input
                  value={editForm.display_name}
                  onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })}
                  className="border-violet-500/20 bg-violet-950/40 text-tx-primary focus-visible:ring-violet-500"
                />
              </div>
              <div>
                <label className="text-xs text-violet-300/50 uppercase tracking-wider block mb-1">Country</label>
                <Input
                  value={editForm.country}
                  onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                  className="border-violet-500/20 bg-violet-950/40 text-tx-primary focus-visible:ring-violet-500"
                />
              </div>
              <div>
                <label className="text-xs text-violet-300/50 uppercase tracking-wider block mb-1">Genres (comma separated)</label>
                <Input
                  value={editForm.genres}
                  onChange={(e) => setEditForm({ ...editForm, genres: e.target.value })}
                  className="border-violet-500/20 bg-violet-950/40 text-tx-primary focus-visible:ring-violet-500"
                />
              </div>
              <div>
                <label className="text-xs text-violet-300/50 uppercase tracking-wider block mb-1">Bio</label>
                <textarea
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                  className="w-full rounded-md border border-violet-500/20 bg-violet-950/40 p-2 text-tx-primary focus-visible:ring-violet-500 min-h-[80px]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setEditArtistOpen(false)} className="border-violet-500/20 text-tx-primary hover:bg-violet-950/30">
                  Cancel
                </Button>
                <Button onClick={handleEditArtist} className="bg-gradient-to-r from-violet-500 to-cyan-600 hover:from-violet-600 hover:to-cyan-700">
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={analyticsOpen} onOpenChange={setAnalyticsOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-2xl">
          <DialogHeader>
            <DialogTitle>Artist Analytics</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              {viewArtist?.name ? `${viewArtist.name}'s analytics` : "Analytics"}
            </DialogDescription>
          </DialogHeader>
          {analyticsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full bg-violet-950/30" />
              ))}
            </div>
          ) : analyticsData ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="rounded-lg border border-violet-500/20 bg-violet-950/40 p-3 text-center">
                  <p className="text-xl font-bold text-violet-400">{analyticsData.totalPlays || 0}</p>
                  <p className="text-[10px] text-violet-300/70 uppercase tracking-wider">Total Plays</p>
                </div>
                <div className="rounded-lg border border-violet-500/20 bg-violet-950/40 p-3 text-center">
                  <p className="text-xl font-bold text-violet-400">{analyticsData.totalSongs || 0}</p>
                  <p className="text-[10px] text-violet-300/70 uppercase tracking-wider">Total Songs</p>
                </div>
                <div className="rounded-lg border border-violet-500/20 bg-violet-950/40 p-3 text-center">
                  <p className="text-xl font-bold text-violet-400">{analyticsData.followersCount || 0}</p>
                  <p className="text-[10px] text-violet-300/70 uppercase tracking-wider">Followers</p>
                </div>
                <div className="rounded-lg border border-violet-500/20 bg-violet-950/40 p-3 text-center">
                  <p className="text-xl font-bold text-violet-400">{analyticsData.albumsCount || 0}</p>
                  <p className="text-[10px] text-violet-300/70 uppercase tracking-wider">Albums</p>
                </div>
                <div className="rounded-lg border border-violet-500/20 bg-violet-950/40 p-3 text-center">
                  <p className="text-xl font-bold text-violet-400">
                    {analyticsData.topSongs?.length || 0}
                  </p>
                  <p className="text-[10px] text-violet-300/70 uppercase tracking-wider">Top Songs</p>
                </div>
              </div>
              {analyticsData.topSongs && analyticsData.topSongs.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-tx-heading mb-3">Top Songs</h4>
                  <div className="space-y-2">
                    {analyticsData.topSongs.map((song, index) => (
                      <div key={song.id} className="flex items-center justify-between rounded-lg border border-violet-500/15 bg-violet-950/40 p-3">
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-violet-300/50 w-4">{index + 1}</span>
                          <div>
                            <p className="text-sm text-tx-heading">{song.title}</p>
                            <p className="text-xs text-violet-300/70">{song.artist}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-violet-400">{song.plays || 0} plays</p>
                          <p className="text-xs text-violet-300/70">{song.likes || 0} likes</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-center text-violet-300/70 py-8">No analytics data available</p>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={verifyDialogOpen} onOpenChange={setVerifyDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-metadata">
          <AlertDialogHeader>
            <AlertDialogTitle>Verify Artist</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to verify &quot;{verifyTarget?.name}&quot;? This will add a verified badge to their profile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-metadata hover:bg-violet-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleVerify} className="bg-cyan-600 hover:bg-cyan-700">Verify</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-metadata">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Artist</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to delete &quot;{deleteTarget?.name}&quot;? This action cannot be undone and will also remove their images from storage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-metadata hover:bg-violet-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-cyan-600 hover:bg-cyan-700">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-metadata">
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Artist</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to reject &quot;{rejectTarget?.name}&quot;? Please provide a reason.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label className="text-sm font-medium">Rejection Reason</label>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter the reason for rejection..."
              className="w-full rounded-md border border-violet-500/20 bg-violet-950/40 p-2 text-tx-primary focus-visible:ring-violet-500 min-h-[80px]"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReject} disabled={!rejectionReason.trim()} className="bg-cyan-600 hover:bg-cyan-700">
              Reject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!previewArtist} onOpenChange={() => setPreviewArtist(null)}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-lg">
          <DialogHeader>
            <DialogTitle>Preview Artist</DialogTitle>
          </DialogHeader>
          {previewArtist && (
            <div className="space-y-4">
              <div className="flex justify-center">
                <ArtistCard
                  artist={{
                    id: previewArtist.id,
                    name: previewArtist.name,
                    image: previewArtist.photo_url ?? undefined,
                    cover_image_url: previewArtist.cover_image_url ?? undefined,
                    followers: previewArtist.plays ?? undefined,
                    bio: previewArtist.bio ?? undefined,
                    is_verified: previewArtist.verification_status === "verified",
                    genres: previewArtist.genres,
                  }}
                />
              </div>
              <div>
                <h3 className="text-sm font-medium text-violet-200/90 mb-2">Associated Songs</h3>
                {previewSongsLoading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-8 rounded bg-violet-950/30 animate-pulse" />
                    ))}
                  </div>
                ) : previewArtistSongs.length === 0 ? (
                  <p className="text-xs text-violet-300/70">No songs found for this artist.</p>
                ) : (
                  <div className="space-y-1 max-h-60 overflow-y-auto">
                    {previewArtistSongs.map((song) => (
                      <div
                        key={song.id}
                        className="flex items-center justify-between rounded-md border border-violet-500/10 bg-violet-950/20 px-3 py-2"
                      >
                        <span className="text-sm text-[#B8C4D9] truncate">{song.title}</span>
                        <span className="text-xs text-violet-300/70 truncate ml-2">{song.artist}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={bulkActionDialogOpen} onOpenChange={setBulkActionDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-metadata">
          <AlertDialogHeader>
            <AlertDialogTitle className="capitalize">
              {bulkActionType === "delete"
                ? "Delete Artists"
                : bulkActionType === "verify"
                ? "Verify Artists"
                : bulkActionType === "reject"
                ? "Reject Artists"
                : bulkActionType === "feature"
                ? "Feature Artists"
                : "Unfeature Artists"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              {bulkActionType === "delete"
                ? `Are you sure you want to permanently delete ${selectedArtists.size} selected artist(s)? This action cannot be undone.`
                : bulkActionType === "verify"
                ? `Are you sure you want to mark ${selectedArtists.size} selected artist(s) as verified?`
                : bulkActionType === "reject"
                ? `Please provide a reason for rejecting the ${selectedArtists.size} selected artist(s).`
                : bulkActionType === "feature"
                ? `Feature ${selectedArtists.size} selected artist(s) on the platform?`
                : `Unfeature ${selectedArtists.size} selected artist(s)?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {bulkActionType === "reject" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">Rejection Reason</label>
              <textarea
                value={bulkRejectReason}
                onChange={(e) => setBulkRejectReason(e.target.value)}
                placeholder="Reason for rejecting these artists..."
                className="w-full rounded-md border border-violet-500/20 bg-violet-950/40 p-2 text-tx-primary focus-visible:ring-violet-500 min-h-[80px]"
              />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isBulkProcessing}
              className="border-violet-500/20 bg-violet-950/40 text-tx-metadata hover:bg-violet-950/30"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleExecuteBulkAction}
              disabled={isBulkProcessing || (bulkActionType === "reject" && !bulkRejectReason.trim())}
              className={
                bulkActionType === "delete"
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-cyan-600 hover:bg-cyan-700"
              }
            >
              {isBulkProcessing ? (
                <div className="flex items-center gap-1.5">
                  <Loader2 className="size-4 animate-spin" />
                  <span>Processing...</span>
                </div>
              ) : (
                "Confirm"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

