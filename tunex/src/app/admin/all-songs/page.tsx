"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import { getSongs, deleteSong } from "../actions/songs";
import type { Song } from "../actions/songs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/components/ui/pagination";
import {
  Search,
  Play,
  MoreVertical,
  Trash2,
  Music2,
  Film,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { usePlayerStore, type Song as PlayerSong } from "@/lib/playerStore";
import { useRouter } from "next/navigation";
import { CUSTOM_THEME } from "@/app/admin/ui/theme";
import { formatDuration } from "@/lib/utils";

function PaginationItems({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  const getPageRange = () => {
    const delta = 1;
    const range: (number | "ellipsis")[] = [];
    const left = Math.max(2, currentPage - delta);
    const right = Math.min(totalPages - 1, currentPage + delta);

    range.push(1);
    if (left > 2) range.push("ellipsis");
    for (let i = left; i <= right; i++) range.push(i);
    if (right < totalPages - 1) range.push("ellipsis");
    if (totalPages > 1) range.push(totalPages);

    return range;
  };

  if (totalPages <= 1) return null;

  return (
    <PaginationContent>
      <PaginationItem>
        <PaginationPrevious
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className={
            currentPage === 1
              ? "pointer-events-none opacity-50"
              : "cursor-pointer"
          }
          style={
            currentPage === 1
              ? {}
              : { color: CUSTOM_THEME.secondaryText }
          }
        />
      </PaginationItem>
      {getPageRange().map((page, idx) =>
        page === "ellipsis" ? (
          <PaginationItem key={`ellipsis-${idx}`}>
            <PaginationEllipsis />
          </PaginationItem>
        ) : (
          <PaginationItem key={page}>
            <PaginationLink
              onClick={() => onPageChange(page)}
              isActive={page === currentPage}
              className="cursor-pointer"
              style={
                page !== currentPage
                  ? { color: CUSTOM_THEME.secondaryText }
                  : {}
              }
            >
              {page}
            </PaginationLink>
          </PaginationItem>
        )
      )}
      <PaginationItem>
        <PaginationNext
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          className={
            currentPage === totalPages
              ? "pointer-events-none opacity-50"
              : "cursor-pointer"
          }
          style={
            currentPage === totalPages
              ? {}
              : { color: CUSTOM_THEME.secondaryText }
          }
        />
      </PaginationItem>
    </PaginationContent>
  );
}

export default function AllSongsPage() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSongs, setTotalSongs] = useState(0);
  const pageSize = 20;
  const { toast } = useToast();
  const router = useRouter();
  const _playSong = usePlayerStore((state) => state.playSong);
  const setPlayerSongs = usePlayerStore((state) => state.setSongs);

  useEffect(() => {
    let cancelled = false;

    async function doLoad() {
      setIsLoading(true);
      try {
        const result = await getSongs(
          { search: searchQuery || undefined },
          { page: currentPage, pageSize }
        );
        if (!cancelled && result.songs) {
          setSongs(result.songs);
          setTotalPages(result.totalPages);
          setTotalSongs(result.total);
        }
      } catch {
        if (!cancelled) {
          toast({
            title: "Error",
            description: "Failed to load songs",
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    queueMicrotask(() => doLoad());
    return () => {
      cancelled = true;
    };
  }, [searchQuery, currentPage, toast]);

  const handlePlaySong = (song: Song) => {
    const mappedSong: PlayerSong = {
      id: song.id,
      title: song.title,
      artist: song.artist,
      image: song.cover_url || song.thumbnail || "",
      audio: song.audio_url || "",
      album: song.album,
      genre: song.genre,
      duration: song.duration,
      videoUrl: song.video_url ?? undefined,
      videoThumbnail: song.video_thumbnail ?? undefined,
      hasVideo: song.has_video,
      videoDuration: song.video_duration,
      lyrics: song.lyrics,
      lyricsType: song.lyrics_type,
      hasLyrics: !!song.lyrics,
      isVerified: false,
      plays: song.plays,
      videoUrlStoragePath: song.video_storage_path ?? undefined,
      audioUrlStoragePath: song.audio_storage_path ?? undefined,
      coverStoragePath: song.thumbnail_storage_path ?? undefined,
      cover_url: song.cover_url ?? undefined,
      audio_url: song.audio_url ?? undefined,
      themeColor: song.theme_color ?? undefined,
    };

    setPlayerSongs(
      songs.map((s) => ({
        ...mappedSong,
        id: s.id,
        title: s.title,
        artist: s.artist,
        image: s.cover_url || s.thumbnail || "",
        audio: s.audio_url || "",
        album: s.album,
        genre: s.genre,
        duration: s.duration,
        themeColor: s.theme_color ?? undefined,
      }))
    );

    const allPlayerSongs = songs.map((s) => ({
      ...mappedSong,
      id: s.id,
      title: s.title,
      artist: s.artist,
      image: s.cover_url || s.thumbnail || "",
      audio: s.audio_url || "",
      album: s.album,
      genre: s.genre,
      duration: s.duration,
      themeColor: s.theme_color ?? undefined,
    }));
    usePlayerStore.getState().playCollection(allPlayerSongs, 0);
  };

  const handleDeleteClick = (songId: string, title: string) => {
    setDeleteTarget({ id: songId, title });
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteSong(deleteTarget.id);
      toast({
        title: "Success",
        description: `Song "${deleteTarget.title}" deleted`,
      });
      setSongs((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setTotalSongs((prev) => prev - 1);
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete song",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const filteredSongs = songs.filter((song) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      song.title?.toLowerCase().includes(query) ||
      song.artist?.toLowerCase().includes(query) ||
      song.movie_name?.toLowerCase().includes(query)
    );
  });

  return (
    <div
      className="min-h-screen p-4 md:p-6 lg:p-8 relative overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${CUSTOM_THEME.pageBackground} 0%, ${CUSTOM_THEME.secondaryBackground} 50%, ${CUSTOM_THEME.pageBackground} 100%)`,
      }}
    >
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 size-[600px] rounded-full bg-violet-950/15 blur-[160px]" />
        <div className="absolute -right-40 top-20 size-[550px] rounded-full bg-purple-950/10 blur-[160px]" />
        <div className="absolute bottom-0 left-1/3 size-[600px] rounded-full bg-cyan-950/10 blur-[170px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <h1
          className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent"
        >
          All Songs
        </h1>
        <p className="text-sm mt-1" style={{ color: CUSTOM_THEME.mutedText }}>
          Manage all existing songs in the library
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="mb-6"
      >
        <div className="relative max-w-md">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
            style={{ color: CUSTOM_THEME.iconColor }}
          />
          <Input
            placeholder="Search all songs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 pl-9 rounded-lg border-2 backdrop-blur-sm"
            style={{
              backgroundColor: `rgba(${parseInt(CUSTOM_THEME.inputBackground.slice(1, 3), 16)}, ${parseInt(CUSTOM_THEME.inputBackground.slice(3, 5), 16)}, ${parseInt(CUSTOM_THEME.inputBackground.slice(5, 7), 16)}, 0.8)`,
              borderColor: CUSTOM_THEME.borderColor,
              color: CUSTOM_THEME.inputText,
            }}
          />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="rounded-2xl border-2 overflow-hidden"
        style={{
          backgroundColor: CUSTOM_THEME.cardBackground,
          borderColor: CUSTOM_THEME.borderColor,
        }}
      >
        {isLoading ? (
          <div className="p-4 space-y-4">
            <div className="space-y-3">
              {Array.from({ length: pageSize }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-14 w-full rounded-xl"
                  style={{ backgroundColor: CUSTOM_THEME.surfaceColor }}
                />
              ))}
            </div>
            <Progress value={undefined} className="h-1 w-full" />
          </div>
        ) : filteredSongs.length === 0 ? (
          <div className="p-6">
            {searchQuery ? (
              <Alert className="border-[#6366F1]/30 bg-[#17213B]/80">
                <AlertCircle className="size-4" style={{ color: CUSTOM_THEME.accentColor }} />
                <AlertTitle className="text-sm font-medium" style={{ color: CUSTOM_THEME.primaryText }}>
                  No songs match your search
                </AlertTitle>
                <AlertDescription style={{ color: CUSTOM_THEME.mutedText }}>
                  Try adjusting your search query to find what you&apos;re looking for.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="text-center py-16">
                <div
                  className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: `${CUSTOM_THEME.accentColor}15` }}
                >
                  <Music2
                    className="w-8 h-8"
                    style={{ color: CUSTOM_THEME.iconColor }}
                  />
                </div>
                <h3
                  className="text-xl font-semibold mb-2"
                  style={{ color: CUSTOM_THEME.primaryText }}
                >
                  No songs yet
                </h3>
                <p className="text-sm max-w-xs mx-auto" style={{ color: CUSTOM_THEME.mutedText }}>
                  Upload your first song to get started managing your music library.
                </p>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow style={{ borderColor: CUSTOM_THEME.borderColor }}>
                    <TableHead style={{ color: CUSTOM_THEME.mutedText }}>Artwork</TableHead>
                    <TableHead style={{ color: CUSTOM_THEME.mutedText }}>Title</TableHead>
                    <TableHead style={{ color: CUSTOM_THEME.mutedText }}>Artist</TableHead>
                    <TableHead style={{ color: CUSTOM_THEME.mutedText }}>Duration</TableHead>
                     <TableHead style={{ color: CUSTOM_THEME.mutedText }}>Movie Name</TableHead>
                    <TableHead style={{ color: CUSTOM_THEME.mutedText }}>Genre</TableHead>
                    <TableHead className="w-12 text-right" style={{ color: CUSTOM_THEME.mutedText }} />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSongs.map((song) => (
                    <TableRow
                      key={song.id}
                      style={{ borderColor: CUSTOM_THEME.borderColor }}
                      className="group"
                    >
                      <TableCell>
                        <div
                          className="relative w-10 h-10 rounded-lg overflow-hidden border shrink-0"
                          style={{ borderColor: CUSTOM_THEME.borderColor }}
                        >
                          {song.cover_url || song.thumbnail ? (
                            <SafeImage
                              src={song.cover_url || song.thumbnail || ""}
                              alt={song.title}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div
                              className="w-full h-full flex items-center justify-center"
                              style={{ backgroundColor: CUSTOM_THEME.surfaceColor }}
                            >
                              <Music2 className="w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p
                            className="font-medium truncate min-w-[150px] max-w-xs"
                            style={{ color: CUSTOM_THEME.primaryText }}
                            title={song.title}
                          >
                            {song.title}
                          </p>
                          {song.status && (
                            <Badge
                              variant="outline"
                              className="text-xs mt-1"
                              style={{
                                borderColor: CUSTOM_THEME.borderColor,
                                color: CUSTOM_THEME.mutedText,
                              }}
                            >
                              {song.status}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell
                        className="truncate min-w-[120px] max-w-xs"
                        style={{ color: CUSTOM_THEME.secondaryText }}
                      >
                        {song.artist}
                      </TableCell>
                      <TableCell
                        className="tabular-nums min-w-[60px]"
                        style={{ color: CUSTOM_THEME.mutedText }}
                      >
                        {formatDuration(song.duration)}
                      </TableCell>
                      <TableCell className="min-w-[100px]">
                        {song.movie_name ? (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium whitespace-nowrap"
                            style={{
                              backgroundColor: `${CUSTOM_THEME.accentColor}20`,
                              color: CUSTOM_THEME.secondaryText,
                            }}
                          >
                            <Film className="w-3 h-3 shrink-0" />
                            {song.movie_name}
                          </span>
                        ) : (
                          <span
                            className="text-xs whitespace-nowrap"
                            style={{ color: CUSTOM_THEME.mutedText }}
                          >
                            --
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="min-w-[80px]">
                        <Badge
                          variant="outline"
                          className="text-xs whitespace-nowrap"
                          style={{
                            borderColor: CUSTOM_THEME.borderColor,
                            color: CUSTOM_THEME.secondaryText,
                          }}
                        >
                          {song.genre}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  style={{ color: CUSTOM_THEME.iconColor }}
                                  aria-label={`Actions for ${song.title}`}
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                style={{
                                  backgroundColor: CUSTOM_THEME.cardBackground,
                                  borderColor: CUSTOM_THEME.borderColor,
                                }}
                              >
                                <DropdownMenuItem
                                  onClick={() => handlePlaySong(song)}
                                  className="cursor-pointer"
                                  style={{ color: CUSTOM_THEME.secondaryText }}
                                >
                                  <Play className="w-4 h-4 mr-2" />
                                  Play
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    router.push(`/admin/upload-song?edit=${song.id}`)
                                  }
                                  className="cursor-pointer"
                                  style={{ color: CUSTOM_THEME.secondaryText }}
                                >
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteClick(song.id, song.title)}
                                  className="cursor-pointer text-red-400"
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TooltipTrigger>
                          <TooltipContent side="left">
                            <p>Song actions</p>
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div
                className="flex items-center justify-between border-t px-4 py-3"
                style={{ borderColor: CUSTOM_THEME.borderColor }}
              >
                <p className="text-xs sm:text-sm" style={{ color: CUSTOM_THEME.mutedText }}>
                  Showing {(currentPage - 1) * pageSize + 1} to{" "}
                  {Math.min(currentPage * pageSize, totalSongs)} of {totalSongs} songs
                </p>
                <Pagination>
                  <PaginationItems
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                  />
                </Pagination>
              </div>
            )}
          </>
        )}
      </motion.div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent
          style={{
            backgroundColor: CUSTOM_THEME.cardBackground,
            borderColor: CUSTOM_THEME.borderColor,
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle style={{ color: CUSTOM_THEME.primaryText }}>
              Delete Song
            </AlertDialogTitle>
            <AlertDialogDescription style={{ color: CUSTOM_THEME.mutedText }}>
              Are you sure you want to delete &quot;{deleteTarget?.title}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              style={{
                borderColor: CUSTOM_THEME.borderColor,
                color: CUSTOM_THEME.secondaryText,
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-cyan-600 hover:bg-cyan-700 text-tx-primary"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
