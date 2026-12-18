"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { getPopularArtistsForHomepage } from "./recommendations";
import { getAuthenticatedPlaybackUserId, redactSongMediaForGuest } from "@/lib/playback/server-auth";

interface SongRow {
  id: string;
}

interface SongArtistRow {
  song_id: string;
  position: number;
  artists: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
}

interface ArtistInfo {
  id: string;
  name: string;
  slug: string;
}

interface HomepageDataReturn {
  banners: Array<Record<string, unknown>>;
  featuredSongs: Array<Record<string, unknown> & { artists: ArtistInfo[]; artist: string }>;
  trendingSongs: Array<Record<string, unknown> & { artists: ArtistInfo[]; artist: string }>;
  recentlyAddedSongs: Array<Record<string, unknown> & { artists: ArtistInfo[]; artist: string }>;
  featuredArtists: Array<Record<string, unknown>>;
  featuredAlbums: Array<Record<string, unknown>>;
  featuredPlaylists: Array<Record<string, unknown>>;
  genres: Array<Record<string, unknown>>;
  announcements: Array<Record<string, unknown>>;
  allPublishedSongs: Array<Record<string, unknown> & { artists: ArtistInfo[]; artist: string }>;
}

export async function getHomepageData(): Promise<HomepageDataReturn> {
  try {
    const [
      activeBanners,
      featuredSongsResult,
      trendingSongsResult,
      featuredArtists,
      featuredAlbums,
      featuredPlaylists,
      activeGenres,
      activeAnnouncements,
      allPublishedSongsResult,
      recentlyAddedSongsResult,
    ] = await Promise.all([
      supabaseAdmin
        .from("banners")
        .select("*")
        .eq("status", "active")
        .eq("position", "hero")
        .order("priority", { ascending: false })
        .limit(5),

      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .eq("is_featured", true)
        .is("deleted_at", null)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(10),

      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .eq("is_trending", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(10),

      supabaseAdmin
        .from("artists")
        .select("*")
        .eq("published", true)
        .eq("is_featured", true)
        .is("deleted_at", null)
        .order("followers", { ascending: false })
        .limit(10),

      supabaseAdmin
        .from("albums")
        .select("*")
        .eq("published", true)
        .eq("is_featured", true)
        .is("deleted_at", null)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(10),

      supabaseAdmin
        .from("playlists")
        .select("*")
        .eq("visibility", "public")
        .is("deleted_at", null)
        .order("is_featured", { ascending: false })
        .order("followers", { ascending: false })
        .limit(10),

      supabaseAdmin
        .from("genres")
        .select("*")
        .eq("status", "active")
        .order("priority", { ascending: true })
        .limit(12),

      supabaseAdmin
        .from("announcements")
        .select("*")
        .eq("status", "active")
        .order("priority", { ascending: false })
        .limit(3),

      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(20),

      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    // Fetch artist associations for songs
    const featuredSongIds = (featuredSongsResult.data || []).map((s: SongRow) => s.id);
    const trendingSongIds = (trendingSongsResult.data || []).map((s: SongRow) => s.id);
    const allSongIds = (allPublishedSongsResult.data || []).map((s: SongRow) => s.id);
    const recentSongIds = (recentlyAddedSongsResult.data || []).map((s: SongRow) => s.id);
    
    const [featuredArtistsData, trendingArtistsData, allArtistsData, recentArtistsData] = await Promise.all([
      featuredSongIds.length > 0 ? supabaseAdmin
        .from("song_artists")
        .select(`
          song_id,
          position,
          artists!inner (id, name, slug)
        `)
        .in("song_id", featuredSongIds)
        .order("position", { ascending: true }) : Promise.resolve({ data: null }),
      
      trendingSongIds.length > 0 ? supabaseAdmin
        .from("song_artists")
        .select(`
          song_id,
          position,
          artists!inner (id, name, slug)
        `)
        .in("song_id", trendingSongIds)
        .order("position", { ascending: true }) : Promise.resolve({ data: null }),
      
      allSongIds.length > 0 ? supabaseAdmin
        .from("song_artists")
        .select(`
          song_id,
          position,
          artists!inner (id, name, slug)
        `)
        .in("song_id", allSongIds)
        .order("position", { ascending: true }) : Promise.resolve({ data: null }),

      recentSongIds.length > 0 ? supabaseAdmin
        .from("song_artists")
        .select(`
          song_id,
          position,
          artists!inner (id, name, slug)
        `)
        .in("song_id", recentSongIds)
        .order("position", { ascending: true }) : Promise.resolve({ data: null }),
    ]);

    const authenticatedUserId = await getAuthenticatedPlaybackUserId();

    const transformSongs = (songs: SongRow[], artistsData: SongArtistRow[] | null) => {
      const artistsBySong = new Map<string, ArtistInfo[]>();
      if (artistsData) {
        artistsData.forEach((sa) => {
          if (!artistsBySong.has(sa.song_id)) {
            artistsBySong.set(sa.song_id, []);
          }
          const artistList = Array.isArray(sa.artists) ? sa.artists : [sa.artists].filter(Boolean);
          for (const artist of artistList) {
            if (artist && artist.id && artist.name) {
              artistsBySong.get(sa.song_id)!.push(artist);
            }
          }
        });
      }

      return songs.map((song) => {
        const enriched = {
          ...song,
          artists: artistsBySong.get(song.id) || [],
          artist: artistsBySong.get(song.id)?.map((a) => a.name).join(", ") || (song as { artist?: string }).artist || "Unknown Artist",
        };
        return authenticatedUserId
          ? enriched
          : redactSongMediaForGuest(enriched);
      });
    };

    return {
      banners: activeBanners.data || [],
      featuredSongs: transformSongs(featuredSongsResult.data || [], featuredArtistsData.data),
      trendingSongs: transformSongs(trendingSongsResult.data || [], trendingArtistsData.data),
      recentlyAddedSongs: transformSongs(recentlyAddedSongsResult.data || [], recentArtistsData.data),
      featuredArtists: featuredArtists.data || [],
      featuredAlbums: featuredAlbums.data || [],
      featuredPlaylists: featuredPlaylists.data || [],
      genres: activeGenres.data || [],
      announcements: activeAnnouncements.data || [],
      allPublishedSongs: transformSongs(allPublishedSongsResult.data || [], allArtistsData.data),
    };
  } catch (error) {
    console.error("Failed to fetch homepage data:", error);
    return {
      banners: [],
      featuredSongs: [],
      trendingSongs: [],
      recentlyAddedSongs: [],
      featuredArtists: [],
      featuredAlbums: [],
      featuredPlaylists: [],
      genres: [],
      announcements: [],
      allPublishedSongs: [],
    };
  }
}

export async function getHomepageArtists() {
  try {
    return await getPopularArtistsForHomepage(12);
  } catch (error) {
    console.error("getHomepageArtists failed:", error);
    throw error;
  }
}

export async function getRecommendedArtists(userId: string | null, limit = 12, excludeArtistIds: string[] = []) {
  try {
    const { getRecommendedArtists: getRecs } = await import("./recommendations");
    return await getRecs(userId, limit, excludeArtistIds);
  } catch (error) {
    console.error("getRecommendedArtists failed:", error);
    return getPopularArtistsForHomepage(limit);
  }
}

export async function getNewReleases(limit = 10) {
  try {
    const { data: songs, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    const songIds = (songs || []).map((s: SongRow) => s.id);
    const { data: artistsData } = songIds.length > 0 ? await supabaseAdmin
      .from("song_artists")
      .select(`
        song_id,
        position,
        artists!inner (id, name, slug)
      `)
      .in("song_id", songIds)
      .order("position", { ascending: true }) : { data: null };

    const artistsBySong = new Map<string, ArtistInfo[]>();
    if (artistsData) {
      artistsData.forEach((sa: SongArtistRow) => {
        if (!artistsBySong.has(sa.song_id)) {
          artistsBySong.set(sa.song_id, []);
        }
        const artistList = Array.isArray(sa.artists) ? sa.artists : [sa.artists].filter(Boolean);
        for (const artist of artistList) {
          if (artist && artist.id && artist.name) {
            artistsBySong.get(sa.song_id)!.push(artist);
          }
        }
      });
    }

    return (songs || []).map((song: SongRow) => ({
      ...song,
      artists: artistsBySong.get(song.id) || [],
      artist: artistsBySong.get(song.id)?.map((a) => a.name).join(", ") || (song as { artist?: string }).artist || 'Unknown Artist'
    }));
  } catch (error) {
    console.error("Failed to fetch new releases:", error);
    return [];
  }
}

export async function getTopSongs(limit = 10) {
  try {
    const { data: songs, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .order("plays", { ascending: false })
      .limit(limit);

    if (error) throw error;

    const songIds = (songs || []).map((s: SongRow) => s.id);
    const { data: artistsData } = songIds.length > 0 ? await supabaseAdmin
      .from("song_artists")
      .select(`
        song_id,
        position,
        artists!inner (id, name, slug)
      `)
      .in("song_id", songIds)
      .order("position", { ascending: true }) : { data: null };

    const artistsBySong = new Map<string, ArtistInfo[]>();
    if (artistsData) {
      artistsData.forEach((sa: SongArtistRow) => {
        if (!artistsBySong.has(sa.song_id)) {
          artistsBySong.set(sa.song_id, []);
        }
        const artistList = Array.isArray(sa.artists) ? sa.artists : [sa.artists].filter(Boolean);
        for (const artist of artistList) {
          if (artist && artist.id && artist.name) {
            artistsBySong.get(sa.song_id)!.push(artist);
          }
        }
      });
    }

    return (songs || []).map((song: SongRow) => ({
      ...song,
      artists: artistsBySong.get(song.id) || [],
      artist: artistsBySong.get(song.id)?.map((a) => a.name).join(", ") || (song as { artist?: string }).artist || 'Unknown Artist'
    }));
  } catch (error) {
    console.error("Failed to fetch top songs:", error);
    return [];
  }
}

export async function getRecommendedSongs(limit = 10) {
  try {
    const { data: songs, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .eq("is_recommended", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    const songIds = (songs || []).map((s: SongRow) => s.id);
    const { data: artistsData } = songIds.length > 0 ? await supabaseAdmin
      .from("song_artists")
      .select(`
        song_id,
        position,
        artists!inner (id, name, slug)
      `)
      .in("song_id", songIds)
      .order("position", { ascending: true }) : { data: null };

    const artistsBySong = new Map<string, ArtistInfo[]>();
    if (artistsData) {
      artistsData.forEach((sa: SongArtistRow) => {
        if (!artistsBySong.has(sa.song_id)) {
          artistsBySong.set(sa.song_id, []);
        }
        const artistList = Array.isArray(sa.artists) ? sa.artists : [sa.artists].filter(Boolean);
        for (const artist of artistList) {
          if (artist && artist.id && artist.name) {
            artistsBySong.get(sa.song_id)!.push(artist);
          }
        }
      });
    }

    return (songs || []).map((song: SongRow) => ({
      ...song,
      artists: artistsBySong.get(song.id) || [],
      artist: artistsBySong.get(song.id)?.map((a) => a.name).join(", ") || (song as { artist?: string }).artist || 'Unknown Artist'
    }));
  } catch (error) {
    console.error("Failed to fetch recommended songs:", error);
    return [];
  }
}
