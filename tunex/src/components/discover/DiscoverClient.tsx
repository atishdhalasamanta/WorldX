"use client";

import { useState, useCallback, useTransition, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DiscoverHeader } from "@/components/discover/DiscoverHeader";
import { FeaturedSections } from "@/components/discover/FeaturedSections";
import { SongGrid } from "@/components/discover/SongGrid";
import { FilterSidebar } from "@/components/discover/FilterSidebar";
import type {
  DiscoverDataResult,
  FeaturedSectionsResult,
  DiscoverFilters,
} from "@/app/actions/discover";

interface DiscoverClientProps {
  initialData: DiscoverDataResult;
  initialFeatured: FeaturedSectionsResult;
  initialFilters: DiscoverFilters;
}

export function DiscoverClient({
  initialData,
  initialFeatured,
  initialFilters,
}: DiscoverClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialFilters.search || "");

  // Read current filters directly from URL if available, fallback to initial
  const currentMood = searchParams.get("mood") || initialFilters.mood || "all";
  const currentGenre = searchParams.get("genre") || initialFilters.genre || "all";
  const currentLanguage = searchParams.get("language") || initialFilters.language || "all";
  const currentSort = searchParams.get("sort") || initialFilters.sort || "created_at";
  const currentPage = parseInt(searchParams.get("page") || String(initialFilters.page || 1), 10);

  // Deduplicate grid songs against featured sections so no song appears
  // in both the carousel sections and the grid below.
  const featuredSongIds = useMemo(() => {
    const ids = new Set<string>();
    for (const song of initialFeatured.featuredSongs) {
      ids.add(String(song.id));
    }
    for (const song of initialFeatured.trendingSongs) {
      ids.add(String(song.id));
    }
    for (const song of initialFeatured.newReleases) {
      ids.add(String(song.id));
    }
    return ids;
  }, [initialFeatured]);

  const deduplicatedSongs = useMemo(
    () => initialData.songs.filter((s) => !featuredSongIds.has(String(s.id))),
    [initialData.songs, featuredSongIds],
  );

  // Navigate with updated search params
  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());

      Object.entries(updates).forEach(([key, value]) => {
        if (!value || value === "all" || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });

      // Always reset to page 1 on filter/search change unless page itself is being changed
      if (!("page" in updates)) {
        params.delete("page");
      }

      startTransition(() => {
        router.push(`/discover${params.toString() ? `?${params.toString()}` : ""}`);
      });
    },
    [router, searchParams]
  );

  const handleMoodChange = useCallback(
    (newMood: string) => {
      updateParams({ mood: newMood === "all" ? null : newMood });
    },
    [updateParams]
  );

  const handleSearchChange = useCallback(
    (query: string) => {
      setSearchQuery(query);
      updateParams({ search: query.trim() || null });
    },
    [updateParams]
  );

  const handleFilterChange = useCallback(
    (type: "genre" | "mood" | "language" | "sort", value: string) => {
      updateParams({ [type]: value === "all" ? null : value });
    },
    [updateParams]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      updateParams({ page: newPage > 1 ? String(newPage) : null });
    },
    [updateParams]
  );

  const handleResetAll = useCallback(() => {
    setSearchQuery("");
    startTransition(() => {
      router.push("/discover");
    });
  }, [router]);

  const hasActiveFilters = Boolean(
    (currentMood && currentMood.toLowerCase() !== "all") ||
      (currentGenre && currentGenre.toLowerCase() !== "all") ||
      (currentLanguage && currentLanguage.toLowerCase() !== "all") ||
      (currentSort && currentSort !== "created_at") ||
      searchQuery.trim() !== ""
  );

  const currentFiltersObj = useMemo(
    () => ({
      mood: currentMood,
      genre: currentGenre,
      language: currentLanguage,
      sort: currentSort,
    }),
    [currentMood, currentGenre, currentLanguage, currentSort]
  );

  return (
    <div className="relative min-h-screen w-full bg-[#090b18] text-cyan-50 overflow-x-hidden">
      {/* Futuristic Cosmic Cyber Background */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        aria-hidden="true"
      >
        {/* Midnight Blue & Electric Cyan Radial Highlights */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% -15%, rgba(6,182,212,0.18) 0%, rgba(2,3,10,0) 65%), radial-gradient(ellipse at 95% 40%, rgba(59,130,246,0.12) 0%, rgba(2,3,10,0) 60%), radial-gradient(ellipse at 5% 85%, rgba(139,92,246,0.12) 0%, rgba(2,3,10,0) 60%), #090b18",
          }}
        />

        {/* Shimmering Cosmic Starfield Matrix */}
        <div
          className="absolute inset-0 opacity-[0.14] mix-blend-screen motion-reduce:hidden"
          style={{
            backgroundImage:
              "radial-gradient(1px 1px at 15% 20%, rgba(34,211,238,0.9), transparent 60%), radial-gradient(1.2px 1.2px at 35% 65%, rgba(34,211,238,0.7), transparent 60%), radial-gradient(1px 1px at 60% 25%, rgba(103,232,249,0.8), transparent 60%), radial-gradient(1.2px 1.2px at 80% 75%, rgba(34,211,238,0.6), transparent 60%), radial-gradient(1px 1px at 90% 15%, rgba(103,232,249,0.7), transparent 60%), radial-gradient(1px 1px at 50% 90%, rgba(34,211,238,0.5), transparent 60%)",
          }}
        />

        {/* Atmospheric Floating Cyan Core Orb */}
        <div
          className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[80vw] max-w-[1000px] h-[80vw] max-h-[1000px] rounded-full opacity-35"
          style={{
            background:
              "radial-gradient(circle, rgba(6,182,212,0.14) 0%, rgba(6,182,212,0) 65%)",
            filter: "blur(50px)",
          }}
        />
      </div>

      {/* Main Content Container with bottom spacing for global music player */}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-36 lg:pb-40">
        {/* Redesigned Header with Search and Interactive Mood Chips */}
        <DiscoverHeader
          currentMood={currentMood}
          onMoodChange={handleMoodChange}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          totalSongs={initialData.total}
          onResetAll={handleResetAll}
          hasActiveFilters={hasActiveFilters}
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        {/* Featured Sections (Shown exclusively when in "All" mode with no duplicates) */}
        <FeaturedSections
          featuredSongs={initialFeatured.featuredSongs}
          trendingSongs={initialFeatured.trendingSongs}
          newReleases={initialFeatured.newReleases}
          newMusicRadar={initialFeatured.newMusicRadar}
          dailyMixes={initialFeatured.dailyMixes}
          discoverWeekly={initialFeatured.discoverWeekly}
          trendingArtists={initialFeatured.trendingArtists}
          popularAlbums={initialFeatured.popularAlbums}
          currentMood={currentMood}
        />

        {/* Main Body: Filter Sidebar + Song Grid */}
        <div className="flex gap-8 items-start mt-6">
          <FilterSidebar
            genres={initialData.genres}
            moods={initialData.moods}
            languages={initialData.languages}
            currentFilters={currentFiltersObj}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetAll}
            isOpenMobile={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
          />

          <div className="flex-1 min-w-0">
            <SongGrid
              songs={deduplicatedSongs}
              total={initialData.total}
              page={currentPage}
              totalPages={initialData.totalPages}
              onPageChange={handlePageChange}
              onResetFilters={handleResetAll}
              selectedMood={currentMood}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
