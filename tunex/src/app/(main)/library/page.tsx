import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { buildLoginRedirectUrl } from "@/lib/auth/route-protection";
import { LibraryHeader } from "@/components/library/LibraryHeader";
import { LibraryTabs } from "@/components/library/LibraryTabs";
import { LikedSongs } from "@/components/library/LikedSongs";
import { HistoryTab } from "@/components/library/HistoryTab";
import QueueTab from "@/components/library/QueueTab";
import { UserPlaylists } from "@/components/library/UserPlaylists";
import { RecentlyPlayed } from "@/components/library/RecentlyPlayed";
import { FollowedArtistsTab } from "@/components/library/FollowedArtistsTab";
import { Skeleton } from "@/components/ui/skeleton";
import { getLibraryData, getUserStats, type LibraryData } from "@/app/actions/library";
import { getUserPlaylists, getMostPlayedSongs, type UserPlaylist } from "@/app/actions/user-playlists";
import { getFollowedArtists, type FollowedArtist } from "@/app/actions/artist-follow";
import type { Song } from "@/types";

interface LibraryPageProps {
  searchParams: Promise<{ tab?: string }>;
}

function LibrarySkeleton() {
  return (
    <div className="space-y-6">
      <LibraryHeader stats={{ likedSongs: 0, playlists: 0, recentlyPlayed: 0, favorites: 0 }} />
      <LibraryTabs currentTab="favorites" />
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-cyan-500/10" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-[22px] bg-cyan-500/10" />
          ))}
        </div>
      </div>
    </div>
  );
}

function LibraryContent({
  data,
  tab,
  userPlaylists,
  mostPlayed,
  followedArtists,
}: {
  data: LibraryData;
  tab: string;
  userPlaylists: UserPlaylist[];
  mostPlayed: Song[];
  followedArtists: FollowedArtist[];
}) {
  return (
    <div className="space-y-6">
      <Suspense
        fallback={
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-[22px] bg-cyan-500/10" />
            ))}
          </div>
        }
      >
        {(tab === "favorites" || tab === "liked") && <LikedSongs songs={data.favorites} />}
        {tab === "playlists" && <UserPlaylists playlists={userPlaylists} />}
        {tab === "recently-played" && <RecentlyPlayed songs={data.recentlyPlayed} />}
        {tab === "most-played" && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-cyan-100">Most Played Tracks</h2>
              <p className="text-xs text-cyan-300/50 mt-0.5">Your top heavy-rotation sounds</p>
            </div>
            <RecentlyPlayed songs={mostPlayed} />
          </div>
        )}
        {tab === "artists" && <FollowedArtistsTab artists={followedArtists} />}
        {tab === "history" && <HistoryTab songs={data.history} />}
        {tab === "queue" && <QueueTab />}
      </Suspense>
    </div>
  );
}

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const { userId } = await auth();

  const resolvedParams = await Promise.resolve(searchParams);
  const tab = resolvedParams?.tab || "favorites";

  if (!userId) {
    const returnUrl = tab ? `/library?tab=${encodeURIComponent(tab)}` : "/library";
    redirect(buildLoginRedirectUrl(returnUrl));
  }

  const [data, stats, userPlaylists, mostPlayed, followedArtists] = await Promise.all([
    getLibraryData(userId),
    getUserStats(userId),
    getUserPlaylists(userId),
    getMostPlayedSongs(userId),
    getFollowedArtists(userId),
  ]);

  return (
    <div className="relative min-h-full bg-[#090b18] px-4 sm:px-6 lg:px-8 pt-8 pb-32">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto">
        <Suspense fallback={<LibrarySkeleton />}>
          <LibraryHeader stats={stats} />
          <LibraryTabs currentTab={tab} />
          <LibraryContent
            data={data}
            tab={tab}
            userPlaylists={userPlaylists}
            mostPlayed={mostPlayed}
            followedArtists={followedArtists}
          />
        </Suspense>
      </div>
    </div>
  );
}
