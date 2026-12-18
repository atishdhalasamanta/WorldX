"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import {
  ArrowRight,
  Radio,
  Flame,
  Sparkles,
  ListMusic,
  Plus,
  Play,
  Disc3,
  Moon,
  Zap,
  Coffee,
  Headphones,
  Activity,
} from "lucide-react";

import { useHomepageData } from "@/lib/hooks/useHomepageData";
import { getLibraryData } from "@/app/actions/library";
import { getRecommendedSongs, type RecommendedSong } from "@/app/actions/recommendations";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongsToPlayer } from "@/lib/player/mapSongToPlayer";

import { HeroSection } from "@/components/homepage/HeroSection";
import { TrendingSection } from "@/components/homepage/TrendingSection";
import { GenreMoodSection } from "@/components/homepage/GenreMoodSection";
import { ArtistsSection } from "@/components/homepage/ArtistsSection";
import { AlbumsSection } from "@/components/homepage/AlbumsSection";
import { PlaylistsSection } from "@/components/homepage/PlaylistsSection";
import { RecentlyPlayedSection } from "@/components/homepage/RecentlyPlayedSection";
import { AnnouncementsBanner } from "@/components/homepage/AnnouncementsBanner";
import { SmartRecommendationsHub } from "@/components/homepage/SmartRecommendationsHub";
import { HomeGreeting } from "@/components/home/HomeGreeting";
import { SongCard, SongCardSkeleton } from "@/components/shared/SongCard";
import { CreatePlaylistDialog } from "@/components/playlist/CreatePlaylistDialog";
import { PlaylistManager } from "@/components/shared/PlaylistManager";
import { AdaptiveMusicPlayer } from "@/components/shared/AdaptiveMusicPlayer";
import { SmartMusicDiscovery } from "@/components/shared/SmartMusicDiscovery";
import { ResponsiveMobileQueueDrawer } from "@/components/shared/ResponsiveMobileQueueDrawer";
import { EmptyPlaylistsState } from "@/components/shared/PremiumEmptyState";
import { ArtworkImage } from "@/components/shared/ArtworkLoadingState";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { cn } from "@/lib/utils";
import type { Song } from "@/types";

type LibrarySong = Song;

function AmbientGradients() {
  const shouldReduceMotion = useReducedMotion();
  return (
    <>
      {/* Top violet atmospheric glow */}
      <div
        className="pointer-events-none absolute top-0 left-1/4 w-[500px] h-[500px] -translate-x-1/2 rounded-full blur-[140px] opacity-25"
        style={{
          background:
            "radial-gradient(circle, rgba(139,92,246,0.25) 0%, transparent 60%)",
        }}
        aria-hidden="true"
      />
      {/* Cyan secondary glow */}
      <div
        className="pointer-events-none absolute top-[28rem] right-1/4 w-[450px] h-[450px] translate-x-1/2 rounded-full blur-[130px] opacity-20"
        style={{
          background:
            "radial-gradient(circle, rgba(6,182,212,0.2) 0%, transparent 60%)",
        }}
        aria-hidden="true"
      />
      {/* Midnight deep glow */}
      <div
        className="pointer-events-none absolute bottom-40 left-1/3 w-[600px] h-[600px] rounded-full blur-[150px] opacity-15"
        style={{
          background:
            "radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 60%)",
        }}
        aria-hidden="true"
      />

      {!shouldReduceMotion && (
        <motion.div
          className="pointer-events-none absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage:
              "conic-gradient(from 0deg at 50% 50%, rgba(139,92,247,0.3) 0deg, transparent 180deg, rgba(6,182,212,0.3) 360deg)",
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 160, ease: "linear", repeat: Infinity }}
          aria-hidden="true"
        />
      )}
    </>
  );
}

function SectionHeader({
  icon,
  title,
  subtitle,
  viewAllHref,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  viewAllHref?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between mb-4 sm:mb-5">
      <div>
        <div className="flex items-center gap-2 mb-1">
          {icon}
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="font-sans text-xs sm:text-sm text-[#8291AA] font-normal">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        {action}
        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="font-display text-xs font-semibold tracking-wide text-[#06B6D4] hover:text-cyan-200 transition-colors flex items-center gap-1 group py-1"
          >
            <span>View All</span>
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
    </div>
  );
}

