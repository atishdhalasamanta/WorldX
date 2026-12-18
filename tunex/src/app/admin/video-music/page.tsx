/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { motion } from "framer-motion";
import { getAllVideoSongs, deleteVideoSong } from "../actions";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { formatDuration } from "@/lib/utils";
import {
  Search,
  MoreVertical,
  Trash2,
  Video,
  ChevronLeft,
  ChevronRight,
  Plus,
} from "lucide-react";

const ITEMS_PER_PAGE = 10;

export default function AdminVideoMusicPage() {
  const [videos, setVideos] = useState<Record<string,  any>[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Record<string,  any> | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    getAllVideoSongs()
      .then((result) => {
        if (result.success) {
          setVideos(result.data || []);
        }
      })
      .catch((err) => {
        console.error("Failed to load video songs:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const filteredVideos = videos.filter((video) => {
    const matchesSearch =
      video.title?.toLowerCase().includes(search.toLowerCase()) ||
      video.artist?.toLowerCase().includes(search.toLowerCase()) ||
      video.genre?.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "all" || video.status === filter;
    return matchesSearch && matchesFilter;
  });

  const totalPages = Math.ceil(filteredVideos.length / ITEMS_PER_PAGE);
  const paginatedVideos = filteredVideos.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentPage(1);
  }, [search]);

  async function handleDelete() {
    if (!deleteTarget) return;
    const result = await deleteVideoSong(deleteTarget.id);
    if (result.success) {
      setVideos((prev) => prev.filter((v) => v.id !== deleteTarget.id));
      toast({ title: "Video deleted", description: "The video has been deleted successfully." });
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-1"
      >
        <h1 className="text-3xl font-bold text-tx-heading">Video Songs</h1>
        <p className="text-violet-300/70">Manage all video songs in the library</p>
      </motion.div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/70" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search video songs..."
              className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full rounded-lg border border-violet-500/20 bg-violet-950/40 px-3 py-2 text-sm text-tx-primary sm:w-40"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <Button
          asChild
          className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600"
        >
          <a href="/admin/video-music/add">
            <Plus className="mr-2 size-4" />
            Add Video Song
          </a>
        </Button>
      </div>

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
                <TableHead className="text-violet-300/70">Thumbnail</TableHead>
                <TableHead className="text-violet-300/70">Title</TableHead>
                <TableHead className="text-violet-300/70">Artist</TableHead>
                <TableHead className="text-violet-300/70">Genre</TableHead>
                <TableHead className="text-violet-300/70">Duration</TableHead>
                <TableHead className="text-violet-300/70">Status</TableHead>
                <TableHead className="text-right text-violet-300/70">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedVideos.length > 0 ? (
                paginatedVideos.map((video, index) => (
                  <motion.tr
                    key={video.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="border-violet-500/15 hover:bg-violet-950/40 transition-colors"
                  >
                    <TableCell>
                      <div className="flex size-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500/20 to-indigo-500/20">
                        {video.thumbnail_url ? (
                          <SafeImage src={video.thumbnail_url} alt={video.title} width={48} height={48} className="size-12 rounded-lg object-cover" />
                        ) : (
                          <Video className="size-6 text-purple-400" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-tx-heading font-medium">{video.title}</TableCell>
                    <TableCell className="text-violet-300/70">{video.artist}</TableCell>
                    <TableCell className="text-violet-300/70">{video.genre}</TableCell>
                    <TableCell className="text-violet-300/70">{formatDuration(video.duration)}</TableCell>
                    <TableCell>
                      <Badge
                        className={
                              video.status === "active"
                                ? "bg-cyan-500/20 text-cyan-400"
                            : video.status === "pending"
                            ? "bg-lime-500/20 text-lime-400"
                            : video.status === "draft"
                            ? "bg-violet-950/40 text-violet-300/70"
                            : "bg-cyan-500/20 text-cyan-400"
                        }
                      >
                        {video.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30">
                            <MoreVertical className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-[#111A32] border-violet-500/20 text-tx-primary">
                          <DropdownMenuItem
                            onClick={() => {
                              setDeleteTarget(video);
                              setDeleteDialogOpen(true);
                            }}
                            className="text-cyan-400 focus:bg-cyan-500/10 focus:text-cyan-300"
                          >
                            <Trash2 className="mr-2 size-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </motion.tr>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-violet-300/70 py-8">
                    No video songs found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </motion.div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-violet-300/70">
            Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredVideos.length)} of {filteredVideos.length} videos
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30 disabled:opacity-50"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-sm text-violet-300/70">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30 disabled:opacity-50"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Video Song</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to delete this video song? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-cyan-600 hover:bg-cyan-700">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}