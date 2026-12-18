"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getAllGenres, createGenre, deleteGenre } from "../actions";
import { getAllSongs } from "../actions";
import type { Genre } from "../actions/genres";
import type { Song } from "../actions/songs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAdminAuth } from "../components/AdminAuthGuard";
import { cn } from "@/lib/utils";
import { Layers, Plus, Trash2, Search, X, Music2, ChevronLeft, ChevronRight } from "lucide-react";

const ITEMS_PER_PAGE = 12;

export default function AdminGenresPage() {
  useAdminAuth()
  const [genres, setGenres] = useState<Genre[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Genre | null>(null);
  const [genreName, setGenreName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([getAllGenres(), getAllSongs()])
      .then(([genresResult, songsResult]) => {
        if (genresResult.success) setGenres(genresResult.data || []);
        if (songsResult.success) setSongs(songsResult.data || []);
      })
      .catch((err) => console.error("Failed to load data:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentPage(1);
  }, [searchQuery]);

  const filteredGenres = genres.filter((genre) =>
    genre.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredGenres.length / ITEMS_PER_PAGE);
  const paginatedGenres = filteredGenres.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  function getSongCountForGenre(genreName: string) {
    return songs.filter((song) => song.genre?.toLowerCase() === genreName.toLowerCase()).length;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData();
    formData.append("name", genreName);

    const result = await createGenre(formData);

    if (result.success && result.data) {
      setGenres((prev) => [result.data, ...prev]);
      setDialogOpen(false);
      setGenreName("");
      toast({
        title: "Genre created",
        description: "New genre has been created successfully.",
      });
    } else {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      });
    }

    setIsSubmitting(false);
  }

  function openDeleteConfirm(genre: Genre) {
    setDeleteTarget(genre);
    setDeleteDialogOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const result = await deleteGenre(deleteTarget.id);
    if (result.success) {
      setGenres((prev) => prev.filter((g) => g.id !== deleteTarget.id));
      toast({
        title: "Genre deleted",
        description: "Genre has been deleted successfully.",
      });
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    } else {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      });
    }
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-1"
      >
        <h1 className="text-3xl font-bold text-tx-heading">Genres</h1>
        <p className="text-violet-300/70">Manage music genres and categories</p>
      </motion.div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/70" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search genres..."
            className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 size-6 -translate-y-1/2 text-violet-300/70 hover:text-tx-hover"
              onClick={() => setSearchQuery("")}
            >
              <X className="size-3" />
            </Button>
          )}
        </div>
        <Button
          onClick={() => {
            setGenreName("");
            setDialogOpen(true);
          }}
          className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700"
        >
          <Plus className="mr-2 size-4" />
          Add Genre
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full bg-violet-950/30 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            <AnimatePresence mode="popLayout">
              {paginatedGenres.map((genre, index) => (
                <motion.div
                  key={genre.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <Card className="group relative overflow-hidden border-violet-500/20 bg-[#0f021a]/[0.03] transition-all duration-300 hover:bg-[#0f021a]/[0.06] hover:border-violet-500/20/20 hover:shadow-lg hover:shadow-cyan-500/5 h-full">
                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-600/5 to-violet-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <CardHeader className="relative pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-600 to-violet-600 shadow-lg shadow-cyan-500/20">
                            <Layers className="size-5 text-tx-heading" />
                          </div>
                          <div>
                            <CardTitle className="text-base font-semibold text-tx-heading group-hover:text-violet-200 transition-colors">
                              {genre.name}
                            </CardTitle>
                            <p className="text-xs text-violet-300/50 mt-0.5">
                              {new Date(genre.created_at).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDeleteConfirm(genre)}
                          className="h-8 w-8 text-violet-300/70 hover:text-cyan-400 hover:bg-cyan-500/10 shrink-0"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="relative pt-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Music2 className="size-4 text-violet-300/50" />
                          <span className="text-sm text-violet-300/70">
                            <span className="font-medium text-tx-metadata">
                              {getSongCountForGenre(genre.name)}
                            </span>{" "}
                            songs
                          </span>
                        </div>
                        <Badge
                          variant="secondary"
                          className="bg-violet-950/40 text-violet-300/70 border-0"
                        >
                          {genre.name}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>

          {filteredGenres.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-16 text-violet-300/50"
            >
              <Layers className="size-12 mb-3 text-violet-300/45" />
              <p className="text-lg font-medium text-violet-300/70">No genres found</p>
              <p className="text-sm text-violet-300/45">Try adjusting your search or add a new genre</p>
            </motion.div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <p className="text-sm text-violet-300/70">
                Showing{" "}
                <span className="text-tx-primary font-medium">
                  {(currentPage - 1) * ITEMS_PER_PAGE + 1}
                </span>{" "}
                to{" "}
                <span className="text-tx-primary font-medium">
                  {Math.min(currentPage * ITEMS_PER_PAGE, filteredGenres.length)}
                </span>{" "}
                of{" "}
                <span className="text-tx-primary font-medium">{filteredGenres.length}</span>{" "}
                genres
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className={cn(
                    "border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30 disabled:opacity-50",
                    currentPage === 1 && "opacity-30"
                  )}
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="text-sm text-tx-primary min-w-[3rem] text-center">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className={cn(
                    "border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30 disabled:opacity-50",
                    currentPage === totalPages && "opacity-30"
                  )}
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading">
          <DialogHeader>
            <DialogTitle>Add Genre</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              Create a new music genre for organizing songs
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-violet-200/90">Genre Name</label>
              <Input
                value={genreName}
                onChange={(e) => setGenreName(e.target.value)}
                placeholder="Enter genre name"
                className="bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50"
                required
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700"
              >
                {isSubmitting ? "Creating..." : "Create Genre"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-metadata">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Genre</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to delete &quot;{deleteTarget?.name}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-metadata hover:bg-violet-950/30">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-cyan-600 hover:bg-cyan-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
