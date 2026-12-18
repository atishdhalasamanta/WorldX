"use client";

import { useState, useCallback, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Sparkles,
  Users,
  Compass,
  ArrowRight,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";
import { ReleaseRadarHero } from "./ReleaseRadarHero";
import { ReleaseRadarTabs } from "./ReleaseRadarTabs";
import { ReleaseCard } from "./ReleaseCard";
import { ReleaseCalendarView } from "./ReleaseCalendarView";
import { FollowedArtistsFilter } from "./FollowedArtistsFilter";
import { ReminderModal } from "./ReminderModal";
import type {
  ReleaseRadarItem,
  ReleaseRadarDataResult,
  ReleaseRadarTab,
  ReleaseRadarSort,
  ReminderTiming,
} from "@/types/release-radar";

interface ArtistOption {
  id: string;
  name: string;
  slug: string;
  photoUrl?: string;
  isFollowed: boolean;
}

interface ReleaseRadarClientProps {
  initialData: ReleaseRadarDataResult;
  initialArtists: ArtistOption[];
  initialTab?: ReleaseRadarTab;
}

export function ReleaseRadarClient({
  initialData,
  initialArtists,
  initialTab = "new",
}: ReleaseRadarClientProps) {
  const searchParams = useSearchParams();
  const { user } = useUser();
  const [, startTransition] = useTransition();

  // Active state
  const [data, setData] = useState<ReleaseRadarDataResult>(initialData);
  const [artists, setArtists] = useState<ArtistOption[]>(initialArtists);
  const [activeTab, setActiveTab] = useState<ReleaseRadarTab>(() => {
    const fromUrl = searchParams.get("tab") as ReleaseRadarTab | null;
    return fromUrl || initialTab;
  });
  const [selectedType, setSelectedType] = useState<"all" | "single" | "album">("all");
  const [selectedSort, setSelectedSort] = useState<ReleaseRadarSort>(
    activeTab === "upcoming" ? "release_date_asc" : "release_date_desc"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArtistId, setSelectedArtistId] = useState<string | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // Reminder Modal State
  const [selectedReleaseForReminder, setSelectedReleaseForReminder] = useState<ReleaseRadarItem | null>(null);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);

  // Refresh release radar data
  const fetchData = useCallback(
    async (overrideParams?: {
      tab?: ReleaseRadarTab;
      type?: "all" | "single" | "album";
      sort?: ReleaseRadarSort;
      search?: string;
      artistId?: string;
      page?: number;
    }) => {
      setLoading(true);
      try {
        const tab = overrideParams?.tab ?? activeTab;
        const type = overrideParams?.type ?? selectedType;
        const sort = overrideParams?.sort ?? selectedSort;
        const search = overrideParams?.search ?? searchQuery;
        const artistId = overrideParams?.artistId ?? selectedArtistId;
        const page = overrideParams?.page ?? currentPage;

        const params = new URLSearchParams();
        params.set("tab", tab);
        if (type !== "all") params.set("type", type);
        if (sort) params.set("sort", sort);
        if (search) params.set("search", search);
        if (artistId) params.set("artistId", artistId);
        params.set("page", String(page));
        params.set("limit", "24");

        const res = await fetch(`/api/release-radar?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load releases");

        const json = await res.json();
        if (json.success && json.data) {
          setData(json.data);
          if (json.data.artists) {
            setArtists(json.data.artists);
          }
        }
      } catch (err) {
        console.error("Failed to fetch release radar:", err);
        toast.error("Failed to load release radar data");
      } finally {
        setLoading(false);
      }
    },
    [activeTab, selectedType, selectedSort, searchQuery, selectedArtistId, currentPage]
  );

  const handleTabChange = (newTab: ReleaseRadarTab) => {
    setActiveTab(newTab);
    setCurrentPage(1);
    const newSort: ReleaseRadarSort =
      newTab === "upcoming" ? "release_date_asc" : "release_date_desc";
    setSelectedSort(newSort);

    startTransition(() => {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", newTab);
      window.history.replaceState({}, "", url.toString());
      fetchData({ tab: newTab, sort: newSort, page: 1 });
    });
  };

  const handleTypeChange = (newType: "all" | "single" | "album") => {
    setSelectedType(newType);
    setCurrentPage(1);
    fetchData({ type: newType, page: 1 });
  };

  const handleSortChange = (newSort: ReleaseRadarSort) => {
    setSelectedSort(newSort);
    setCurrentPage(1);
    fetchData({ sort: newSort, page: 1 });
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
    fetchData({ search: query, page: 1 });
  };

  const handleArtistSelect = (artistId?: string) => {
    setSelectedArtistId(artistId);
    setCurrentPage(1);
    fetchData({ artistId, page: 1 });
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    fetchData({ page: newPage });
    window.scrollTo({ top: 350, behavior: "smooth" });
  };

  // Reminder actions
  const handleOpenReminderModal = (release: ReleaseRadarItem) => {
    if (!user) {
      toast.error("Please sign in to save release reminders");
      return;
    }
    setSelectedReleaseForReminder(release);
    setIsReminderModalOpen(true);
  };

  const handleSaveReminder = async (releaseId: string, timing: ReminderTiming) => {
    if (!selectedReleaseForReminder) return;

    try {
      const res = await fetch("/api/user/release-reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          releaseId,
          releaseType: selectedReleaseForReminder.type,
          title: selectedReleaseForReminder.title,
          artistName: selectedReleaseForReminder.artist,
          releaseDate: selectedReleaseForReminder.releaseDate,
          coverUrl: selectedReleaseForReminder.coverUrl,
          timing,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to set reminder");
      }

      toast.success(
        `Reminder set for "${selectedReleaseForReminder.title}" (${
          timing === "on_release" ? "On release day" : "1 day before"
        })`
      );

      // Refresh data
      fetchData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to set reminder";
      toast.error(msg);
      throw err;
    }
  };

  const handleDeleteReminder = async (releaseId: string) => {
    try {
      const res = await fetch(`/api/user/release-reminders?releaseId=${releaseId}`, {
        method: "DELETE",
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to remove reminder");
      }

      toast.success("Reminder removed");
      fetchData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to remove reminder";
      toast.error(msg);
      throw err;
    }
  };

  // Render empty state
  const renderEmptyState = () => {
    if (activeTab === "upcoming") {
      return (
        <div className="text-center py-20 rounded-3xl border border-fuchsia-500/15 bg-gradient-to-b from-fuchsia-950/20 via-[#070212]/50 to-black/40 p-8">
          <Sparkles className="size-16 text-fuchsia-400/40 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-tx-heading">
            No upcoming releases scheduled yet
          </h3>
          <p className="text-cyan-100/60 text-sm mt-2 max-w-md mx-auto leading-relaxed">
            TuneX only tracks verified release dates directly from artist catalogues. When artists schedule future drop dates, they will automatically appear here with reminder options.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => handleTabChange("new")}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-fuchsia-600 to-purple-600 text-tx-metadata font-bold text-xs uppercase tracking-wider rounded-xl hover:brightness-110 shadow-[0_0_20px_rgba(217,70,239,0.3)] transition"
            >
              <span>Explore New Releases</span>
              <ArrowRight className="size-4" />
            </button>
            <Link
              href="/artists"
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-white/15 bg-white/5 text-tx-primary font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-white/10 transition"
            >
              <span>Follow Artists</span>
            </Link>
          </div>
        </div>
      );
    }

    if (activeTab === "my-artists") {
      if (!user) {
        return (
          <div className="text-center py-20 rounded-3xl border border-cyan-500/15 bg-[#060a1a]/40 p-8">
            <Users className="size-16 text-purple-400/40 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-tx-heading">
              Sign in to track your favorite artists
            </h3>
            <p className="text-cyan-100/60 text-sm mt-2 max-w-md mx-auto leading-relaxed">
              Follow singers and composers across TuneX to automatically curate your private radar feed and never miss a release.
            </p>
            <Link
              href="/user/login"
              className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-tx-primary font-bold text-xs uppercase tracking-wider rounded-xl hover:brightness-110 shadow-[0_0_20px_rgba(6,182,212,0.3)] transition"
            >
              <span>Sign In to Follow</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        );
      }

      return (
        <div className="text-center py-20 rounded-3xl border border-purple-500/15 bg-[#0a0518]/40 p-8">
          <Users className="size-16 text-purple-400/40 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-tx-heading">
            No releases from followed artists yet
          </h3>
          <p className="text-cyan-100/60 text-sm mt-2 max-w-md mx-auto leading-relaxed">
            Follow artists using the radar circle above or explore the artist directory to start populating your personalized radar feed.
          </p>
          <Link
            href="/artists"
            className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-purple-600 to-fuchsia-600 text-tx-metadata font-bold text-xs uppercase tracking-wider rounded-xl hover:brightness-110 shadow-[0_0_20px_rgba(168,85,247,0.3)] transition"
          >
            <span>Discover Artists</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      );
    }

    return (
      <div className="text-center py-20 rounded-3xl border border-white/10 bg-black/40 p-8">
        <Compass className="size-16 text-tx-muted mx-auto mb-4" />
        <h3 className="text-xl font-bold text-tx-heading">No releases match your filters</h3>
        <p className="text-tx-muted text-sm mt-1 max-w-sm mx-auto">
          Try clearing your search query or adjusting the type and artist filters.
        </p>
        <button
          type="button"
          onClick={() => {
            setSearchQuery("");
            setSelectedType("all");
            setSelectedArtistId(undefined);
            fetchData({ search: "", type: "all", artistId: undefined, page: 1 });
          }}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 border border-white/20 bg-white/5 text-tx-primary text-xs font-semibold rounded-xl hover:bg-white/10 transition"
        >
          <RefreshCw className="size-3.5" />
          <span>Reset Filters</span>
        </button>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Header */}
      <ReleaseRadarHero
        stats={data.stats}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
      />

      {/* Followed Artists Quick Bar */}
      <FollowedArtistsFilter
        artists={artists}
        selectedArtistId={selectedArtistId}
        onSelectArtist={handleArtistSelect}
        onArtistsChanged={fetchData}
      />

      {/* Tabs & Filter Bar */}
      <ReleaseRadarTabs
        currentTab={activeTab}
        onTabChange={handleTabChange}
        selectedType={selectedType}
        onTypeChange={handleTypeChange}
        selectedSort={selectedSort}
        onSortChange={handleSortChange}
        stats={data.stats}
      />

      {/* Content Rendering: Calendar vs Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="h-72 rounded-2xl border border-white/5 bg-white/[0.02] animate-pulse"
            />
          ))}
        </div>
      ) : activeTab === "calendar" ? (
        <ReleaseCalendarView
          items={data.items}
          onOpenReminderModal={handleOpenReminderModal}
        />
      ) : data.items.length === 0 ? (
        renderEmptyState()
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {data.items.map((release) => (
              <ReleaseCard
                key={release.id}
                release={release}
                onOpenReminderModal={handleOpenReminderModal}
              />
            ))}
          </div>

          {/* Pagination */}
          {data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs">
              <p className="text-tx-muted">
                Showing page <span className="text-tx-primary font-bold">{data.pagination.page}</span> of{" "}
                <span className="text-tx-primary font-bold">{data.pagination.totalPages}</span> ({data.pagination.total} releases)
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={data.pagination.page <= 1}
                  onClick={() => handlePageChange(data.pagination.page - 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-tx-muted hover:bg-white/10 hover:text-tx-hover transition disabled:opacity-30 disabled:pointer-events-none"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={data.pagination.page >= data.pagination.totalPages}
                  onClick={() => handlePageChange(data.pagination.page + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-tx-muted hover:bg-white/10 hover:text-tx-hover transition disabled:opacity-30 disabled:pointer-events-none"
                >
                  <span>Next</span>
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reminder Setup Modal */}
      <ReminderModal
        isOpen={isReminderModalOpen}
        onClose={() => setIsReminderModalOpen(false)}
        release={selectedReleaseForReminder}
        onSaveReminder={handleSaveReminder}
        onDeleteReminder={handleDeleteReminder}
      />
    </div>
  );
}
