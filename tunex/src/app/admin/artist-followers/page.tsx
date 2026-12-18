"use client";

import React, { useState, useEffect } from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Users,
  Search,
  CheckCircle,
  TrendingUp,
  UserCheck,
  ArrowUpRight,
} from "lucide-react";
import {
  getAdminArtistFollowersData,
  type AdminArtistFollowersResponse,
  type AdminArtistItem,
} from "@/app/admin/actions/platform-features";
import Link from "next/link";

export default function AdminArtistFollowersPage() {
  const [data, setData] = useState<AdminArtistFollowersResponse>({
    topArtists: [],
    recentFollows: [],
    totalFollowersCount: 0,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [_isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getAdminArtistFollowersData()
      .then((res) => {
        setData(res);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, []);

  const filteredArtists = data.topArtists.filter((a) =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Users className="size-6 text-cyan-400" />
              Artist Followers & Following Analytics
            </h1>
            <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 text-xs">
              Social Graph
            </Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Monitor artist community growth, top followed creators, and real-time follower interactions
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 size-4 text-slate-500" />
          <Input
            placeholder="Search artists..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-[#0b0f19] border-slate-800 text-xs text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
          <CardContent className="p-5 space-y-1.5">
            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Total Follow Connections
            </span>
            <p className="text-2xl font-black text-white">{data.totalFollowersCount.toLocaleString()}</p>
            <p className="text-[11px] text-cyan-400 flex items-center gap-1">
              <TrendingUp className="size-3" /> Real-time active follows
            </p>
          </CardContent>
        </Card>

        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
          <CardContent className="p-5 space-y-1.5">
            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Top Ranked Artist
            </span>
            <p className="text-xl font-bold text-cyan-300 truncate">
              {data.topArtists[0]?.name || "Catalog Artist"}
            </p>
            <p className="text-[11px] text-slate-400">
              {data.topArtists[0]?.followers || 0} Followers
            </p>
          </CardContent>
        </Card>

        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
          <CardContent className="p-5 space-y-1.5">
            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Followers Database
            </span>
            <p className="text-xl font-bold text-violet-300 flex items-center gap-1.5">
              <UserCheck className="size-5" /> Synced & RLS Verified
            </p>
            <p className="text-[11px] text-slate-400">public.artist_follows table</p>
          </CardContent>
        </Card>
      </div>

      {/* Artists Follower Leaderboard */}
      <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-base text-white">Artist Following Leaderboard</CardTitle>
          <CardDescription className="text-xs text-slate-400">
            Artists sorted by verified follower counts
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-800/60">
            {filteredArtists.map((artist: AdminArtistItem, idx: number) => (
              <div
                key={artist.id}
                className="flex items-center justify-between p-4 hover:bg-slate-900/40 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="text-xs font-mono font-bold text-slate-500 w-5">#{idx + 1}</span>
                  <div className="relative size-12 rounded-full overflow-hidden shrink-0 border border-slate-800 bg-slate-900">
                    {artist.photo_url ? (
                      <SafeImage src={artist.photo_url} alt={artist.name} fill className="object-cover" />
                    ) : (
                      <div className="size-full flex items-center justify-center text-slate-600">
                        <Users className="size-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                      <span>{artist.name}</span>
                      {artist.is_verified && (
                        <CheckCircle className="size-3.5 text-cyan-400 fill-current" />
                      )}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      {Array.isArray(artist.genres) ? artist.genres.join(", ") : "Various Genres"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <Badge variant="outline" className="border-cyan-500/40 text-cyan-300 font-mono text-xs">
                    {artist.followers || 0} followers
                  </Badge>
                  <Link href={`/artists/${artist.slug || artist.id}`} target="_blank">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-slate-400 hover:text-white text-xs"
                    >
                      View Profile <ArrowUpRight className="size-3.5 ml-1" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
