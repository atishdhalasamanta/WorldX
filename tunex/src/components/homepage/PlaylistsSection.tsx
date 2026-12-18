"use client";

import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ListMusic, Play, ChevronRight, Sparkles, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreatePlaylistModal } from "@/components/shared/CreatePlaylistModal";
import { PlaylistManager } from "@/components/shared/PlaylistManager";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongsToPlayer } from "@/lib/player/mapSongToPlayer";
import { getPlaylistSongs } from "@/app/admin/actions/playlists";

export interface Playlist {
  id: string;
  title: string;
  cover_url?: string;
  followers?: number;
  is_admin_playlist?: boolean;
  is_featured?: boolean;
  visibility?: string;
  category?: string;
  song_count?: number;
}

interface PlaylistsSectionProps {
  playlists: Playlist[];
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
}

export function PlaylistsSection({
  playlists,
  title = "Your Playlists & Soundscapes",
  subtitle = "Theme sessions, official selections, and community mixes",
  viewAllHref = "/playlists",
}: PlaylistsSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const { playCollection } = usePlaybackAccess();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  if (!playlists || playlists.length === 0) return null;

  const handlePlayPlaylist = async (playlist: Playlist, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!playCollection) return;
    try {
      const playlistSongs = await getPlaylistSongs(playlist.id);
      const songs = (playlistSongs || [])
        .map((ps) => ps.songs)
        .filter((s): s is NonNullable<(typeof playlistSongs)[number]["songs"]> => Boolean(s));
      const playerSongs = mapDbSongsToPlayer(songs);
      if (playerSongs.length > 0) {
        playCollection(playerSongs, 0);
      }
    } catch (err) {
      console.error("Failed to play playlist:", err);
    }
  };

  const featured = playlists[0];
  const supporting = playlists.slice(1, 9);

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4 sm:mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ListMusic className="size-4 text-cyan-400" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-200 bg-clip-text text-transparent">
              {title}
            </h2>
          </div>
          {subtitle && (
            <p className="font-sans text-xs sm:text-sm text-tx-muted font-normal">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <PlaylistManager />
          <Button
            type="button"
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs font-semibold gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.25)] hover:opacity-90 transition"
          >
            <Plus className="size-3.5" />
            <span>Create</span>
          </Button>

          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="font-display text-xs font-semibold uppercase tracking-wider text-cyan-300 hover:text-cyan-200 transition-colors flex items-center gap-1 group py-1"
            >
              <span>Explore All</span>
              <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>

      <CreatePlaylistModal open={isCreateOpen} onOpenChange={setIsCreateOpen} />

      {/* Grid combining featured playlist and supporting cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        {/* Large Featured Playlist Card */}
        {featured && (
          <div className="lg:col-span-5 flex flex-col">
            <Link
              href={`/playlists/${featured.id}`}
              className="group relative flex-1 flex flex-col rounded-[26px] border border-violet-500/25 bg-gradient-to-b from-white/[0.04] to-transparent p-5 backdrop-blur-xl transition-all duration-300 hover:border-cyan-500/40 hover:shadow-[0_16px_50px_rgba(139,92,246,0.22)] overflow-hidden"
            >
              {/* Top ambient glow */}
              <div className="pointer-events-none absolute -top-12 -right-12 size-48 rounded-full bg-violet-600/30 blur-3xl group-hover:bg-cyan-500/25 transition-colors" />

              {/* Artwork */}
              <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full rounded-[20px] overflow-hidden bg-[#17152e] mb-4 border border-violet-500/20">
                {featured.cover_url ? (
                  <SafeImage
                    src={featured.cover_url}
                    alt={featured.title}
                    fill
                    className={`object-cover transition-transform duration-700 ${
                      shouldReduceMotion ? "" : "group-hover:scale-105"
                    }`}
                    sizes="(max-width: 1024px) 100vw, 420px"
                  />
                ) : (
                  <div className="size-full flex items-center justify-center bg-gradient-to-br from-violet-900/40 via-indigo-900/30 to-cyan-900/40">
                    <ListMusic className="size-16 text-cyan-400/30" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />

                {/* Badge */}
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-display font-bold tracking-wider uppercase bg-[#111A32]/85 text-cyan-300 border border-cyan-500/35 backdrop-blur-md shadow-[0_0_10px_rgba(6,182,212,0.25)] flex items-center gap-1">
                    <Sparkles className="size-3 text-cyan-300" />
                    <span>FEATURED SOUNDSCAPE</span>
                  </span>
                </div>

                {/* Play Button Overlay */}
                <div className="absolute bottom-3 right-3">
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={(e) => handlePlayPlaylist(featured, e)}
                    aria-label={`Play ${featured.title}`}
                    className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 text-tx-primary shadow-[0_0_25px_rgba(139,92,246,0.6)] backdrop-blur-md transition-all cursor-pointer"
                  >
                    <Play className="size-5 fill-current ml-0.5" />
                  </motion.button>
                </div>
              </div>

              {/* Title & Metadata */}
              <div className="mt-auto">
                <h3 className="font-display text-lg sm:text-xl font-bold tracking-tight text-tx-heading group-hover:text-cyan-300 transition-colors">
                  {featured.title}
                </h3>
                <div className="flex items-center gap-3 font-sans text-xs text-tx-muted mt-1">
                  <span>
                    <span className="font-mono text-numeric text-cyan-300/90 font-medium">
                      {featured.followers ?? 0}
                    </span>{" "}
                    followers
                  </span>
                  {featured.song_count ? (
                    <>
                      <span>•</span>
                      <span>
                        <span className="font-mono text-numeric text-cyan-300/90 font-medium">
                          {featured.song_count}
                        </span>{" "}
                        tracks
                      </span>
                    </>
                  ) : null}
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* Supporting Playlists Grid */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          {supporting.map((playlist) => (
            <Link
              key={playlist.id}
              href={`/playlists/${playlist.id}`}
              className="group block relative rounded-[20px] border border-violet-500/15 bg-white/[0.02] p-2.5 backdrop-blur-xl transition-all duration-300 hover:border-violet-500/35 hover:bg-white/[0.05] hover:shadow-[0_8px_30px_rgba(139,92,246,0.14)]"
            >
              {/* Artwork */}
              <div className="relative aspect-square rounded-[16px] overflow-hidden bg-[#17152e] mb-2.5 border border-violet-500/15">
                {playlist.cover_url ? (
                  <SafeImage
                    src={playlist.cover_url}
                    alt={playlist.title}
                    fill
                    className={`object-cover transition-transform duration-500 ${
                      shouldReduceMotion ? "" : "group-hover:scale-105"
                    }`}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 180px"
                  />
                ) : (
                  <div className="size-full flex items-center justify-center bg-gradient-to-br from-violet-950/40 via-indigo-950/30 to-cyan-950/40">
                    <ListMusic className="size-8 text-cyan-400/40" />
                  </div>
                )}

                {/* Quick Play Trigger */}
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                  <motion.button
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={(e) => handlePlayPlaylist(playlist, e)}
                    aria-label={`Play ${playlist.title}`}
                    className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-tx-primary shadow-[0_0_18px_rgba(139,92,246,0.6)] cursor-pointer"
                  >
                    <Play className="size-4 fill-current ml-0.5" />
                  </motion.button>
                </div>
              </div>

              {/* Title & Metadata */}
              <div>
                <h4
                  title={playlist.title}
                  className="truncate text-xs sm:text-sm font-display font-semibold tracking-tight text-tx-heading group-hover:text-cyan-300 transition-colors"
                >
                  {playlist.title}
                </h4>
                <p className="text-[11px] font-sans text-tx-muted truncate mt-0.5">
                  {playlist.followers ? (
                    <>
                      <span className="font-mono text-numeric text-cyan-300/80 font-medium">
                        {playlist.followers}
                      </span>{" "}
                      followers
                    </>
                  ) : (
                    "Official Soundscape"
                  )}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
