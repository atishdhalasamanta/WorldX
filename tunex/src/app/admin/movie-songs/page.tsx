"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Film,
  Plus,
  Music2,
  Sparkles,
  Zap,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";

import {
  getAllMovies,
  getMovieGroupStats,
  type Movie,
} from "@/app/admin/actions/movies";
import { AddMovieSongDialog } from "@/app/admin/movie-songs/components/AddMovieSongDialog";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { AdminSection } from "../components/AdminSection";
import { AdminEmptyState } from "../components/AdminEmptyState";

export default function MovieSongsPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [movies, setMovies] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [stats, setStats] = useState({
    totalMovieSongs: 0,
    movieGroups: 0,
    totalArtists: 0,
    recentlyAdded: 0,
  });

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedMovieName, setSelectedMovieName] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function doLoad() {
      setIsLoading(true);
      setLoadError(null);
      try {
        const [moviesResult, statsResult] = await Promise.all([
          getAllMovies(),
          getMovieGroupStats(),
        ]);

        if (!cancelled && moviesResult.success) {
          setMovies(moviesResult.data || []);
        } else if (!cancelled) {
          const msg = moviesResult.error || "Failed to load movies";
          setLoadError(msg);
          toast({
            title: "Error",
            description: msg,
            variant: "destructive",
          });
        }

        if (!cancelled && statsResult.success && statsResult.data) {
          setStats(statsResult.data);
        }
      } catch (error) {
        if (!cancelled) {
          const msg = error instanceof Error ? error.message : "Failed to load movies";
          setLoadError(msg);
          console.error("Failed to load movies:", error);
          toast({
            title: "Error",
            description: msg,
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
  }, [toast]);

  const filteredMovies = movies;

  const handleViewSongs = (movieId: string) => {
    router.push(`/admin/movie-songs/${movieId}`);
  };

  const handleCreateMovie = () => {
    router.push("/admin/movie-songs/add");
  };

  const createMovieButton = (
    <Button
      onClick={handleCreateMovie}
      className="gap-2 px-5 py-2.5 rounded-xl font-medium bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-950/50"
    >
      <Plus className="size-4" />
      Create Movie
    </Button>
  );

  const handleSongAdded = () => {
    const loadMovies = async () => {
      setIsLoading(true);
      try {
        const [moviesResult, statsResult] = await Promise.all([
          getAllMovies(),
          getMovieGroupStats(),
        ]);

        if (moviesResult.success) {
          setMovies(moviesResult.data || []);
        }

        if (statsResult.success && statsResult.data) {
          setStats(statsResult.data);
        }
      } catch (error) {
        console.error("Failed to load movies:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadMovies();
    setAddDialogOpen(false);
    setSelectedMovieName(null);
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Movie Collections"
        description="Curate soundtrack collections, movie album groups, and cinema tracks across TuneX."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Movie Songs" },
        ]}
        actions={
          <Button
            onClick={handleCreateMovie}
            className="gap-2 px-5 py-2.5 rounded-xl font-medium bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-950/50 transition-all active:scale-[0.98]"
          >
            <Plus className="size-4" />
            Create Movie
          </Button>
        }
      />

      {/* KPI Stats */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <div className="rounded-2xl border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md p-4 text-center hover:border-cyan-500/40 transition-all shadow-lg shadow-cyan-950/20">
          <Music2 className="size-5 mx-auto mb-2 text-cyan-400" />
          <div className="text-2xl sm:text-3xl font-bold text-slate-100 font-mono">
            {stats.totalMovieSongs}
          </div>
          <p className="text-xs text-slate-400 mt-1">Total Cinema Tracks</p>
        </div>

        <div className="rounded-2xl border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md p-4 text-center hover:border-cyan-500/40 transition-all shadow-lg shadow-cyan-950/20">
          <Film className="size-5 mx-auto mb-2 text-violet-400" />
          <div className="text-2xl sm:text-3xl font-bold text-slate-100 font-mono">
            {movies.length}
          </div>
          <p className="text-xs text-slate-400 mt-1">Movie Collections</p>
        </div>

        <div className="rounded-2xl border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md p-4 text-center hover:border-cyan-500/40 transition-all shadow-lg shadow-cyan-950/20">
          <Zap className="size-5 mx-auto mb-2 text-blue-400" />
          <div className="text-2xl sm:text-3xl font-bold text-slate-100 font-mono">
            {stats.totalArtists}
          </div>
          <p className="text-xs text-slate-400 mt-1">Associated Artists</p>
        </div>

        <div className="rounded-2xl border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md p-4 text-center hover:border-cyan-500/40 transition-all shadow-lg shadow-cyan-950/20">
          <Sparkles className="size-5 mx-auto mb-2 text-amber-400" />
          <div className="text-2xl sm:text-3xl font-bold text-slate-100 font-mono">
            {stats.recentlyAdded}
          </div>
          <p className="text-xs text-slate-400 mt-1">Recently Added</p>
        </div>
      </motion.div>

      {/* Movie Cards Grid */}
      <AdminSection className="p-0 border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md shadow-xl shadow-cyan-950/20">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-64 rounded-2xl bg-cyan-500/10 animate-pulse" />
            ))}
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <AlertCircle className="size-12 mb-3 text-rose-400" />
            <h3 className="text-base font-semibold text-slate-100 mb-1">
              Failed to load movie collections
            </h3>
            <p className="text-xs text-slate-400 mb-4 max-w-md">
              {loadError}
            </p>
            <Button
              onClick={() => window.location.reload()}
              className="gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-medium"
            >
              <RefreshCw className="size-4" />
              Retry Load
            </Button>
          </div>
        ) : filteredMovies.length === 0 ? (
          <AdminEmptyState
            icon={<Film className="size-8 text-cyan-400" />}
            title="No movies found"
            description="Create your first movie collection to start organizing soundtrack tracks."
            action={createMovieButton}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 p-5">
            <AnimatePresence>
              {filteredMovies.map((movie) => (
                <motion.div
                  key={movie.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-2xl border border-cyan-500/20 bg-[#090b18] overflow-hidden relative group hover:border-cyan-500/40 hover:shadow-xl hover:shadow-cyan-950/40 transition-all flex flex-col justify-between"
                >
                  <div className="relative">
                    {/* Artwork */}
                    <div className="relative h-44 w-full overflow-hidden border-b border-cyan-500/15 bg-slate-900">
                      {movie.poster_url || movie.backdrop_url ? (
                        <SafeImage
                          src={movie.poster_url || movie.backdrop_url || ""}
                          alt={movie.name}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-cyan-950/30 text-cyan-400">
                          <Film className="size-10" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#090b18] via-transparent to-transparent opacity-80" />

                      {/* Status badge */}
                      <div className="absolute top-2.5 right-2.5">
                        <Badge
                          variant="outline"
                          className={movie.published ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs backdrop-blur-sm" : "bg-slate-800/80 text-slate-300 border-slate-700/50 text-xs backdrop-blur-sm"}
                        >
                          {movie.published ? "Published" : "Draft"}
                        </Badge>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="p-4">
                      <h3
                        className="font-semibold text-base truncate mb-1 text-slate-100 group-hover:text-cyan-300 transition-colors"
                        title={movie.name}
                      >
                        {movie.name}
                      </h3>
                      <p className="text-xs text-slate-400 mb-2 truncate">
                        {movie.release_year && <span>{movie.release_year}</span>}
                        {movie.release_year && movie.language && <span> • </span>}
                        {movie.language && <span className="capitalize">{movie.language}</span>}
                        {!movie.release_year && !movie.language && <span>Soundtrack Group</span>}
                      </p>
                      <p className="text-xs text-cyan-400/90 font-mono mb-3">
                        {(movie as Movie & { song_count?: number }).song_count || 0} {((movie as Movie & { song_count?: number }).song_count === 1) ? "track" : "tracks"}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 p-4 pt-0 border-t border-cyan-500/10 mt-auto">
                    <Button
                      onClick={() => handleViewSongs(movie.id)}
                      className="flex-1 gap-1.5 py-1.5 text-xs h-8 rounded-lg font-medium bg-[#111A32] border border-cyan-500/25 text-slate-200 hover:bg-cyan-950/40 hover:text-cyan-300"
                    >
                      <Music2 className="size-3.5 text-cyan-400" />
                      Tracks
                    </Button>
                    <Button
                      onClick={() => router.push(`/admin/movie-songs/${movie.id}/edit`)}
                      variant="outline"
                      className="gap-1.5 py-1.5 text-xs h-8 rounded-lg font-medium border border-cyan-500/20 bg-transparent text-slate-300 hover:bg-cyan-950/30"
                    >
                      Edit
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </AdminSection>

      {/* Add Movie Song Dialog */}
      <AddMovieSongDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        movieName={selectedMovieName}
        onSuccess={handleSongAdded}
      />
    </div>
  );
}
