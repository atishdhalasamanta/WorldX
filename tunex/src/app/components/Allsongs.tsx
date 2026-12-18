"use client";

import { useEffect, useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { Pause, Play, Plus, Heart, Download, RefreshCw } from "lucide-react";
import { type Song, usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { supabase } from "@/lib/supabase/client";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

const LOCAL_SONGS: Song[] = Array.from({ length: 10 }, (_, i) => ({
  id: `local-${i + 1}`,
  title: `Demo Song ${i + 1}`,
  artist: "TuneX Local",
  image: `/covers/Cover${i + 1}.png`,
  audio: `/music/Music${i + 1}.wav`,
  album: undefined,
  genre: undefined,
  duration: undefined,
  videoUrl: undefined,
  videoThumbnail: undefined,
  hasVideo: false,
  videoDuration: undefined,
  lyrics: undefined,
  lyricsType: undefined,
  hasLyrics: false,
  isVerified: false,
  plays: 0,
}));

const isLocalSong = (song: Song) => typeof song.id === "string" && song.id.startsWith("local-");

export default function Allsongs() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const { playSong: requestPlaySong } = usePlaybackAccess();
  const { isSignedIn, user } = useUser();
  const userId = user?.id;
  const { toast } = useToast();

  useEffect(() => {
    async function fetchSongs() {
      try {
        const { data, error } = await supabase
          .from("songs")
          .select("*")
          .eq("status", "active")
          .order("created_at", { ascending: false });

        if (error) throw error;

        const formattedSongs: Song[] = (data || []).map((song) => ({
          id: song.id,
          title: song.title,
          artist: song.artist,
          image: song.cover_url || "/covers/default.png",
          audio: song.audio_url || "",
          album: song.album,
          genre: song.genre,
          duration: song.duration,
          videoUrl: song.video_url,
          videoThumbnail: song.video_thumbnail || song.cover_url,
          hasVideo: Boolean(song.has_video || (song.video_url && song.video_url.trim() !== "")),
          videoDuration: song.video_duration,
          lyrics: song.lyrics,
          lyricsType: song.lyrics_type,
          hasLyrics: Boolean(song.lyrics?.trim()),
          isVerified: song.is_verified || false,
          plays: song.plays || 0,
        }));

        setSongs([...LOCAL_SONGS, ...formattedSongs]);
      } catch (error) {
        console.error("Failed to fetch songs:", error);
        setSongs(LOCAL_SONGS);
      } finally {
        setLoading(false);
      }
    }

    fetchSongs();
  }, []);

  async function handleAddToPlaylist(songId: number | string) {
    if (isLocalSong({ id: songId } as Song)) {
      toast({
        title: "Not available",
        description: "Local songs cannot be added to playlists.",
        variant: "destructive",
      });
      return;
    }

    if (!isSignedIn || !userId) {
      toast({
        title: "Sign in required",
        description: "Please sign in to add songs to your playlist.",
        variant: "destructive",
      });
      return;
    }

    try {
      const playlistsRes = await fetch("/api/playlists", { credentials: "include" });
      const playlistsJson = await playlistsRes.json().catch(() => null);
      const playlistId = playlistsJson?.data?.userPlaylists?.[0]?.id as string | undefined;

      if (!playlistId) {
        const createRes = await fetch("/api/playlists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            title: "My Playlist",
            visibility: "private",
            songIds: [String(songId)],
          }),
        });
        if (!createRes.ok) throw new Error("Failed to create playlist");
      } else {
        const addRes = await fetch(`/api/playlists/${encodeURIComponent(playlistId)}/songs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ songId: String(songId) }),
        });
        if (!addRes.ok) throw new Error("Failed to add song");
      }

      toast({
        title: "Added to playlist",
        description: "Song has been added to your playlist.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to add song to playlist",
        variant: "destructive",
      });
    }
  }

  async function handleSaveToLibrary(songId: number | string) {
    if (isLocalSong({ id: songId } as Song)) {
      toast({
        title: "Not available",
        description: "Local songs cannot be saved to library.",
        variant: "destructive",
      });
      return;
    }

    if (!isSignedIn || !userId) {
      toast({
        title: "Sign in required",
        description: "Please sign in to save songs to your library.",
        variant: "destructive",
      });
      return;
    }

    try {
      const res = await fetch("/api/user/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ songId: String(songId) }),
      });

      if (!res.ok) throw new Error("Failed to save song");

      toast({
        title: "Saved to library",
        description: "Song has been saved to your library.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to save song to library",
        variant: "destructive",
      });
    }
  }

  async function handleDownloadSong(song: Song) {
    if (isLocalSong(song)) {
      toast({
        title: "Not available",
        description: "Local songs cannot be downloaded.",
        variant: "destructive",
      });
      return;
    }

    if (!isSignedIn || !userId) {
      toast({
        title: "Sign in required",
        description: "Please sign in to download songs.",
        variant: "destructive",
      });
      return;
    }

    if (!song.audio) {
      toast({
        title: "Download failed",
        description: "Audio source not available for this song.",
        variant: "destructive",
      });
      return;
    }

    setDownloadingId(String(song.id));
    try {
      const res = await fetch(`/api/downloads/authorize?song_id=${encodeURIComponent(song.id)}&download_type=audio`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast({
          title: "Download blocked",
          description: data.error || "You have reached your download limit or are not authorized.",
          variant: "destructive",
        });
        return;
      }

      const { url, file_name } = await res.json();
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = file_name || `${song.title} - ${song.artist}.mp3`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);

      toast({ title: "Download completed", description: `${song.title} has been downloaded.` });
    } catch {
      toast({ title: "Download failed", description: "Download couldn't be completed. Please try again.", variant: "destructive" });
    } finally {
      setDownloadingId(null);
    }
  }

  if (loading) {
    return (
      <section className="fixed inset-x-0 top-20 bottom-24 overflow-y-auto bg-[#090b18] px-4 py-6 sm:px-6 lg:left-[308px] lg:px-8 scrollbar-hidden">
        <div className="mx-auto w-full max-w-[1500px]">
          <div className="mb-8">
            <div className="h-8 w-48 animate-pulse rounded-lg bg-violet-950/30" />
          </div>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[4/5] animate-pulse rounded-[26px] bg-violet-950/30" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-violet-950/30" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-violet-950/30" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (songs.length === 0) {
    return (
      <section className="fixed inset-x-0 top-20 bottom-24 overflow-y-auto bg-[#090b18] px-4 py-6 sm:px-6 lg:left-[308px] lg:px-8 scrollbar-hidden">
        <div className="mx-auto w-full max-w-[1500px]">
          <div className="mb-8">
            <p className="text-[11px] uppercase tracking-[0.35em] text-[#c4b5fd]">
              Fresh On TuneX
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#7df9ff] sm:text-4xl">
              New Releases
            </h1>
          </div>
          <div className="flex flex-col items-center justify-center py-20">
            <p className="text-violet-300/70">No songs available yet</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="
        fixed inset-x-0 top-20 bottom-24
        overflow-y-auto
        bg-[#090b18]
        px-4 py-6
        sm:px-6
        lg:left-[308px] lg:px-8
        scrollbar-hidden
      "
    >
      <div className="mx-auto w-full max-w-[1500px]">
        {/* Header */}
        <div className="mb-8">
          <p className="text-[11px] uppercase tracking-[0.35em] text-[#c4b5fd]">
            Fresh On TuneX
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#7df9ff] sm:text-4xl">
            New Releases
          </h1>
        </div>

        {/* Songs Grid */}
        <div
          className="
            grid grid-cols-2 gap-5
            sm:grid-cols-3
            lg:grid-cols-4
            2xl:grid-cols-5
          "
        >
          {songs.map((song) => {
            const isCurrentSong = !!(currentSong && String(currentSong.id) === String(song.id));
            const songIsPlaying = isCurrentSong && isPlaying;

            return (
              <article key={song.id} className="group min-w-0">
                {/* Cover */}
                <div
                  role="button"
                  tabIndex={0}
                   onClick={() => requestPlaySong(song)}
                   onKeyDown={(event) => {
                     if (event.key === "Enter" || event.key === " ") {
                       event.preventDefault();
                       requestPlaySong(song);
                     }
                   }}
                  className="
                    relative
                    aspect-[4/5]
                    cursor-pointer
                    overflow-hidden
                    rounded-[26px]
                    border
                    bg-[#0f0520]
                    outline-none
                    transition-all
                    duration-500
                    focus-visible:ring-2
                    focus-visible:ring-indigo-400
                    border-violet-500/20
                    hover:border-indigo-400/30
                  "
                >
                  <SafeImage
                    src={song.image}
                    alt={song.title}
                    fill
                     priority={false}
                    sizes="
                      (max-width: 640px) 45vw,
                      (max-width: 1024px) 30vw,
                      260px
                    "
                    className="
                      object-contain
                      p-1
                      transition-transform
                      duration-700
                      group-hover:scale-105
                    "
                  />

                  {/* Overlay */}
                  <div
                    className="
                      pointer-events-none
                      absolute inset-0
                      bg-gradient-to-t
                      from-black/80
                      via-transparent
                      to-transparent
                    "
                  />

                  {/* Now Playing */}
                  {songIsPlaying && (
                    <div
                      className="
                        pointer-events-none
                        absolute bottom-4 left-4
                        rounded-full
                        bg-black/70
                        px-3 py-1.5
                        text-[11px] font-semibold
                        text-indigo-300
                        backdrop-blur-xl
                      "
                    >
                      Now Playing
                    </div>
                  )}

                  {/* Play / Pause */}
                  <button
                    type="button"
                    aria-label={
                      songIsPlaying
                        ? `Pause ${song.title}`
                        : `Play ${song.title}`
                    }
                     onClick={(event) => {
                       event.stopPropagation();
                       requestPlaySong(song);
                     }}
                    className="
                      absolute bottom-4 right-4 z-10
                      grid size-12 place-items-center
                      rounded-2xl
                      border border-violet-500/20/20
                      bg-black/70
                      text-tx-metadata
                      shadow-xl
                      backdrop-blur-xl
                      transition-all
                      duration-300
                      hover:scale-110
                      hover:bg-indigo-500
                      active:scale-95
                      opacity-0 group-hover:opacity-100
                    "
                  >
                    {songIsPlaying ? (
                      <Pause size={21} fill="currentColor" />
                    ) : (
                      <Play
                        size={21}
                        fill="currentColor"
                        className="ml-0.5"
                      />
                    )}
                  </button>

                  {/* Action buttons */}
                  <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {isSignedIn && !isLocalSong(song) && (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToPlaylist(song.id);
                          }}
                          className="h-8 w-8 rounded-full bg-black/70 text-tx-primary hover:bg-purple-500 backdrop-blur-xl"
                        >
                          <Plus className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSaveToLibrary(song.id);
                          }}
                          className="h-8 w-8 rounded-full bg-black/70 text-tx-primary hover:bg-indigo-500 backdrop-blur-xl"
                        >
                          <Heart className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadSong(song);
                          }}
                          disabled={downloadingId === String(song.id)}
                          className="h-8 w-8 rounded-full bg-black/70 text-tx-primary hover:bg-green-500 backdrop-blur-xl disabled:opacity-50"
                        >
                          {downloadingId === String(song.id) ? (
                            <RefreshCw className="size-4 animate-spin" />
                          ) : (
                            <Download className="size-4" />
                          )}
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Song Information */}
                <button
                  type="button"
                   onClick={() => requestPlaySong(song)}
                  className="
                    mt-3 block w-full
                    rounded-xl
                    text-left
                    outline-none
                    focus-visible:ring-2
                    focus-visible:ring-indigo-400
                  "
                >
                  <h2
                    className="
                      truncate font-semibold transition-colors
                      text-sm text-[#F0B4D5] sm:text-base
                    "
                  >
                    {song.title}
                  </h2>

                  <p
                    className="
                      mt-1 truncate text-xs sm:text-sm
                      text-[#94a3b8]
                    "
                  >
                    {song.artist}
                  </p>
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