// 9. Mood Collections Component
const MOOD_COLLECTIONS = [
  {
    id: "cyberpunk",
    title: "Neon Cyberpunk",
    subtitle: "Synthetic bass, dark electro & retrowave",
    gradient: "from-[#0F172A] via-[#1E1B4B] to-[#06B6D4]/30",
    border: "border-cyan-500/30 hover:border-cyan-400",
    accent: "text-[#06B6D4]",
    icon: Zap,
    href: "/discover?genre=Electronic",
    genre: "Electronic",
  },
  {
    id: "lofi",
    title: "Late Night Chill",
    subtitle: "Mellow lo-fi beats, tape warmth & soft keys",
    gradient: "from-[#0F172A] via-[#2E1065] to-[#8B5CF6]/30",
    border: "border-violet-500/30 hover:border-violet-400",
    accent: "text-violet-400",
    icon: Moon,
    href: "/discover?mood=Chill",
    genre: "Chill",
  },
  {
    id: "deep-focus",
    title: "Deep Focus Flow",
    subtitle: "Minimal ambient textures for peak concentration",
    gradient: "from-[#0F172A] via-[#042F2E] to-[#14B8A6]/30",
    border: "border-teal-500/30 hover:border-teal-400",
    accent: "text-teal-400",
    icon: Coffee,
    href: "/discover?mood=Focus",
    genre: "Ambient",
  },
  {
    id: "euphoric",
    title: "Peak Energy",
    subtitle: "Fast-paced rhythms, high voltage & pulse",
    gradient: "from-[#0F172A] via-[#450A0A] to-[#F43F5E]/30",
    border: "border-rose-500/30 hover:border-rose-400",
    accent: "text-rose-400",
    icon: Activity,
    href: "/discover?mood=Energetic",
    genre: "Pop",
  },
];

