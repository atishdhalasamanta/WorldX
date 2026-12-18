"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

import { getMovieById, type Movie } from "@/app/admin/actions/movies";
import { CUSTOM_THEME } from "@/app/admin/ui/theme";
import { AddSongDialog } from "@/app/admin/movie-songs/components/AddSongDialog";

export default function AddSongToMoviePage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const movieId = params.movieId as string;

  const [movie, setMovie] = useState<Movie | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function doLoad() {
      setIsLoading(true);
      try {
        const movieResult = await getMovieById(movieId);

        if (!cancelled) {
          if (movieResult.success && movieResult.data) {
            setMovie(movieResult.data);
          } else {
            toast({
              title: "Error",
              description: movieResult.error || "Movie not found",
              variant: "destructive",
            });
            router.push("/admin/movie-songs");
            return;
          }
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to load movie:", error);
          toast({
            title: "Error",
            description: "Failed to load movie",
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
  }, [movieId, router, toast]);

  const handleSongAdded = () => {
    setDialogOpen(false);
    router.push(`/admin/movie-songs/${movieId}`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: CUSTOM_THEME.accentColor }} />
      </div>
    );
  }

  if (!movie) return null;

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8 relative overflow-hidden">
      {/* Ambient Background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 size-[600px] rounded-full bg-violet-950/15 blur-[160px]" />
        <div className="absolute -right-40 top-20 size-[550px] rounded-full bg-purple-950/10 blur-[160px]" />
        <div className="absolute bottom-0 left-1/3 size-[600px] rounded-full bg-cyan-950/10 blur-[170px]" />
      </div>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push(`/admin/movie-songs/${movieId}`)}
          className="gap-2 mb-4"
          style={{ color: CUSTOM_THEME.mutedText }}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {movie.name}
        </Button>

        <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
          Add Song
        </h1>
        <p className="text-sm mt-1" style={{ color: CUSTOM_THEME.mutedText }}>
          Add a new song to &quot;{movie.name}&quot;
        </p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <div className="rounded-2xl border-2 p-4 md:p-6" style={{ borderColor: CUSTOM_THEME.borderColor, backgroundColor: CUSTOM_THEME.cardBackground }}>
          <AddSongDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            movieId={movie.id}
            movieName={movie.name}
            onSuccess={handleSongAdded}
          />
        </div>
      </motion.div>
    </div>
  );
}
