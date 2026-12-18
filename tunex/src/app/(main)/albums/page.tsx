"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { Disc3, Play, ArrowLeft } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { MediaImage } from "@/components/media";

interface Album {
  id: string;
  name: string;
  artist_name?: string;
  artist_id?: string;
  cover_url?: string;
  release_date?: string;
  description?: string;
  plays: number;
  created_at: string;
}

export default function AlbumsPage() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const loadAlbums = useCallback(async () => {
    try {
      const { data, error: albumsError } = await supabase
        .from("albums")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (albumsError) throw albumsError;
      setAlbums(data || []);
    } catch (err) {
      console.error("Failed to load albums:", err);
      setError(err instanceof Error ? err.message : "Failed to load albums");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    void loadAlbums();
  }, [loadAlbums]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAlbums();
  }, [loadAlbums]);

  if (loading) {
    return (
      <div className="relative min-h-full bg-[#090b18] px-4 sm:px-6 lg:px-8 pt-8 pb-32">
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "1s" }} />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="mb-8">
            <div className="h-10 w-48 bg-cyan-500/10 rounded animate-pulse mb-2" />
            <div className="h-4 w-80 bg-cyan-500/10 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-square rounded-[22px] bg-cyan-500/5 mb-3" />
                <div className="h-4 bg-cyan-500/5 rounded w-3/4 mb-1.5" />
                <div className="h-3 bg-cyan-500/5 rounded w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="relative min-h-full bg-[#090b18] flex items-center justify-center px-4">
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "1s" }} />
        </div>

        <div className="relative z-10 text-center max-w-md">
          <Disc3 className="mx-auto mb-4 w-16 h-16 text-cyan-400/35" />
          <h1 className="text-2xl font-bold text-cyan-100 mb-2">Unable to load albums</h1>
          <p className="text-cyan-200/60 mb-6">{error}</p>
          <button
            onClick={handleRetry}
            className="px-6 py-2.5 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 text-violet-950 font-semibold shadow-[0_0_20px_rgba(6,182,212,0.35)] hover:from-cyan-400 hover:to-indigo-500 transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-full bg-[#090b18] text-cyan-50">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-32">
        {/* Premium Header */}
        <div className="mb-10">
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 text-sm text-cyan-300/70 hover:text-cyan-200 transition-colors mb-6 group"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
            Back to Trending
          </Link>

          <div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter text-cyan-50 mb-3">
              Music Albums
            </h1>
            <p className="text-lg text-cyan-200/60 max-w-2xl">
              Browse full-length studio albums, exclusive EPs, and discographies from top artists.
            </p>
          </div>

          {albums.length > 0 && (
            <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-cyan-500/20 bg-cyan-950/40 text-sm font-mono text-cyan-300/80">
              <Disc3 className="size-3.5 text-cyan-400" />
              <span>{albums.length} albums</span>
            </div>
          )}
        </div>

        {/* Empty State */}
        {!loading && !error && albums.length === 0 && (
          <EmptyState
            icon={Disc3}
            title="No albums available"
            description="Music albums will appear here once published."
            variant="fullscreen"
          />
        )}

        {/* Albums Grid */}
        {!loading && !error && albums.length > 0 && (
          <motion.div
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4"
            initial="hidden"
            animate={shouldReduceMotion ? "show" : "show"}
            variants={{
              hidden: { opacity: 0 },
              show: {
                opacity: 1,
                transition: {
                  staggerChildren: 0.04,
                  delayChildren: 0.1,
                },
              },
            }}
          >
            {albums.map((album, index) => (
              <AlbumCard key={album.id} album={album} index={index} />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}

function AlbumCard({ album, index }: { album: Album; index: number }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.03 }}
      className="group block relative"
    >
      <Link
        href={`/albums/${album.id}`}
        className="block"
        aria-label={`Open album ${album.name}`}
      >
        <div className="relative aspect-square rounded-[22px] overflow-hidden bg-[#070517] border border-cyan-500/10 group-hover:border-cyan-400/30 group-hover:shadow-[0_12px_40px_rgba(6,182,212,0.15)] transition-all duration-300">
          {album.cover_url ? (
            <MediaImage
              src={album.cover_url}
              alt={album.name}
              aspectRatio="square"
              fallbackType="album"
              className={`object-cover w-full h-full transition-transform duration-500 ${
                shouldReduceMotion ? "scale-100" : "group-hover:scale-105"
              }`}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
              unoptimized
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-cyan-950/30 via-indigo-950/20 to-violet-950/30 flex items-center justify-center">
              <Disc3 className="size-12 text-cyan-400/40" strokeWidth={1} />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
            <div className="grid size-11 place-items-center rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 text-tx-metadata shadow-[0_0_25px_rgba(6,182,212,0.6)] transform translate-y-2 group-hover:translate-y-0 transition-all duration-300">
              <Play className="size-5 fill-current ml-0.5" />
            </div>
          </div>

          {album.release_date && (
            <div className="absolute top-2 right-2">
              <span className="px-2 py-1 rounded-lg bg-black/60 text-cyan-300/80 text-[10px] font-mono backdrop-blur-sm">
                {new Date(album.release_date).getFullYear()}
              </span>
            </div>
          )}
        </div>

        <div className="mt-2.5 px-0.5">
          <h3
            title={album.name}
            className="text-xs sm:text-sm font-semibold text-cyan-100 truncate transition-colors group-hover:text-cyan-200"
          >
            {album.name}
          </h3>
          <p className="text-[11px] text-cyan-300/50 truncate mt-0.5">
            {album.artist_name || "Official Album"}
          </p>
        </div>
      </Link>
    </motion.div>
  );
}
