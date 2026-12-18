"use client";

import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Disc3, ArrowRight, Play, Disc } from "lucide-react";
import { useSongTheme, themeToCssVariables } from "@/lib/theme/hooks";
import type { CSSProperties } from "react";

interface Album {
  id: string;
  name: string;
  artist_name: string;
  cover_url?: string;
  plays: number;
  custom_theme?: Record<string, unknown> | null;
  theme_color?: string | null;
}

interface AlbumsSectionProps {
  albums: Album[];
}

function AlbumCard({ album, index }: { album: Album; index: number }) {
  const shouldReduceMotion = useReducedMotion();
  const theme = useSongTheme(album);
  const themeCss = themeToCssVariables(theme);

  return (
    <Link href={`/albums/${album.id}`} className="group block select-none">
      <motion.div
        initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
        whileInView={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.35, delay: index * 0.04 }}
        style={themeCss as CSSProperties}
      >
        {/* Album Artwork Frame with Vinyl Peek on Hover */}
        <div className="relative aspect-square rounded-[22px] overflow-hidden bg-[#070517] border border-violet-500/20 group-hover:border-cyan-500/40 group-hover:shadow-[0_12px_35px_rgba(6,182,212,0.22)] transition-all duration-300 mb-2.5">
          {album.cover_url ? (
            <SafeImage
              src={album.cover_url}
              alt={album.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 220px"
              className={`object-cover transition-transform duration-500 ${
                shouldReduceMotion ? "scale-100" : "group-hover:scale-105"
              }`}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-violet-600/20 via-cyan-500/20 to-indigo-600/20 flex items-center justify-center">
              <Disc3 className="w-12 h-12 text-cyan-300/40" strokeWidth={1} />
            </div>
          )}

          {/* Holographic Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
            <motion.div
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="grid size-12 place-items-center rounded-full bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-white shadow-[0_0_25px_rgba(6,182,212,0.6)] transform translate-y-2 group-hover:translate-y-0 transition-all duration-300"
            >
              <Play className="size-5 fill-current ml-0.5" />
            </motion.div>
          </div>

          {/* Vinyl Tag Pill on Top-Right */}
          <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/60 text-cyan-300 text-[9px] font-mono font-bold tracking-wider backdrop-blur-md border border-cyan-500/25">
            ALBUM
          </div>
        </div>

        {/* Title & Artist */}
        <h3 className="font-display font-semibold text-xs sm:text-sm text-tx-heading truncate transition-colors group-hover:text-cyan-300">
          {album.name}
        </h3>
        <p className="font-sans text-[11px] text-tx-muted truncate mt-0.5">
          {album.artist_name || "Official LP"}
        </p>
      </motion.div>
    </Link>
  );
}

export function AlbumsSection({ albums }: AlbumsSectionProps) {
  if (!albums || albums.length === 0) return null;

  return (
    <section className="w-full">
      <div className="flex items-end justify-between mb-4 sm:mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Disc className="size-4 text-cyan-400" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-200 bg-clip-text text-transparent">
              Albums You May Like
            </h2>
          </div>
          <p className="font-sans text-xs sm:text-sm text-tx-muted font-normal">
            Studio recordings, official LPs, and full artist discographies
          </p>
        </div>

        <Link
          href="/albums"
          className="font-display text-xs font-semibold uppercase tracking-wider text-cyan-300 hover:text-cyan-200 transition-colors flex items-center gap-1 group py-1"
        >
          <span>View All</span>
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {albums.slice(0, 5).map((album, index) => (
          <div key={album.id} className="min-w-0">
            <AlbumCard album={album} index={index} />
          </div>
        ))}
      </div>
    </section>
  );
}
