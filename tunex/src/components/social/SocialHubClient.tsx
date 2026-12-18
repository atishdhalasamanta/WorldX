"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  Users,
  UserPlus,
  UserCheck,
  Radio,
  Music2,
  Search,
  Headphones,
  ExternalLink,
  Clock,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import type { SocialUserCard, FriendActivityItem } from "@/lib/services/social";
import SafeImage from "@/components/ui/SafeImage";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SocialHubClientProps {
  initialUsers: SocialUserCard[];
  initialActivity: FriendActivityItem[];
}

export function SocialHubClient({
  initialUsers,
  initialActivity,
}: SocialHubClientProps) {
  const { user, isSignedIn } = useUser();
  const [users, setUsers] = useState<SocialUserCard[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "following" | "online">("all");
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (tab === "following" && !u.isFollowing) return false;
      if (tab === "online" && !u.isOnline) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          u.displayName.toLowerCase().includes(q) ||
          (u.username || "").toLowerCase().includes(q) ||
          u.bio.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, tab, search]);

  const handleToggleFollow = async (targetUserId: string) => {
    if (!isSignedIn) {
      toast.info("Sign in to follow listeners and connect with friends.");
      return;
    }
    setTogglingId(targetUserId);
    try {
      const res = await fetch("/api/social/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ targetUserId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Follow failed");
      }
      const { following, followersCount } = json.data as {
        following: boolean;
        followersCount: number;
      };
      setUsers((prev) =>
        prev.map((u) =>
          u.userId === targetUserId
            ? { ...u, isFollowing: following, followersCount }
            : u
        )
      );
      toast.success(following ? "Followed listener" : "Unfollowed listener");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update follow status");
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8 select-none">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Badge className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-xs">
            <Users className="size-3.5 mr-1.5" />
            TuneX Social Ecosystem
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC]">
            Connect &amp; Listen Together
          </h1>
          <p className="text-sm text-[#8291AA] max-w-2xl">
            Follow fellow listeners, see what friends are spinning, collaborate on playlists, and jump into synchronized Listening Rooms.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link href="/listening-party">
            <Button className="rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold gap-2">
              <Radio className="size-4" />
              Listening Rooms
            </Button>
          </Link>
          <Link href="/profile">
            <Button variant="outline" className="rounded-xl border-[#263451] bg-[#111A32] text-[#F8FAFC] gap-2">
              My Profile
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Split: Listeners Directory + Friends' Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Directory */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 rounded-xl border border-[#263451] bg-[#111A32] p-1">
              {(["all", "following", "online"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition",
                    tab === t
                      ? "bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white"
                      : "text-[#8291AA] hover:text-[#F8FAFC]"
                  )}
                >
                  {t === "all" ? "All Listeners" : t === "following" ? "Following" : "Online Now"}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#8291AA]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search listeners..."
                className="pl-9 bg-[#111A32] border-[#263451] text-xs text-[#F8FAFC] rounded-xl"
              />
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <Card className="border-[#263451] bg-[#111A32]/75 p-10 text-center space-y-2">
              <Users className="size-8 text-cyan-400/60 mx-auto" />
              <p className="text-sm font-semibold text-[#F8FAFC]">No listeners found</p>
              <p className="text-xs text-[#8291AA]">
                Try switching tabs or searching a different name.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredUsers.map((person) => {
                const isSelf = user?.id === person.userId;
                return (
                  <Card
                    key={person.userId}
                    className="border-[#263451] bg-[#111A32]/85 hover:border-cyan-400/40 transition-all"
                  >
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <Link href={`/u/${encodeURIComponent(person.userId)}`} className="flex items-center gap-3 min-w-0 group">
                          <div className="relative">
                            <Avatar className="size-12 border border-cyan-400/30">
                              {person.avatarUrl && <AvatarImage src={person.avatarUrl} alt={person.displayName} />}
                              <AvatarFallback className="bg-indigo-600 text-white font-bold">
                                {person.displayName.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            {person.isOnline && (
                              <span
                                title="Online"
                                className="absolute bottom-0 right-0 size-3 rounded-full bg-emerald-400 ring-2 ring-[#111A32]"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-display font-bold text-sm text-[#F8FAFC] truncate group-hover:text-cyan-300 transition-colors">
                              {person.displayName}
                            </p>
                            {person.username && (
                              <p className="text-xs text-[#8291AA] truncate">@{person.username}</p>
                            )}
                          </div>
                        </Link>

                        {!isSelf && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={togglingId === person.userId}
                            onClick={() => void handleToggleFollow(person.userId)}
                            variant={person.isFollowing ? "outline" : "default"}
                            className={cn(
                              "h-8 rounded-xl text-xs gap-1.5 shrink-0",
                              person.isFollowing
                                ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-300"
                                : "bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white"
                            )}
                          >
                            {person.isFollowing ? (
                              <>
                                <UserCheck className="size-3.5" />
                                Following
                              </>
                            ) : (
                              <>
                                <UserPlus className="size-3.5" />
                                Follow
                              </>
                            )}
                          </Button>
                        )}
                      </div>

                      {person.bio ? (
                        <p className="text-xs text-[#B8C4D9] line-clamp-2">{person.bio}</p>
                      ) : (
                        <p className="text-xs text-[#8291AA] italic">
                          {person.publicProfile ? "TuneX music explorer" : "Private profile"}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-[#263451] text-[11px] text-[#8291AA]">
                        <div className="flex items-center gap-3">
                          <span>
                            <strong className="text-[#F8FAFC]">{person.followersCount}</strong> followers
                          </span>
                          <span>
                            <strong className="text-[#F8FAFC]">{person.followingCount}</strong> following
                          </span>
                        </div>
                        <Link
                          href={`/u/${encodeURIComponent(person.userId)}`}
                          className="text-cyan-300 hover:underline inline-flex items-center gap-1"
                        >
                          Profile
                          <ExternalLink className="size-3" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Friends' Listening Activity Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="border-[#263451] bg-[#0D1426]/90">
            <CardHeader className="pb-3 border-b border-[#263451]">
              <CardTitle className="text-base font-display text-[#F8FAFC] flex items-center gap-2">
                <Headphones className="size-4 text-cyan-400" />
                Friends&apos; Listening Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              {initialActivity.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <Sparkles className="size-6 text-indigo-400 mx-auto" />
                  <p className="text-xs font-semibold text-[#F8FAFC]">No visible activity yet</p>
                  <p className="text-[11px] text-[#8291AA]">
                    Follow listeners who share their recently played tracks to see live activity here.
                  </p>
                </div>
              ) : (
                initialActivity.map((item) => (
                  <div
                    key={`${item.userId}-${item.songId}`}
                    className="flex items-center gap-3 rounded-xl border border-[#263451] bg-[#111A32]/75 p-2.5"
                  >
                    <div className="relative size-10 rounded-lg overflow-hidden shrink-0 border border-[#263451]">
                      <SafeImage src={item.songCover} alt={item.songTitle} fill sizes="40px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/u/${encodeURIComponent(item.userId)}`}
                          className="text-xs font-bold text-cyan-300 hover:underline truncate"
                        >
                          {item.displayName}
                        </Link>
                        {item.isOnline && <span className="size-1.5 rounded-full bg-emerald-400 shrink-0" />}
                      </div>
                      <p className="text-xs text-[#F8FAFC] truncate flex items-center gap-1">
                        <Music2 className="size-3 text-indigo-400 shrink-0" />
                        {item.songTitle}
                      </p>
                      <p className="text-[10px] text-[#8291AA] truncate flex items-center gap-1">
                        <Clock className="size-2.5" />
                        {item.songArtist} • {new Date(item.playedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
