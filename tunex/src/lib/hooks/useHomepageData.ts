"use client";

import { useEffect, useCallback, useState, useRef } from "react";
import { supabase } from "@/lib/supabase/client";
import { useHomepageStore } from "@/lib/stores/homepageStore";
import { getHomepageArtists, getHomepageData, getRecommendedArtists } from "@/app/actions/homepage";
import { useUser } from "@clerk/nextjs";
import type { Artist } from "@/app/actions/recommendations";

interface Album {
  id: string;
  name: string;
  artist_name: string;
  cover_url?: string;
  plays: number;
}

interface Playlist {
  id: string;
  title: string;
  cover_url?: string;
  followers: number;
  visibility?: string;
}

interface Song {
  id: string;
  title: string;
  artist: string;
  artist_id: string;
  album_id?: string;
  cover_url?: string;
  audio_url?: string;
  duration?: number;
  plays: number;
  has_video?: boolean;
  has_lyrics?: boolean;
  is_verified?: boolean;
  video_thumbnail?: string;
  video_url?: string;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  album?: string;
  genre?: string;
  theme_color?: string | null;
  metadata?: Record<string, unknown>;
  artists?: Array<{ id: string; name: string; slug: string }>;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: "info" | "warning" | "success" | "error" | "maintenance" | "feature";
  color: string;
  link_url?: string;
  link_text?: string;
}

export function useHomepageData() {
  const [popularArtists, setPopularArtists] = useState<Artist[]>([]);
  const [recommendedArtists, setRecommendedArtists] = useState<Artist[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [userPlaylists, setUserPlaylists] = useState<Playlist[]>([]);
  const [featuredSongs, setFeaturedSongs] = useState<Song[]>([]);
  const [trendingSongs, setTrendingSongs] = useState<Song[]>([]);
  const [recentlyAddedSongs, setRecentlyAddedSongs] = useState<Song[]>([]);
  const [allPublishedSongs, setAllPublishedSongs] = useState<Song[]>([]);
  const [featuredAlbums, setFeaturedAlbums] = useState<Album[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const hasInitialized = useRef(false);
  const { user } = useUser();

  const {
    heroBanner,
    isLoading,
    error,
    setHeroBanner,
    setLoading,
    setError,
    setLastUpdated,
  } = useHomepageStore();

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);

    let artistsData: Artist[] = [];

    try {
      artistsData = await getHomepageArtists();
      setPopularArtists(artistsData);
    } catch (err) {
      console.error("Failed to fetch homepage artists:", err);
      // Don't set error for individual component failures
      setPopularArtists([]);
    }

    try {
      const recsData = await getRecommendedArtists(user?.id || null, 12, artistsData.map((a) => a.id));
      setRecommendedArtists(recsData);
    } catch (err) {
      console.error("Failed to fetch recommended artists:", err);
      // Fallback to popular artists if recommendations fail
      setRecommendedArtists(artistsData);
    }

    try {
      const homepageData = await getHomepageData();
      setPlaylists(homepageData.featuredPlaylists as unknown as Playlist[]);
      setFeaturedSongs(homepageData.featuredSongs as unknown as Song[]);
      setTrendingSongs(homepageData.trendingSongs as unknown as Song[]);
      setRecentlyAddedSongs((homepageData.recentlyAddedSongs || []) as unknown as Song[]);
      setAllPublishedSongs(homepageData.allPublishedSongs as unknown as Song[]);
      setFeaturedAlbums(homepageData.featuredAlbums as unknown as Album[]);
      setAnnouncements(homepageData.announcements as unknown as Announcement[]);
    } catch (err) {
      console.error("Failed to fetch homepage playlists/songs:", err);
      setPlaylists([]);
      setFeaturedSongs([]);
      setTrendingSongs([]);
      setRecentlyAddedSongs([]);
      setAllPublishedSongs([]);
      setFeaturedAlbums([]);
      setAnnouncements([]);
    }

    try {
      if (user) {
        const { data: userPlaylistsData } = await supabase
          .from("playlists")
          .select("*")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false });

        setUserPlaylists(userPlaylistsData || []);
      }
    } catch (err) {
      console.error("Failed to fetch user playlists:", err);
      setUserPlaylists([]);
    }

    try {
      const { data: sectionsData, error: sectionsError } = await supabase
        .from("homepage_sections")
        .select("*")
        .eq("status", "active")
        .order("priority", { ascending: true });

      if (sectionsError) {
        console.error("Failed to fetch homepage sections:", sectionsError);
        setHeroBanner([]);
      } else {
        setHeroBanner(sectionsData || []);
      }

      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error("Failed to fetch homepage data:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch homepage data");
      setHeroBanner([]);
    } finally {
      setLoading(false);
    }
  }, [
    setHeroBanner,
    setLoading,
    setError,
    setLastUpdated,
    user,
  ]);

  useEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true;
      fetchAll();
    }

    const channel = supabase
      .channel("homepage-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "artists" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "homepage_sections" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "playlists" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "songs" }, fetchAll)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAll]);

  return {
    heroBanner,
    popularArtists,
    recommendedArtists,
    playlists,
    userPlaylists,
    featuredSongs,
    trendingSongs,
    recentlyAddedSongs,
    allPublishedSongs,
    featuredAlbums,
    announcements,
    isLoading,
    error,
    refetch: fetchAll,
  };
}
