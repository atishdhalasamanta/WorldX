"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  Play,
  ListMusic,
  Music2,
  ArrowLeft,
  Plus,
  Sparkles,
  Compass,
  Search,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongsToPlayer, type DbSong } from "@/lib/player/mapSongToPlayer";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { CreatePlaylistDialog } from "@/components/playlist/CreatePlaylistDialog";
import { getUserPlaylists, type UserPlaylist } from "@/app/actions/user-playlists";
import { cn } from "@/lib/utils";

interface Playlist {
  id: string;
  title: string;
  slug?: string;
  description?: string;
  cover_url?: string;
  visibility: string;
  is_admin_playlist?: boolean;
  is_official?: boolean;
  is_featured?: boolean;
  is_trending?: boolean;
  is_recommended?: boolean;
  published?: boolean;
  is_active?: boolean;
  user_id?: string;
  created_at?: string;
  updated_at?: string;
}

export default function PlaylistsPage() {
  const { user, isSignedIn } = useUser();
  const userId = user?.id;
  const [publicPlaylists, setPublicPlaylists] = useState<Playlist[]>([]);
  const [userCreatedPlaylists, setUserCreatedPlaylists] = useState<UserPlaylist[]>([]);
  const [smartPlaylists, setSmartPlaylists] = useState<Array<{ id: string; title: string; subtitle: string; songs: DbSong[] }>>([]);
  const [songCounts, setSongCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { playCollection: requestPlayCollection } = usePlaybackAccess();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Load public/curated playlists
      const { data: publicData, error: publicErr } = await supabase
        .from("playlists")
        .select("*")
        .eq("visibility", "public")
        .is("deleted_at", null)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (publicErr) throw publicErr;
      const pubList = (publicData as Playlist[]) || [];
      setPublicPlaylists(pubList);

      // 2. Load user created playlists if logged in
      if (userId) {
        const userList = await getUserPlaylists(userId);
        setUserCreatedPlaylists(userList || []);
      } else {
        setUserCreatedPlaylists([]);
      }

      // 3. Aggregate song counts
      const allPlaylistIds = [
        ...pubList.map((p) => p.id),
      ];

      if (allPlaylistIds.length > 0) {
        const { data: itemsData } = await supabase
          .from("playlist_songs")
          .select("playlist_id")
          .in("playlist_id", allPlaylistIds);

        const counts: Record<string, number> = {};
        if (itemsData) {
          for (const item of itemsData) {
            counts[item.playlist_id] = (counts[item.playlist_id] || 0) + 1;
          }
        }
        setSongCounts(counts);
      }

      // 4. Load Dynamic Smart Playlists
      try {
        const smartRes = await fetch("/api/playlists/smart", { cache: "no-store" });
        if (smartRes.ok) {
          const smartJson = await smartRes.json();
          if (smartJson.success && Array.isArray(smartJson.data)) {
            setSmartPlaylists(smartJson.data);
          }
        }
      } catch {
        // non-fatal
      }
    } catch (err) {
      console.error("[PlaylistsPage] Failed to load playlists:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadData();

    const handleCreated = () => {
      void loadData();
    };
    window.addEventListener("tunex:playlist-created", handleCreated);
    return () => {
      window.removeEventListener("tunex:playlist-created", handleCreated);
    };
  }, [loadData]);

  const handlePlayPlaylist = useCallback(
    async (playlistId: string, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      try {
        const { data: playlistSongRows, error: playlistSongsError } = await supabase
          .from("playlist_songs")
          .select("id, playlist_id, song_id, position, added_at")
          .eq("playlist_id", playlistId)
          .order("position", { ascending: true });

        if (playlistSongsError || !playlistSongRows || playlistSongRows.length === 0) return;

        const songIds = playlistSongRows.map((row) => row.song_id).filter(Boolean);
        if (songIds.length === 0) return;

        const { data: songsData, error: songsError } = await supabase
          .from("songs")
          .select("*")
          .in("id", songIds);

        if (songsError || !songsData) return;

        const songs = songsData as DbSong[];
        const playerSongs = mapDbSongsToPlayer(songs);
        if (playerSongs.length > 0) {
          requestPlayCollection(playerSongs, 0);
        }
      } catch (err) {
        console.error("Failed to load playlist songs:", err);
      }
    },
    [requestPlayCollection]
  );

  const filteredUserPlaylists = useMemo(() => {
    if (!searchFilter.trim()) return userCreatedPlaylists;
    const q = searchFilter.toLowerCase();
    return userCreatedPlaylists.filter(
      (p) => p.title.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)
    );
  }, [userCreatedPlaylists, searchFilter]);

  const filteredPublicPlaylists = useMemo(() => {
    if (!searchFilter.trim()) return publicPlaylists;
    const q = searchFilter.toLowerCase();
    return publicPlaylists.filter(
      (p) => p.title.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)
    );
  }, [publicPlaylists, searchFilter]);

  return (
    <>
      <CreatePlaylistDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onCreated={() => loadData()}
      />

      <div className="w-full min-h-screen bg-[#080B16] text-[#F8FAFC] pt-6 sm:pt-8 px-4 md:px-8 pb-32">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Top Bar Navigation & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#8291AA] hover:text-[#06B6D4] transition-colors"
            >
              <ArrowLeft className="size-4" />
              <span>Back to Explore</span>
            </Link>

            <div className="flex items-center gap-2.5">
              <Link href="/playlist-studio">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-xl border-cyan-500/25 bg-cyan-950/20 text-cyan-300 hover:bg-cyan-500/20 text-xs font-semibold gap-1.5"
                >
                  <Sparkles className="size-3.5 text-[#06B6D4]" />
                  <span>Smart Studio</span>
                </Button>
              </Link>
              <Button
                size="sm"
                onClick={() => setIsCreateOpen(true)}
                className="h-9 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white hover:opacity-90 text-xs font-semibold shadow-[0_0_15px_rgba(6,182,212,0.3)] gap-1.5"
              >
                <Plus className="size-3.5" />
                <span>Create Playlist</span>
              </Button>
            </div>
          </div>

          {/* Header Title */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-[#06B6D4]/20 to-[#6366F1]/20 border border-[#263451] text-[#06B6D4] shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                <ListMusic className="size-5" />
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight bg-gradient-to-r from-cyan-400 via-violet-300 to-cyan-200 bg-clip-text text-transparent">
                TuneX Playlists
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#8291AA] max-w-xl">
              Create, curate, and explore personalized audio collections crafted by you and the WorldX community.
            </p>
          </div>

          {/* Dynamic Smart Playlists */}
          {smartPlaylists.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-[#06B6D4]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#B8C4D9]">
                  Smart Auto-Updating Playlists
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {smartPlaylists.map((sp) => (
                  <div
                    key={sp.id}
                    onClick={() => {
                      if (sp.songs.length === 0) return;
                      const mapped = mapDbSongsToPlayer(sp.songs);
                      if (mapped.length > 0) requestPlayCollection(mapped, 0);
                    }}
                    className="group cursor-pointer rounded-2xl border border-[#263451] bg-gradient-to-br from-[#111A32]/90 to-[#0D1426]/90 p-4 hover:border-cyan-400/50 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-bold text-sm text-[#F8FAFC] group-hover:text-cyan-300 transition-colors">
                          {sp.title}
                        </h3>
                        <Badge className="bg-cyan-500/15 border-cyan-500/30 text-cyan-300 text-[10px]">
                          {sp.songs.length}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#8291AA] truncate mt-0.5">{sp.subtitle}</p>
                    </div>
                    <div className="size-9 rounded-full bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white grid place-items-center shrink-0 shadow-md group-hover:scale-105 transition">
                      <Play className="size-4 fill-current ml-0.5" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Search Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#8291AA]" />
              <Input
                placeholder="Search playlists..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="h-9 pl-9 bg-[#111A32] border-[#263451] text-xs text-[#F8FAFC] placeholder:text-[#64748B] rounded-xl focus-visible:ring-1 focus-visible:ring-[#06B6D4]"
              />
            </div>
          </div>

          {/* Tabs: My Playlists vs Curated Public */}
          <Tabs defaultValue={isSignedIn ? "mine" : "public"} className="w-full space-y-6">
            <TabsList className="bg-[#111A32] border border-[#263451] p-1 rounded-2xl">
              {isSignedIn && (
                <TabsTrigger
                  value="mine"
                  className="rounded-xl text-xs font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-cyan-500/20 data-[state=active]:to-violet-500/20 data-[state=active]:text-[#06B6D4] data-[state=active]:border data-[state=active]:border-[#263451]"
                >
                  My Playlists ({userCreatedPlaylists.length})
                </TabsTrigger>
              )}
              <TabsTrigger
                value="public"
                className="rounded-xl text-xs font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-cyan-500/20 data-[state=active]:to-violet-500/20 data-[state=active]:text-[#06B6D4] data-[state=active]:border data-[state=active]:border-[#263451]"
              >
                Curated & Public ({publicPlaylists.length})
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: My Playlists */}
            {isSignedIn && (
              <TabsContent value="mine" className="focus-visible:outline-none">
                {loading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-64 w-full bg-[#111A32]/60 rounded-2xl border border-[#263451]" />
                    ))}
                  </div>
                ) : filteredUserPlaylists.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 rounded-3xl bg-[#0D1426]/50 border border-[#263451] text-center p-8">
                    <div className="size-16 rounded-2xl grid place-items-center bg-[#111A32] border border-[#263451] text-[#8291AA] mb-4">
                      <ListMusic className="size-8 text-[#06B6D4]" />
                    </div>
                    <h3 className="text-lg font-bold text-[#F8FAFC] mb-1">No playlists yet</h3>
                    <p className="text-xs text-[#8291AA] max-w-sm mb-5">
                      Create your very first TuneX playlist to start organizing your favourite songs and vibes.
                    </p>
                    <Button
                      onClick={() => setIsCreateOpen(true)}
                      className="h-10 px-6 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white text-xs font-semibold shadow-[0_0_15px_rgba(6,182,212,0.3)] gap-2"
                    >
                      <Plus className="size-4" />
                      Create Playlist
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredUserPlaylists.map((pl) => (
                      <Link key={pl.id} href={`/playlists/${pl.id}`} className="group block">
                        <div className="p-3 rounded-2xl bg-[#0E1528] border border-[#263451] hover:border-cyan-500/40 hover:bg-[#121B32] transition-all duration-300 shadow-lg flex flex-col h-full">
                          <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#111A32] mb-3">
                            {pl.cover_url ? (
                              <SafeImage
                                src={pl.cover_url}
                                alt={pl.title}
                                fill
                                unoptimized
                                className="object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="size-full grid place-items-center bg-gradient-to-br from-cyan-950/40 to-violet-950/40">
                                <Music2 className="size-12 text-[#06B6D4]/40" />
                              </div>
                            )}

                            <div className="absolute top-2 right-2">
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-[10px] font-mono px-2 py-0.5 rounded-md backdrop-blur-md",
                                  pl.visibility === "public"
                                    ? "bg-[#06B6D4]/20 text-[#06B6D4] border-[#06B6D4]/40"
                                    : "bg-violet-600/30 text-violet-300 border-violet-500/40"
                                )}
                              >
                                {pl.visibility === "public" ? "Public" : "Private"}
                              </Badge>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => handlePlayPlaylist(pl.id, e)}
                              className="absolute bottom-3 right-3 size-10 rounded-full bg-[#06B6D4] text-[#080B16] grid place-items-center opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all shadow-[0_0_15px_rgba(6,182,212,0.6)] cursor-pointer"
                              aria-label={`Play ${pl.title}`}
                            >
                              <Play className="size-4 fill-current ml-0.5" />
                            </button>
                          </div>

                          <h3 className="font-bold text-sm text-[#F8FAFC] truncate group-hover:text-[#06B6D4] transition-colors">
                            {pl.title}
                          </h3>
                          <p className="text-[11px] text-[#8291AA] line-clamp-1 mt-0.5 mb-2">
                            {pl.description || "Created by you"}
                          </p>

                          <div className="mt-auto pt-2 border-t border-[#263451]/60 flex items-center justify-between text-[10px] font-mono text-[#64748B]">
                            <span>{pl.song_count} {pl.song_count === 1 ? "track" : "tracks"}</span>
                            <span>TuneX Studio</span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </TabsContent>
            )}

            {/* TAB 2: Curated & Public */}
            <TabsContent value="public" className="focus-visible:outline-none">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton key={i} className="h-64 w-full bg-[#111A32]/60 rounded-2xl border border-[#263451]" />
                  ))}
                </div>
              ) : filteredPublicPlaylists.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 rounded-3xl bg-[#0D1426]/50 border border-[#263451] text-center p-8">
                  <Compass className="size-12 text-[#8291AA] mb-3" />
                  <p className="text-xs text-[#8291AA]">No public playlists matching your search.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredPublicPlaylists.map((pl) => (
                    <Link key={pl.id} href={`/playlists/${pl.slug || pl.id}`} className="group block">
                      <div className="p-3 rounded-2xl bg-[#0E1528] border border-[#263451] hover:border-cyan-500/40 hover:bg-[#121B32] transition-all duration-300 shadow-lg flex flex-col h-full">
                        <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#111A32] mb-3">
                          {pl.cover_url ? (
                            <SafeImage
                              src={pl.cover_url}
                              alt={pl.title}
                              fill
                              unoptimized
                              className="object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="size-full grid place-items-center bg-gradient-to-br from-cyan-950/40 to-violet-950/40">
                              <Music2 className="size-12 text-[#06B6D4]/40" />
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={(e) => handlePlayPlaylist(pl.id, e)}
                            className="absolute bottom-3 right-3 size-10 rounded-full bg-[#06B6D4] text-[#080B16] grid place-items-center opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all shadow-[0_0_15px_rgba(6,182,212,0.6)] cursor-pointer"
                            aria-label={`Play ${pl.title}`}
                          >
                            <Play className="size-4 fill-current ml-0.5" />
                          </button>
                        </div>

                        <h3 className="font-bold text-sm text-[#F8FAFC] truncate group-hover:text-[#06B6D4] transition-colors">
                          {pl.title}
                        </h3>
                        <p className="text-[11px] text-[#8291AA] line-clamp-1 mt-0.5 mb-2">
                          {pl.description || "TuneX Official Playlist"}
                        </p>

                        <div className="mt-auto pt-2 border-t border-[#263451]/60 flex items-center justify-between text-[10px] font-mono text-[#64748B]">
                          <span>{songCounts[pl.id] || 0} tracks</span>
                          <span className="text-[#06B6D4]">Verified</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}