function MoodCollectionsSection({
  songs,
}: {
  songs: Song[];
}) {
  const { playCollection } = usePlaybackAccess();

  const handlePlayMood = (genre: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!playCollection || !songs.length) return;

    const matched = songs.filter((s) =>
      s.genre?.toLowerCase().includes(genre.toLowerCase())
    );
    const toPlay = matched.length > 0 ? matched : songs.slice(0, 10);
    const mapped = mapDbSongsToPlayer(toPlay as unknown as Parameters<typeof mapDbSongsToPlayer>[0]);
    if (mapped.length > 0) {
      playCollection(mapped, 0);
    }
  };

  return (
    <section>
      <SectionHeader
        icon={<Sparkles className="size-4 text-[#06B6D4]" />}
        title="Mood Collections"
        subtitle="Specially calibrated soundscapes engineered for every headspace"
        viewAllHref="/discover"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {MOOD_COLLECTIONS.map((mood) => {
          const Icon = mood.icon;
          return (
            <Link
              key={mood.id}
              href={mood.href}
              className={cn(
                "group relative overflow-hidden rounded-2xl border p-5 transition-all duration-300",
                "bg-gradient-to-br backdrop-blur-xl shadow-lg hover:shadow-[0_8px_30px_rgba(6,182,212,0.15)]",
                mood.gradient,
                mood.border
              )}
            >
              <div className="relative z-10 flex flex-col h-full justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div className={cn("p-2.5 rounded-xl bg-[#0B1020]/80 border border-[#263451]", mood.accent)}>
                    <Icon className="size-5" />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handlePlayMood(mood.genre, e)}
                    className="size-9 rounded-full bg-[#06B6D4] text-[#080B16] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-[0_0_15px_rgba(6,182,212,0.5)] hover:scale-105"
                    aria-label={`Play ${mood.title}`}
                  >
                    <Play className="size-4 fill-current ml-0.5" />
                  </button>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white group-hover:text-cyan-200 transition-colors">
                    {mood.title}
                  </h3>
                  <p className="text-xs text-[#8291AA] mt-1 leading-relaxed">
                    {mood.subtitle}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function HomepageContent() {
  const { user } = useUser();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const {
    heroBanner,
    announcements,
    popularArtists,
    playlists: publicPlaylists,
    userPlaylists,
    featuredSongs,
    trendingSongs,
    recentlyAddedSongs,
    allPublishedSongs,
    featuredAlbums,
    isLoading,
    error,
    refetch,
  } = useHomepageData();

  const [libraryRecentlyPlayed, setLibraryRecentlyPlayed] = useState<LibrarySong[]>([]);
  const [_libraryLikedSongs, setLibraryLikedSongs] = useState<LibrarySong[]>([]);
  const [libraryLoadedUserId, setLibraryLoadedUserId] = useState<string | null>(null);
  const [recommendedSongs, setRecommendedSongs] = useState<RecommendedSong[]>([]);

  const libraryLoading = Boolean(user?.id) && libraryLoadedUserId !== user?.id;

  // 1. Fetch recommendations
  useEffect(() => {
    let cancelled = false;
    getRecommendedSongs(user?.id || null, 8)
      .then((songs) => {
        if (!cancelled && songs && songs.length > 0) {
          setRecommendedSongs(songs);
        }
      })
      .catch((err) => {
        console.warn("Could not load recommendations:", err);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // 2. Fetch authenticated library data (Recently Played, Liked Songs)
  useEffect(() => {
    if (!user?.id) {
      queueMicrotask(() => {
        setLibraryRecentlyPlayed([]);
        setLibraryLikedSongs([]);
      });
      return;
    }
    let cancelled = false;
    getLibraryData(user.id)
      .then((data) => {
        if (cancelled) return;
        setLibraryRecentlyPlayed(
          (data.recentlyPlayed?.slice(0, 6) as unknown as LibrarySong[]) || []
        );
        setLibraryLikedSongs(
          (data.likedSongs?.slice(0, 6) as unknown as LibrarySong[]) || []
        );
        setLibraryLoadedUserId(user.id);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Failed to fetch library history:", err);
        setLibraryRecentlyPlayed([]);
        setLibraryLikedSongs([]);
        setLibraryLoadedUserId(user.id);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // DEDUPLICATION: Ensure no duplicate songs across Homepage sections
  const {
    spotlightSongs,
    distinctTrending,
    distinctNewReleases,
    distinctRecommended,
  } = useMemo(() => {
    const seenSongIds = new Set<string>();

    // 1. Spotlight songs
    const topHero = featuredSongs.slice(0, 4);
    topHero.forEach((s) => seenSongIds.add(s.id));

    // 2. Trending songs (excluding spotlight)
    const trend = trendingSongs
      .filter((s) => !seenSongIds.has(s.id))
      .slice(0, 6);
    trend.forEach((s) => seenSongIds.add(s.id));

    // 3. New Releases (excluding spotlight & trending)
    const freshSource = recentlyAddedSongs.length > 0 ? recentlyAddedSongs : allPublishedSongs;
    const fresh = freshSource
      .filter((s) => !seenSongIds.has(s.id))
      .slice(0, 6);
    fresh.forEach((s) => seenSongIds.add(s.id));

    // 4. Recommended (excluding prior sections)
    const recs = recommendedSongs
      .filter((s) => !seenSongIds.has(s.id))
      .slice(0, 6);

    return {
      spotlightSongs: topHero,
      distinctTrending: trend.length > 0 ? trend : trendingSongs.slice(0, 6),
      distinctNewReleases: fresh.length > 0 ? fresh : allPublishedSongs.slice(0, 6),
      distinctRecommended: recs.length > 0 ? recs : recommendedSongs.slice(0, 6),
    };
  }, [featuredSongs, trendingSongs, recentlyAddedSongs, allPublishedSongs, recommendedSongs]);

  if (isLoading) {
    return (
      <div className="w-full min-h-dvh">
        <AmbientGradients />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 space-y-8">
          <div className="flex items-center justify-between">
            <div className="h-9 w-56 rounded-xl bg-[#111A32] border border-[#263451] animate-pulse" />
            <div className="h-6 w-32 rounded-full bg-[#111A32] border border-[#263451] animate-pulse" />
          </div>
          <div className="h-[280px] sm:h-[340px] rounded-[28px] bg-[#111A32]/80 border border-[#263451] animate-pulse shadow-2xl" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <SongCardSkeleton key={`skeleton-${i}`} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full min-h-[70vh] flex items-center justify-center p-4">
        <AmbientGradients />
        <div className="max-w-md w-full relative z-10">
          <ErrorState
            title="Unable to connect to TuneX"
            description="We encountered a hitch reaching the audio universe. Please check your connection and retry."
            onRetry={() => refetch()}
            retryLabel="Retry Connection"
          />
        </div>
      </div>
    );
  }

  const topHeroSong = spotlightSongs[0] || allPublishedSongs[0] || null;

  return (
    <div className="w-full pb-14">
      <AmbientGradients />

      {/* 1. Personalized Welcome Header */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 mb-5 sm:mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <HomeGreeting userName={user?.firstName || undefined} />
          <div className="flex items-center gap-2">
            {user && <ResponsiveMobileQueueDrawer />}
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-300 font-medium">
              <span className="size-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#06b6d4] animate-pulse" />
              <span>TuneX Live Universe • Powered by WorldX</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        {/* Announcements if available */}
        {announcements.length > 0 && (
          <section>
            <AnnouncementsBanner announcements={announcements} />
          </section>
        )}

        {/* 2. Continue Listening (for signed-in users with history) */}
        {user ? (
          <RecentlyPlayedSection
            songs={libraryRecentlyPlayed}
            isLoading={libraryLoading}
            title="Continue Listening"
            subtitle="Pick up right where you left off in your sonic journey"
            viewAllHref="/recently-played"
          />
        ) : null}

        {/* 3. TuneX Spotlight — Cinematic Hero Section with Interactive Carousel */}
        <section>
          <HeroSection
            banners={heroBanner}
            featuredSong={topHeroSong as unknown as Parameters<typeof HeroSection>[0]["featuredSong"]}
            featuredSongs={spotlightSongs as unknown as Parameters<typeof HeroSection>[0]["featuredSongs"]}
          />
        </section>

        {/* 3b. Adaptive Sound Hub — Real-Time Adaptive Audio Showcase */}
        {topHeroSong && (
          <section className="space-y-3">
            <SectionHeader
              icon={<Zap className="size-4 text-[#06B6D4]" />}
              title="Adaptive Sound Hub"
              subtitle="Live interactive player with multi-sink output and real-time visualizer"
            />
            <AdaptiveMusicPlayer
              song={topHeroSong as unknown as Song}
              mode="card"
              showVisualizer={true}
              showDevices={true}
            />
          </section>
        )}

        <Separator variant="cyber" />

        {/* 4. Trending Now */}
        {distinctTrending.length > 0 && (
          <section>
            <SectionHeader
              icon={<Flame className="size-4 text-cyan-400" />}
              title="Trending Now"
              subtitle="The most streamed, liked, and viral audio tracks this week"
              viewAllHref="/explore"
            />
            <TrendingSection songs={distinctTrending as unknown as Song[]} />
          </section>
        )}

        {/* 5. New Releases (Distinct from Trending & Spotlight) */}
        {distinctNewReleases.length > 0 && (
          <section>
            <SectionHeader
              icon={<Radio className="size-4 text-cyan-400" />}
              title="New Releases"
              subtitle="Fresh musical drops and newly added catalogue releases"
              viewAllHref="/release-radar"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
              {distinctNewReleases.map((song, index) => (
                <SongCard
                  key={song.id}
                  song={song as unknown as Song}
                  index={index}
                />
              ))}
            </div>
          </section>
        )}

        {/* 6. Popular Artists Section */}
        {popularArtists.length > 0 && (
          <section>
            <ArtistsSection
              artists={popularArtists}
              title="Popular Artists"
              subtitle="Vocalists, producers, and composers shaping the TuneX universe"
              viewAllHref="/artists"
            />
          </section>
        )}

        {/* 7. Featured Albums */}
        {featuredAlbums && featuredAlbums.length > 0 && (
          <section>
            <AlbumsSection albums={featuredAlbums} />
          </section>
        )}

        {/* 8. Genres & Moods */}
        <section>
          <GenreMoodSection />
        </section>

        {/* 8b. Smart Music Discovery Module */}
        {allPublishedSongs && allPublishedSongs.length > 0 && (
          <section>
            <SmartMusicDiscovery songs={allPublishedSongs as unknown as Song[]} />
          </section>
        )}

        {/* 8c. AI Sonic Discovery Hub (Discover Weekly, Daily Mixes, Hidden Gems, Similar) */}
        <SmartRecommendationsHub />

        {/* 9. Mood Collections */}
        <MoodCollectionsSection songs={allPublishedSongs as unknown as Song[]} />

        {/* 10. Your Playlists (with Create Playlist button & Manager) */}
        <section>
          <SectionHeader
            icon={<ListMusic className="size-4 text-[#06B6D4]" />}
            title="Your Playlists"
            subtitle="Custom collections crafted by you on TuneX"
            viewAllHref="/playlists"
            action={
              <div className="flex items-center gap-2">
                <PlaylistManager />
                <Button
                  size="sm"
                  onClick={() => setCreateDialogOpen(true)}
                  className="h-8 px-3 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white text-xs font-semibold gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.25)] hover:opacity-90 transition-all"
                >
                  <Plus className="size-3.5" />
                  <span>Create Playlist</span>
                </Button>
              </div>
            }
          />

          {user ? (
            userPlaylists.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                {userPlaylists.map((pl) => (
                  <Link
                    key={pl.id}
                    href={`/playlists/${pl.id}`}
                    className="group relative rounded-2xl border border-[#263451] bg-[#111A32] p-3 transition-all hover:border-[#06B6D4]/50 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)] flex flex-col"
                  >
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#0B1020] mb-2.5 border border-[#263451]">
                      <ArtworkImage
                        src={pl.cover_url}
                        alt={pl.title}
                        fallbackIcon="music"
                        className="size-full"
                      />
                    </div>
                    <h4 className="text-xs font-semibold text-[#F8FAFC] truncate group-hover:text-[#06B6D4] transition-colors">
                      {pl.title}
                    </h4>
                    <span className="text-[10px] font-mono text-[#8291AA] mt-0.5">
                      {pl.visibility === "public" ? "Public" : "Private"}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyPlaylistsState onCreate={() => setCreateDialogOpen(true)} />
            )
          ) : (
            <div className="rounded-2xl border border-[#263451] bg-[#111A32]/60 p-6 text-center">
              <ListMusic className="size-8 text-[#06B6D4] mx-auto mb-2 opacity-80" />
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Create & Save Your Playlists</h3>
              <p className="text-xs text-[#8291AA] max-w-sm mx-auto mt-1 mb-4">
                Sign in to create personal playlists, upload artwork, and access them from any device.
              </p>
              <Link href="/user/login">
                <Button
                  size="sm"
                  className="h-8 px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white text-xs font-semibold"
                >
                  Sign In to Create Playlists
                </Button>
              </Link>
            </div>
          )}
        </section>

        {/* 11. Popular Public Playlists */}
        {publicPlaylists.length > 0 && (
          <section>
            <PlaylistsSection
              playlists={publicPlaylists}
              title="Popular Public Playlists"
              subtitle="Curated official mixes and community favorite soundscapes"
              viewAllHref="/playlists"
            />
          </section>
        )}

        {/* 12. Recommended For You */}
        {distinctRecommended.length > 0 && (
          <section>
            <SectionHeader
              icon={<Sparkles className="size-4 text-cyan-400" />}
              title={user ? "Recommended For You" : "Recommended Frequencies"}
              subtitle={
                user
                  ? "Smart song picks tailored to your listening history and musical affinities"
                  : "Trending hits, top catalogue highlights, and verified staff picks"
              }
              viewAllHref="/explore"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
              {distinctRecommended.map((song, index) => (
                <SongCard
                  key={song.id}
                  song={song as unknown as Song}
                  index={index}
                />
              ))}
            </div>
          </section>
        )}

        <Separator variant="glow" />

        {/* 13. Platform Architecture & Sound Experience Accordion */}
        <section className="space-y-4">
          <SectionHeader
            icon={<Headphones className="size-4 text-[#06B6D4]" />}
            title="Audio Architecture & Sound Experience"
            subtitle="Engineered with studio-grade audio processing, multi-device routing & sonic visualization"
          />

          <Accordion type="single" defaultValue="audio-engine" className="w-full">
            <AccordionItem value="audio-engine">
              <AccordionTrigger>
                <span className="flex items-center gap-2">
                  <Activity className="size-4 text-[#06B6D4]" />
                  <span>High-Fidelity Lossless Playback & Dynamic Normalization</span>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                TuneX streams crystal-clear audio with support for FLAC, 320kbps AAC, and lossless master quality.
                The Web Audio API processing engine dynamically manages loudness equalization, zero-gap buffering, and
                multi-band parametric EQ to ensure immersive soundscapes on any speaker setup.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="visualizer-modes">
              <AccordionTrigger>
                <span className="flex items-center gap-2">
                  <Sparkles className="size-4 text-[#6366F1]" />
                  <span>Real-Time Holographic Visualizers</span>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                Experience your music visually with real-time frequency spectrum analysis. Choose between
                frequency bars, oscilloscope sine waves, matrix dots, and central pulsating holographic rings calibrated
                directly from the audio context analyser.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="connected-devices">
              <AccordionTrigger>
                <span className="flex items-center gap-2">
                  <Disc3 className="size-4 text-[#06B6D4]" />
                  <span>Seamless Connected Output Sinks</span>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                Easily route and swap audio sinks across connected wireless earbuds, Bluetooth speakers, studio monitors,
                and system defaults directly from the Connected Devices panel with sub-millisecond audio sink switching.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>
      </div>

      {/* Global Create Playlist Dialog */}
      <CreatePlaylistDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
      />
    </div>
  );
}

export default function Home() {
  return (
    <div className="w-full bg-[#080B16] relative overflow-hidden min-h-dvh">
      <AmbientGradients />
      <HomepageContent />
    </div>
  );
}
