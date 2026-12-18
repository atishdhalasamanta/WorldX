import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { Lock, ListMusic, Clock, Users, ArrowLeft } from "lucide-react";
import { getPublicUserProfile } from "@/lib/services/social";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import SafeImage from "@/components/ui/SafeImage";
import { PublicProfileFollowButton } from "@/components/social/PublicProfileFollowButton";

export const dynamic = "force-dynamic";

export default async function PublicUserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const { userId: viewerId } = await auth();
  const profileData = await getPublicUserProfile(decodedId, viewerId);

  if (!profileData) {
    notFound();
  }

  const { user, isPrivate, publicPlaylists, recentTracks } = profileData;
  const isSelf = viewerId === user.userId;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Link
        href="/social"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
      >
        <ArrowLeft className="size-3.5" />
        Back to Social
      </Link>

      {/* Profile Header */}
      <Card className="border-[#263451] bg-gradient-to-br from-[#111A32] to-[#0D1426] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar className="size-20 border-2 border-cyan-400/40">
                {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.displayName} />}
                <AvatarFallback className="bg-indigo-600 text-white text-2xl font-bold">
                  {user.displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              {user.isOnline && (
                <span className="absolute bottom-1 right-1 size-3.5 rounded-full bg-emerald-400 ring-2 ring-[#111A32]" />
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
                  {user.displayName}
                </h1>
                {user.isOnline && (
                  <Badge className="bg-emerald-500/15 border-emerald-500/30 text-emerald-300 text-[10px]">
                    Online
                  </Badge>
                )}
              </div>
              {user.username && <p className="text-xs text-[#8291AA]">@{user.username}</p>}
              {!isPrivate && user.bio && (
                <p className="text-sm text-[#B8C4D9] max-w-xl pt-1">{user.bio}</p>
              )}
              <div className="flex items-center gap-4 pt-1 text-xs text-[#8291AA]">
                <span className="flex items-center gap-1">
                  <Users className="size-3.5 text-cyan-400" />
                  <strong className="text-[#F8FAFC]">{user.followersCount}</strong> followers
                </span>
                <span>
                  <strong className="text-[#F8FAFC]">{user.followingCount}</strong> following
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isSelf ? (
              <Link href="/profile">
                <Button variant="outline" className="rounded-xl border-[#263451] bg-[#17213B] text-xs">
                  Edit My Profile
                </Button>
              </Link>
            ) : (
              <PublicProfileFollowButton
                targetUserId={user.userId}
                initialFollowing={user.isFollowing}
              />
            )}
          </div>
        </div>
      </Card>

      {isPrivate ? (
        <Card className="border-[#263451] bg-[#111A32]/80 p-10 text-center space-y-3">
          <Lock className="size-8 text-indigo-400 mx-auto" />
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">This Profile is Private</h2>
          <p className="text-xs text-[#8291AA] max-w-md mx-auto">
            This listener keeps their playlists and activity private in their TuneX privacy settings.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Public Playlists */}
          <Card className="border-[#263451] bg-[#111A32]/85">
            <CardHeader className="pb-3 border-b border-[#263451]">
              <CardTitle className="text-base font-display text-[#F8FAFC] flex items-center gap-2">
                <ListMusic className="size-4 text-cyan-400" />
                Public Playlists ({publicPlaylists.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2.5">
              {publicPlaylists.length === 0 ? (
                <p className="text-xs text-[#8291AA] py-4 text-center">No public playlists yet.</p>
              ) : (
                publicPlaylists.map((pl) => (
                  <Link
                    key={pl.id}
                    href={`/playlists/${pl.slug || pl.id}`}
                    className="flex items-center gap-3 rounded-xl border border-[#263451] bg-[#0D1426] p-2.5 hover:border-cyan-400/40 transition"
                  >
                    <div className="relative size-11 rounded-lg overflow-hidden shrink-0 border border-[#263451]">
                      <SafeImage src={pl.cover_url || "/covers/default.png"} alt={pl.title} fill sizes="44px" className="object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F8FAFC] truncate">{pl.title}</p>
                      <p className="text-xs text-[#8291AA] truncate">{pl.description || "Public playlist"}</p>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          {/* Recently Played */}
          <Card className="border-[#263451] bg-[#111A32]/85">
            <CardHeader className="pb-3 border-b border-[#263451]">
              <CardTitle className="text-base font-display text-[#F8FAFC] flex items-center gap-2">
                <Clock className="size-4 text-indigo-400" />
                Recently Played
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2.5">
              {!user.showActivity && !isSelf ? (
                <p className="text-xs text-[#8291AA] py-4 text-center">
                  Recently played history is hidden by this user&apos;s privacy settings.
                </p>
              ) : recentTracks.length === 0 ? (
                <p className="text-xs text-[#8291AA] py-4 text-center">No recent listening activity.</p>
              ) : (
                recentTracks.map((t) => (
                  <div
                    key={`${t.id}-${t.played_at}`}
                    className="flex items-center gap-3 rounded-xl border border-[#263451] bg-[#0D1426] p-2.5"
                  >
                    <div className="relative size-11 rounded-lg overflow-hidden shrink-0 border border-[#263451]">
                      <SafeImage src={t.cover_url} alt={t.title} fill sizes="44px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#F8FAFC] truncate">{t.title}</p>
                      <p className="text-xs text-[#8291AA] truncate">{t.artist}</p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
