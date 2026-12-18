"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { Eye, Music2, Clapperboard } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  EditPageLayout,
  EditPageHeader,
  UnsavedChangesDialog,
} from "@/components/admin/edit";
import { getMovieById, updateMovie, type Movie } from "@/app/admin/actions/movies";
import MovieForm from "@/app/admin/movie-songs/components/MovieForm";

export default function EditMoviePage({
  params,
}: {
  params: Promise<{ movieId: string }>;
}) {
  const router = useRouter();
  const { movieId } = use(params);

  const [movie, setMovie] = useState<Movie | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadMovie() {
      if (!movieId) return;
      setIsLoading(true);
      try {
        const result = await getMovieById(movieId);
        if (!cancelled) {
          if (result.success && result.data) {
            setMovie(result.data);
          } else {
            toast.error(result.error || "Movie not found");
            router.push("/admin/movie-songs");
          }
        }
      } catch {
        if (!cancelled) {
          toast.error("Failed to load movie from database");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadMovie();
    return () => {
      cancelled = true;
    };
  }, [movieId, router]);

  const handleSubmit = async (payload: FormData) => {
    setIsSubmitting(true);
    try {
      const result = await updateMovie(movieId, payload);
      if (result.success) {
        toast.success(`"${movie?.name || "Movie"}" updated successfully`);
        router.push(`/admin/movie-songs/${movieId}`);
      } else {
        toast.error(result.error || "Failed to update movie");
      }
    } catch {
      toast.error("Failed to update movie");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050510]">
        <div className="relative flex flex-col items-center gap-3">
          <div className="size-12 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent shadow-lg shadow-cyan-500/20" />
          <p className="text-xs font-mono text-cyan-300 tracking-widest uppercase animate-pulse">
            Loading Movie Profile...
          </p>
        </div>
      </div>
    );
  }

  if (!movie) return null;

  return (
    <>
      <EditPageLayout
        header={
          <EditPageHeader
            breadcrumbs={[
              { label: "Cinema & Movie Songs", href: "/admin/movie-songs" },
              { label: movie.name, href: `/admin/movie-songs/${movieId}` },
              { label: "Edit Movie" },
            ]}
            title={movie.name}
            subtitle={`Cinema Soundtrack Project • ${movie.release_year || "Unknown Year"}`}
            entityId={movieId}
            entityType="Movie"
            status={movie.published ? "published" : "draft"}
            statusVariant={movie.published ? "published" : "draft"}
            lastUpdated={movie.updated_at}
            isSaving={isSubmitting}
            onCancel={() => router.push(`/admin/movie-songs/${movieId}`)}
            viewUrl={`/movie/${movie.slug || movie.id}`}
          />
        }
        sidebar={
          <div className="space-y-6">
            {/* Live Movie Poster Card */}
            <div className="rounded-2xl border border-violet-500/20 bg-[#080d22]/90 p-5 backdrop-blur-xl shadow-xl">
              <div className="flex items-center justify-between border-b border-violet-500/15 pb-3 mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                  <Eye className="size-3.5 text-cyan-400" />
                  Live Theatrical Card
                </span>
                <Badge
                  variant="outline"
                  className="border-cyan-500/30 bg-cyan-950/40 text-cyan-300 text-[10px] font-mono"
                >
                  {movie.language || "Cinema"}
                </Badge>
              </div>

              {/* Poster Preview */}
              <div className="relative aspect-[3/4] w-full max-w-[240px] mx-auto overflow-hidden rounded-2xl border-2 border-violet-500/30 bg-[#050816] shadow-2xl group">
                {movie.poster_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={movie.poster_url}
                    alt={movie.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-violet-400/40">
                    <Clapperboard className="size-14 mb-2 text-violet-500/30" />
                    <span className="text-xs font-medium">No Poster Available</span>
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-1 text-center">
                <h4 className="text-base font-bold text-white truncate">{movie.name}</h4>
                <p className="text-xs text-violet-300/60">
                  {movie.release_year ? `${movie.release_year} • ` : ""}{movie.genre || "Soundtrack"}
                </p>
              </div>
            </div>

            {/* Quick Catalog Stats */}
            <div className="rounded-2xl border border-violet-500/20 bg-[#080d22]/90 p-5 backdrop-blur-xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-3 flex items-center gap-1.5">
                <Music2 className="size-3.5 text-cyan-400" />
                Soundtrack Info
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-violet-500/10 text-violet-200/70">
                  <span>Language</span>
                  <span className="font-mono text-cyan-300">{movie.language || "N/A"}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-violet-500/10 text-violet-200/70">
                  <span>Release Year</span>
                  <span className="font-mono text-slate-100">{movie.release_year || "N/A"}</span>
                </div>
                <div className="flex justify-between py-1 text-violet-200/70">
                  <span>Stream Status</span>
                  <span className={movie.is_active ? "text-emerald-400" : "text-amber-400"}>
                    {movie.is_active ? "Streaming Active" : "Inactive"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        }
      >
        <MovieForm
          initialData={movie}
          onSubmit={handleSubmit}
          submitLabel="Update Movie"
          isSubmitting={isSubmitting}
          onCancel={() => router.push(`/admin/movie-songs/${movieId}`)}
        />
      </EditPageLayout>

      <UnsavedChangesDialog
        open={showExitDialog}
        onOpenChange={setShowExitDialog}
        onConfirm={() => router.push(`/admin/movie-songs/${movieId}`)}
      />
    </>
  );
}
