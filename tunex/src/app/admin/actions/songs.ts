"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";
import {
  deleteFile,
  uploadAudioFile,
  uploadCoverFile,
  uploadVideoFile,
  getAudioDuration,
} from "@/lib/songs/storage.server";
import {
  validateAudioFile,
  validateImageFile,
  validateVideoFile,
} from "@/lib/songs/storage";
import { parseBuffer } from "music-metadata";
import {
  getSongArtists,
  syncSongArtists,
} from "@/lib/songs/repository";
import { resolveAndLinkSongArtists } from "@/lib/artists/auto-detect";
import { resolveSongCoverUrl } from "@/lib/songs/cover-utils";

export type Song = {
  id: string;
  title: string;
  subtitle?: string;
  artist: string;
  artist_id?: string;
  artist_ids?: string[];
  featured_artists?: string | null;
  composer?: string | null;
  lyricist?: string | null;
  producer?: string | null;
  artists?: Array<{
    id: string;
    name: string;
    slug: string;
    photo_url?: string;
  }>;
  album?: string;
  album_id?: string;
  movie_id?: string | null;
  movie_name?: string | null;
  genre: string;
  language?: string;
  mood?: string;
  tags?: string[];
  duration?: number;
  audio_url?: string | null;
  audio_storage_path?: string | null;
  audio_public_id?: string | null;
  video_url?: string | null;
  video_storage_path?: string | null;
  video_public_id?: string | null;
  video_source_type?: "upload" | "youtube";
  youtube_video_id?: string | null;
  has_video?: boolean;
  video_thumbnail?: string | null;
  video_duration?: number;
  thumbnail?: string | null;
  thumbnail_url?: string | null;
  thumbnail_storage_path?: string | null;
  thumbnail_public_id?: string | null;
  image_url?: string | null;
  cover_url?: string | null;
  cover_storage_path?: string | null;
  cover_public_id?: string | null;
  movies?: {
    id: string;
    name: string;
    poster_url?: string | null;
    banner_url?: string | null;
    backdrop_url?: string | null;
  } | null;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  status: "active" | "inactive" | "draft" | "pending" | "approved" | "rejected";
  featured: boolean;
  is_featured: boolean;
  is_trending: boolean;
  is_recommended: boolean;
  published: boolean;
  visibility: "public" | "private" | "unlisted";
  display_order: number;
  published_at?: string;
  deleted_at?: string;
  plays: number;
  likes: number;
  release_date?: string;
  metadata?: Record<string, unknown>;
  explicit?: boolean;
  theme_color?: string;
  custom_theme?: Record<string, unknown> | null;
  description?: string;
  external_url?: string | null;
  promotional_artwork_url?: string | null;
  created_at: string;
  updated_at: string;
};

export type CreateSongJsonPayload = {
  title: string;
  artist: string;
  artist_id?: string | null;
  artist_ids?: string[];
  manual_artists?: string[];
  featured_artists?: string | null;
  composer?: string | null;
  producer?: string | null;
  lyricist?: string | null;
  subtitle?: string | null;
  album?: string | null;
  genre: string;
  language: string;
  mood?: string | null;
  lyrics?: string | null;
  lyrics_type?: "plain" | "lrc";
  description?: string | null;
  releaseDate?: string | null;
  status?:
    "active" | "inactive" | "draft" | "pending" | "approved" | "rejected";
  visibility?: "public" | "private" | "unlisted";
  explicit?: boolean;
  featured?: boolean;
  is_trending?: boolean;
  is_recommended?: boolean;
  duration?: number | null;
  audio_url?: string | null;
  cover_url?: string | null;
  audio_public_id?: string | null;
  cover_public_id?: string | null;
  video_url?: string | null;
  video_public_id?: string | null;
  video_source_type?: "upload" | "youtube";
  youtube_video_id?: string | null;
  external_url?: string | null;
  promotional_artwork_url?: string | null;
  custom_theme?: Record<string, unknown> | null;
  cleanup_public_ids?: string[];
};

export type SongVideoSource = {
  id: string;
  song_id: string;
  quality: string;
  video_url: string;
  cloudinary_public_id?: string | null;
  format?: string | null;
  width?: number | null;
  height?: number | null;
  bitrate?: number | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type SongFilters = {
  search?: string;
  genre?: string;
  language?: string;
  status?: string;
  featured?: boolean;
  artist?: string;
  album?: string;
};

export type SongPagination = {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

export async function getSongs(
  filters: SongFilters = {},
  pagination: SongPagination = { page: 1, pageSize: 20 },
) {
  try {
    console.log(
      "[ADMIN SONGS] Fetch started with filters:",
      JSON.stringify(filters),
      "pagination:",
      JSON.stringify(pagination),
    );
    let query = supabaseAdmin
      .from("songs")
      .select("*, movies!left(id, name, poster_url, banner_url, backdrop_url)", {
        count: "exact",
      });

    if (filters.search) {
      query = query.or(
        `title.ilike.%${filters.search}%,artist.ilike.%${filters.search}%,lyrics.ilike.%${filters.search}%`,
      );
    }

    if (filters.genre) {
      query = query.eq("genre", filters.genre);
    }

    if (filters.language) {
      query = query.eq("language", filters.language);
    }

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.featured !== undefined) {
      query = query.eq("featured", filters.featured);
    }

    if (filters.artist) {
      query = query.ilike("artist", `%${filters.artist}%`);
    }

    if (filters.album) {
      query = query.ilike("album", `%${filters.album}%`);
    }

    const sortBy = pagination.sortBy || "created_at";
    const sortOrder = pagination.sortOrder || "desc";
    query = query.order(sortBy, { ascending: sortOrder === "asc" });

    const from = (pagination.page - 1) * pagination.pageSize;
    const to = from + pagination.pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) throw error;

    const songs = (data || []) as Song[];

    if (songs.length > 0) {
      const songIds = songs.map((s) => s.id);
      const { data: associations } = await supabaseAdmin
        .from("song_artists")
        .select(
          `
          song_id,
          artist_id,
          position,
          created_at,
          artists!left (
            id,
            name,
            slug,
            photo_url
          )
        `,
        )
        .in("song_id", songIds)
        .order("position", { ascending: true });

      const associationsBySong = new Map<
        string,
        Array<{
          song_id: string;
          artist_id: string;
          artists: Array<{
            id: string;
            name: string;
            slug: string;
            photo_url?: string;
          }> | null;
        }>
      >();

      (associations || []).forEach(
        (a: {
          song_id: string;
          artist_id: string;
          artists: Array<{
            id: string;
            name: string;
            slug: string;
            photo_url?: string;
          }> | null;
        }) => {
          const songId = a.song_id;
          if (!associationsBySong.has(songId)) {
            associationsBySong.set(songId, []);
          }
          associationsBySong.get(songId)!.push(a);
        },
      );

      console.log("[ADMIN SONGS] Songs fetched:", songs.length, "total count:", count);
      console.log(
        "[ADMIN SONGS] Song artists fetched:",
        (associations || []).length,
      );

      return {
        songs: songs.map((song) => {
          const songAssociations = associationsBySong.get(song.id) || [];
          const resolvedArtists = songAssociations
            .flatMap((a) => a.artists ?? [])
            .filter(Boolean);
          const artistIds = songAssociations
            .map((a) => a.artist_id)
            .filter(Boolean);

          const movieObj = (song as Record<string, unknown>).movies as {
            id: string;
            name: string;
            poster_url?: string | null;
            banner_url?: string | null;
            backdrop_url?: string | null;
          } | null;

          const resolvedCover =
            resolveSongCoverUrl(song) ||
            movieObj?.poster_url ||
            movieObj?.backdrop_url ||
            null;
          const movieName = song.movie_name || movieObj?.name || null;

          return {
            ...song,
            cover_url: song.cover_url || resolvedCover,
            image_url: song.image_url || resolvedCover,
            thumbnail_url:
              ((song as Record<string, unknown>).thumbnail_url as string | null) ||
              song.thumbnail ||
              resolvedCover,
            thumbnail: song.thumbnail || resolvedCover,
            movie_name: movieName,
            artist_ids:
              artistIds.length > 0
                ? artistIds
                : song.artist_id
                  ? [song.artist_id]
                  : [],
            artists: resolvedArtists,
          };
        }),
        total: count || 0,
        page: pagination.page,
        pageSize: pagination.pageSize,
        totalPages: Math.ceil((count || 0) / pagination.pageSize),
      };
    }

    return {
      songs: [],
      total: count || 0,
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalPages: Math.ceil((count || 0) / pagination.pageSize),
    };
  } catch (error) {
    console.error("Failed to fetch songs:", error);
    throw error;
  }
}

export async function getSongById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("*, movies!left(id, name, poster_url, banner_url, backdrop_url)")
      .eq("id", id)
      .single();

    if (error) throw error;

    const songArtists = await getSongArtists(id);
    const movieObj = (data as Record<string, unknown>).movies as {
      id: string;
      name: string;
      poster_url?: string | null;
      banner_url?: string | null;
      backdrop_url?: string | null;
    } | null;

    const resolvedCover =
      resolveSongCoverUrl(data) ||
      movieObj?.poster_url ||
      movieObj?.backdrop_url ||
      null;
    const movieName = data.movie_name || movieObj?.name || null;

    return {
      ...(data as Song),
      cover_url: data.cover_url || resolvedCover,
      image_url: data.image_url || resolvedCover,
      thumbnail_url:
        ((data as Record<string, unknown>).thumbnail_url as string | null) ||
        data.thumbnail ||
        resolvedCover,
      thumbnail: data.thumbnail || resolvedCover,
      movie_name: movieName,
      artist_ids: songArtists.map((a) => a.artist_id),
      artists: songArtists
        .map((a) => (Array.isArray(a.artists) ? a.artists[0] : (a.artists as unknown as NonNullable<Song["artists"]>[number])))
        .filter(Boolean),
    } as Song;
  } catch (error) {
    console.error("Failed to fetch song:", error);
    throw error;
  }
}

export async function createSong(song: Partial<Song> & { manual_artists?: string[] }) {
  try {
    const admin = await getServerAdmin();
    const detection = await resolveAndLinkSongArtists({
      artist: song.artist,
      artist_id: song.artist_id,
      artist_ids: song.artist_ids,
      manual_artists: song.manual_artists,
      featured_artists: song.featured_artists,
      composer: song.composer,
      producer: song.producer || (song.metadata?.producer as string | undefined),
      lyricist: song.lyricist,
      source: "song_upload",
      adminId: admin?.id || null,
      enrichInBackground: true,
    });

    const allArtistIds = detection.artistIds;

    if (allArtistIds.length === 0) {
      throw new Error("At least one artist is required");
    }

    const primaryArtistId = detection.primaryArtistId || allArtistIds[0];

    if (!song.audio_url) {
      throw new Error("audio_url is required");
    }

    const { data, error } = await supabaseAdmin
      .from("songs")
      .insert({
        title: song.title,
        artist: song.artist || detection.primaryArtistName || "Unknown Artist",
        artist_id: primaryArtistId,
        featured_artists: song.featured_artists || null,
        composer: song.composer || null,
        lyricist: song.lyricist || null,
        album: song.album,
        album_id: song.album_id,
        movie_id: null,
        genre: song.genre,
        language: song.language,
        mood: song.mood,
        tags: song.tags || [],
        duration:
          song.duration !== undefined
            ? Math.round(Number(song.duration))
            : undefined,
        audio_url: song.audio_url ?? "",
        audio_storage_path: song.audio_storage_path,
        video_url: song.video_url,
        video_storage_path: song.video_storage_path,
        thumbnail: song.thumbnail,
        thumbnail_storage_path: song.thumbnail_storage_path,
        cover_url: song.cover_url,
        cover_storage_path: song.cover_storage_path,
        cover_public_id: song.cover_public_id || null,
        audio_public_id: song.audio_public_id || null,
        video_public_id: song.video_public_id || null,
        video_thumbnail: song.video_thumbnail || null,
        has_video: song.has_video ?? false,
        video_duration: song.video_duration,
        video_source_type: song.video_source_type || "upload",
        youtube_video_id: song.youtube_video_id || null,
        lyrics: song.lyrics,
        description: song.description,
        release_date: song.release_date,
        explicit: song.explicit ?? false,
        featured: song.featured || false,
        is_featured: song.is_featured || false,
        is_trending: song.is_trending || false,
        is_recommended: song.is_recommended || false,
        published: song.published !== false,
        visibility: song.visibility || "public",
        display_order: song.display_order || 0,
        published_at: song.published_at,
        deleted_at: song.deleted_at,
        plays: 0,
        likes: 0,
        metadata: song.metadata || {},
        theme_color: song.theme_color || "rose",
        custom_theme: song.custom_theme || {},
        external_url: song.external_url || null,
        promotional_artwork_url: song.promotional_artwork_url || null,
      })
      .select()
      .single();

    if (error) throw error;

    const roleMap = new Map(
      detection.links.map((l) => [l.artist_id, { role: l.role, roles: l.roles }]),
    );
    const syncResult = await syncSongArtists(
      data.id,
      allArtistIds,
      primaryArtistId,
      roleMap,
    );
    if (syncResult.error) {
      console.error(
        "[songs] Failed to sync artists for new song:",
        syncResult.error,
      );
    }

    const songArtistsResult = await getSongArtists(data.id);

    const artistSlugs: string[] = [];
    const { data: artistSlugsData } = await supabaseAdmin
      .from("artists")
      .select("slug, id")
      .in("id", allArtistIds);

    for (const a of artistSlugsData || []) {
      if (a.slug) artistSlugs.push(`/artists/${a.slug}`);
    }

    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "song_created",
        description: `Song created: ${song.title}`,
        metadata: {
          song_id: data.id,
          title: song.title,
          artist: song.artist,
          auto_created_artists: detection.createdArtists.map((a) => a.name),
          matched_artists: detection.matchedArtists.map((a) => a.name),
        },
      });
    }

    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");
    for (const slug of artistSlugs) {
      revalidatePath(slug);
    }

    return {
      ...(data as Song),
      artist_ids: songArtistsResult.map((a) => a.artist_id),
      artists: songArtistsResult
        .map((a) => (Array.isArray(a.artists) ? a.artists[0] : (a.artists as unknown as NonNullable<Song["artists"]>[number])))
        .filter(Boolean),
    } as Song;
  } catch (error) {
    console.error("Failed to create song:", error);
    throw error;
  }
}

export async function createSongWithFormData(
  input: FormData | CreateSongJsonPayload,
  draftId?: string | null,
) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }
    const userId = admin.id;

    let title: string;
    let artist: string;
    let artist_id: string | null;
    let artistIdsRaw: string | null;
    let manualArtistsRaw: string | null;
    let featuredArtistsInput: string | null = null;
    let composerInput: string | null = null;
    let producerInput: string | null = null;
    let lyricistInput: string | null = null;
    let album: string | null;
    let subtitle: string | null;
    let genre: string;
    let language: string | null;
    let durationRaw: string | null = null;
    let duration: number | null;
    let lyrics: string | null;
    let description: string | null;
    let releaseDate: string | null;
    let status: string;
    let visibility: string;
    let featured: boolean;
    let explicit: boolean;
    let isTrending: boolean;
    let isRecommended: boolean;
    let externalUrl: string | null;
    let promotionalArtworkUrl: string | null;
    let customTheme: Record<string, unknown>;
    let audioRaw: File | null = null;
    let coverRaw: File | null = null;
    let videoRaw: File | null = null;
    let audioUrlInput: string | null = null;
    let coverUrlInput: string | null = null;
    let videoUrlInput: string | null = null;
    let videoSourceType: string | null = null;
    let youtubeVideoId: string | null = null;

    if (input instanceof FormData) {
      const formData = input;
      title = (formData.get("title") as string)?.trim() || "";
      artist = (formData.get("artist") as string)?.trim() || "";
      artist_id = (formData.get("artist_id") as string)?.trim() || null;
      artistIdsRaw = formData.get("artist_ids") as string | null;
      manualArtistsRaw = formData.get("manual_artists") as string | null;
      featuredArtistsInput = (formData.get("featured_artists") as string | null)?.trim() || null;
      composerInput = (formData.get("composer") as string | null)?.trim() || null;
      producerInput = (formData.get("producer") as string | null)?.trim() || null;
      lyricistInput = (formData.get("lyricist") as string | null)?.trim() || null;
      album = (formData.get("album") as string)?.trim() || null;
      subtitle = (formData.get("subtitle") as string)?.trim() || null;
      genre = (formData.get("genre") as string)?.trim() || "";
      language = (formData.get("language") as string)?.trim() || null;
      durationRaw = formData.get("duration") as string | null;
      duration = durationRaw ? parseInt(durationRaw, 10) : null;
      lyrics = (formData.get("lyrics") as string)?.trim() || null;
      description = (formData.get("description") as string)?.trim() || null;
      releaseDate = (formData.get("releaseDate") as string)?.trim() || null;
      status = (formData.get("status") as string) || "active";
      visibility = (formData.get("visibility") as string) || "public";
      featured = formData.get("featured") === "true";
      explicit = formData.get("explicit") === "true";
      isTrending = formData.get("is_trending") === "true";
      isRecommended = formData.get("is_recommended") === "true";
      externalUrl =
        (formData.get("external_url") as string | null)?.trim() || null;
      promotionalArtworkUrl =
        (formData.get("promotional_artwork_url") as string | null)?.trim() ||
        null;
      const customThemeRaw = formData.get("custom_theme") as string | null;
      customTheme = {};
      if (customThemeRaw) {
        try {
          customTheme = JSON.parse(customThemeRaw);
        } catch {
          customTheme = {};
        }
      }

      audioRaw = formData.get("audioFile") as File | null;
      coverRaw = formData.get("coverFile") as File | null;
      videoRaw = formData.get("videoFile") as File | null;
      audioUrlInput =
        (formData.get("audioUrl") as string | null)?.trim() || null;
      coverUrlInput =
        (formData.get("coverUrl") as string | null)?.trim() || null;
      videoUrlInput =
        (formData.get("videoUrl") as string | null)?.trim() || null;
      videoSourceType =
        (formData.get("video_source_type") as string | null)?.trim() || null;
      youtubeVideoId =
        (formData.get("youtube_video_id") as string | null)?.trim() || null;
    } else {
      const json = input;
      title = json.title.trim();
      artist = json.artist.trim();
      artist_id = json.artist_id ?? null;
      artistIdsRaw = json.artist_ids?.length
        ? JSON.stringify(json.artist_ids)
        : null;
      manualArtistsRaw = json.manual_artists?.length
        ? JSON.stringify(json.manual_artists)
        : null;
      featuredArtistsInput = json.featured_artists?.trim() || null;
      composerInput = json.composer?.trim() || null;
      producerInput = json.producer?.trim() || null;
      lyricistInput = json.lyricist?.trim() || null;
      album = json.album ?? null;
      subtitle = json.subtitle ?? null;
      genre = json.genre.trim();
      language = json.language?.trim() || null;
      duration = json.duration ?? null;
      lyrics = json.lyrics ?? null;
      description = json.description ?? null;
      releaseDate = json.releaseDate ?? null;
      status = json.status || "active";
      visibility = json.visibility || "public";
      featured = json.featured ?? false;
      explicit = json.explicit ?? false;
      isTrending = json.is_trending ?? false;
      isRecommended = json.is_recommended ?? false;
      externalUrl = json.external_url ?? null;
      promotionalArtworkUrl = json.promotional_artwork_url ?? null;
      customTheme = json.custom_theme || {};
      audioUrlInput = json.audio_url ?? null;
      coverUrlInput = json.cover_url ?? null;
      videoUrlInput = json.video_url ?? null;
      videoSourceType = json.video_source_type || null;
      youtubeVideoId = json.youtube_video_id ?? null;
    }

    if (!title) {
      return { success: false, error: "Song title is required" };
    }

    if (!artist && !artistIdsRaw && !manualArtistsRaw && !featuredArtistsInput) {
      return { success: false, error: "Artist is required" };
    }

    if (!genre) {
      return { success: false, error: "Genre is required" };
    }

    let artistIds: string[] = [];
    try {
      artistIds = artistIdsRaw ? JSON.parse(artistIdsRaw) : [];
    } catch {
      artistIds = [];
    }

    let manualNames: string[] = [];
    try {
      const parsedManual = manualArtistsRaw ? JSON.parse(manualArtistsRaw) : [];
      manualNames = Array.isArray(parsedManual) ? parsedManual.map(String) : [];
    } catch {
      manualNames = [];
    }

    const detection = await resolveAndLinkSongArtists({
      artist,
      artist_id,
      artist_ids: artistIds,
      manual_artists: manualNames,
      featured_artists: featuredArtistsInput,
      composer: composerInput,
      producer: producerInput,
      lyricist: lyricistInput,
      source: "song_upload",
      adminId: userId,
      enrichInBackground: true,
    });

    const combinedArtistIds = detection.artistIds;

    if (combinedArtistIds.length === 0) {
      return { success: false, error: "At least one artist is required" };
    }

    const isDraft = status === "draft";
    const hasAudioFile = audioRaw && audioRaw.size > 0;
    const hasAudioUrl = audioUrlInput != null && audioUrlInput.length > 0;
    const hasAudio = hasAudioFile || hasAudioUrl;
    const hasCover =
      (coverRaw && coverRaw.size > 0) ||
      (coverUrlInput != null && coverUrlInput.length > 0);

    if (!hasAudio) {
      return {
        success: false,
        error: "Audio file or audio URL is required.",
      };
    }

    if (!isDraft && !hasCover) {
      return {
        success: false,
        error: "Cover image or cover URL is required for publishing",
      };
    }

    let coverPublicId: string | undefined;
    let audioPublicId: string | undefined;
    let videoPublicId: string | undefined;
    let coverUrl: string | undefined;
    let audioUrl: string | undefined;
    let videoUrl: string | undefined;

    if (audioRaw && audioRaw.size > 0) {
      const validation = validateAudioFile(audioRaw);
      if (validation) return { success: false, error: validation };
      const uploadResult = await uploadAudioFile(audioRaw, userId);
      if (uploadResult.error) {
        if (coverPublicId)
          await deleteFile("songs", coverPublicId).catch(() => {});
        const err = uploadResult.error.toLowerCase().includes("upload failed")
          ? uploadResult.error
          : `Audio upload failed: ${uploadResult.error}`;
        return {
          success: false,
          error: err,
        };
      }
      audioPublicId = uploadResult.publicId || undefined;
      audioUrl = uploadResult.url || undefined;
    } else if (audioUrlInput) {
      try {
        const url = new URL(audioUrlInput);
        if (!["http:", "https:"].includes(url.protocol)) {
          throw new Error("Invalid protocol");
        }
        audioUrl = audioUrlInput;
      } catch {
        return {
          success: false,
          error: "Please provide a valid audio URL.",
        };
      }
    }

    if (coverRaw && coverRaw.size > 0) {
      const validation = validateImageFile(coverRaw);
      if (validation) return { success: false, error: validation };
      const uploadResult = await uploadCoverFile(coverRaw, userId);
      if (uploadResult.error) {
        if (audioPublicId)
          await deleteFile("songs", audioPublicId).catch(() => {});
        return {
          success: false,
          error: `Cover upload failed: ${uploadResult.error}`,
        };
      }
      coverPublicId = uploadResult.publicId || undefined;
      coverUrl = uploadResult.url || undefined;
    } else if (coverUrlInput) {
      coverUrl = coverUrlInput;
    }

    if (videoRaw && videoRaw.size > 0) {
      const validation = validateVideoFile(videoRaw);
      if (validation) {
        if (audioPublicId)
          await deleteFile("songs", audioPublicId).catch(() => {});
        if (coverPublicId)
          await deleteFile("songs", coverPublicId).catch(() => {});
        return { success: false, error: validation };
      }
      const uploadResult = await uploadVideoFile(videoRaw, userId);
      if (uploadResult.error) {
        if (audioPublicId)
          await deleteFile("songs", audioPublicId).catch(() => {});
        if (coverPublicId)
          await deleteFile("songs", coverPublicId).catch(() => {});
        return {
          success: false,
          error: `Video upload failed: ${uploadResult.error}`,
        };
      }
      videoPublicId = uploadResult.publicId || undefined;
      videoUrl = uploadResult.url || undefined;
    } else if (videoUrlInput) {
      videoUrl = videoUrlInput;
    }

    const hasVideo = Boolean(videoUrl);

    let finalDuration = duration;
    if (!finalDuration && audioRaw && audioRaw.size > 0) {
      finalDuration = await getAudioDuration(audioRaw);
    }

    const resolvedVideoSourceType = (videoSourceType ||
      (youtubeVideoId ? "youtube" : "upload")) as "upload" | "youtube";

    const dbPayload: Partial<Song> = {
      title,
      artist: artist || detection.primaryArtistName || combinedArtistIds[0],
      artist_id: detection.primaryArtistId || combinedArtistIds[0],
      artist_ids: combinedArtistIds,
      featured_artists: featuredArtistsInput || null,
      composer: composerInput || null,
      lyricist: lyricistInput || null,
      album: album || undefined,
      subtitle: subtitle || undefined,
      genre,
      language: language || undefined,
      duration: finalDuration || undefined,
      lyrics: lyrics || undefined,
      description: description || undefined,
      release_date: releaseDate || undefined,
      status: status as Song["status"],
      audio_url: audioUrl ?? "",
      audio_storage_path: null,
      audio_public_id: audioPublicId || null,
      cover_url: coverUrl || null,
      cover_storage_path: null,
      cover_public_id: coverPublicId || null,
      video_url: videoUrl || null,
      video_storage_path: null,
      video_public_id: videoPublicId || null,
      video_thumbnail: null,
      has_video: hasVideo,
      video_source_type: resolvedVideoSourceType,
      youtube_video_id: youtubeVideoId || null,
      visibility: visibility as Song["visibility"],
      featured,
      is_featured: featured,
      is_trending: isTrending,
      is_recommended: isRecommended,
      explicit,
      published: status !== "draft",
      metadata: {},
      theme_color: "rose",
      custom_theme: customTheme,
      external_url: externalUrl || null,
      promotional_artwork_url: promotionalArtworkUrl || null,
    };

    if (draftId) {
      const { data, error } = await supabaseAdmin
        .from("songs")
        .update(dbPayload)
        .eq("id", draftId)
        .select("*")
        .single();

      if (error) {
        return { success: false, error: error.message };
      }

      const roleMap = new Map(
        detection.links.map((l) => [l.artist_id, { role: l.role, roles: l.roles }]),
      );
      const syncResult = await syncSongArtists(
        data.id,
        combinedArtistIds,
        detection.primaryArtistId || combinedArtistIds[0],
        roleMap,
      );
      if (syncResult.error) {
        console.error(
          "[admin/songs] Failed to sync artists for draft update:",
          syncResult.error,
        );
      }

      const { data: artistSlugsData } = await supabaseAdmin
        .from("artists")
        .select("slug")
        .in("id", combinedArtistIds);

      for (const a of artistSlugsData || []) {
        if (a.slug) revalidatePath(`/artists/${a.slug}`);
      }

      const songArtists = await getSongArtists(data.id);
      return {
        success: true,
        data: {
          ...(data as Song),
          artist_ids: songArtists.map((a) => a.artist_id),
          artists: songArtists
            .map((a) => (Array.isArray(a.artists) ? a.artists[0] : (a.artists as unknown as NonNullable<Song["artists"]>[number])))
            .filter(Boolean),
        } as Song,
      };
    }

    const result = await createSong(dbPayload);

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to create song with form data:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create song",
    };
  }
}

export async function updateSong(id: string, song: Partial<Song>) {
  try {
    const updatePayload: Partial<Song> = {};
    if (song.title !== undefined) updatePayload.title = song.title;
    if (song.artist !== undefined) updatePayload.artist = song.artist;
    if (song.artist_id !== undefined) updatePayload.artist_id = song.artist_id;
    if (song.album !== undefined) updatePayload.album = song.album;
    if (song.album_id !== undefined) updatePayload.album_id = song.album_id;
    if (song.movie_id !== undefined) updatePayload.movie_id = song.movie_id;
    if (song.genre !== undefined) updatePayload.genre = song.genre;
    if (song.language !== undefined) updatePayload.language = song.language;
    if (song.mood !== undefined) updatePayload.mood = song.mood;
    if (song.tags !== undefined) updatePayload.tags = song.tags;
    if (song.duration !== undefined)
      updatePayload.duration = Math.round(Number(song.duration));
    if (song.audio_url !== undefined)
      updatePayload.audio_url = song.audio_url ?? "";
    if (song.audio_storage_path !== undefined)
      updatePayload.audio_storage_path = song.audio_storage_path;
    if (song.video_url !== undefined) updatePayload.video_url = song.video_url;
    if (song.video_storage_path !== undefined)
      updatePayload.video_storage_path = song.video_storage_path;
    if (song.thumbnail !== undefined) updatePayload.thumbnail = song.thumbnail;
    if (song.cover_url !== undefined) {
      updatePayload.cover_url = song.cover_url;
      updatePayload.image_url = song.cover_url;
      if (song.cover_url === null) {
        updatePayload.thumbnail = null;
        updatePayload.thumbnail_url = null;
        updatePayload.thumbnail_storage_path = null;
        updatePayload.cover_public_id = null;
        updatePayload.cover_storage_path = null;
      }
    }
    if (song.cover_storage_path !== undefined)
      updatePayload.cover_storage_path = song.cover_storage_path;
    if (song.audio_public_id !== undefined)
      updatePayload.audio_public_id = song.audio_public_id;
    if (song.cover_public_id !== undefined)
      updatePayload.cover_public_id = song.cover_public_id;
    if (song.video_public_id !== undefined)
      updatePayload.video_public_id = song.video_public_id;
    if (song.video_thumbnail !== undefined)
      updatePayload.video_thumbnail = song.video_thumbnail;
    if (song.has_video !== undefined) updatePayload.has_video = song.has_video;
    if (song.video_source_type !== undefined)
      updatePayload.video_source_type = song.video_source_type;
    if (song.youtube_video_id !== undefined)
      updatePayload.youtube_video_id = song.youtube_video_id;
    if (song.lyrics !== undefined) updatePayload.lyrics = song.lyrics;
    if (song.status !== undefined) updatePayload.status = song.status;
    if (song.featured !== undefined) updatePayload.featured = song.featured;
    if (song.is_featured !== undefined)
      updatePayload.is_featured = song.is_featured;
    if (song.is_trending !== undefined)
      updatePayload.is_trending = song.is_trending;
    if (song.is_recommended !== undefined)
      updatePayload.is_recommended = song.is_recommended;
    if (song.published !== undefined) updatePayload.published = song.published;
    if (song.visibility !== undefined)
      updatePayload.visibility = song.visibility;
    if (song.display_order !== undefined)
      updatePayload.display_order = song.display_order;
    if (song.published_at !== undefined)
      updatePayload.published_at = song.published_at;
    if (song.deleted_at !== undefined)
      updatePayload.deleted_at = song.deleted_at;
    if (song.release_date !== undefined)
      updatePayload.release_date = song.release_date;
    if (song.metadata !== undefined) updatePayload.metadata = song.metadata;
    if (song.theme_color !== undefined)
      updatePayload.theme_color = song.theme_color;

    const { data, error } = await supabaseAdmin
      .from("songs")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const admin = await getServerAdmin();

    if (
      song.artist_ids !== undefined ||
      song.artist_id !== undefined ||
      song.artist !== undefined ||
      song.featured_artists !== undefined ||
      song.composer !== undefined ||
      song.producer !== undefined ||
      song.lyricist !== undefined
    ) {
      const detection = await resolveAndLinkSongArtists({
        songId: id,
        artist: song.artist,
        artist_id: song.artist_id,
        artist_ids: song.artist_ids,
        featured_artists: song.featured_artists,
        composer: song.composer,
        producer: song.producer,
        lyricist: song.lyricist,
        source: "song_edit",
        adminId: admin?.id || null,
        enrichInBackground: true,
      });
      if (detection.primaryArtistId && !song.artist_id) {
        await supabaseAdmin
          .from("songs")
          .update({ artist_id: detection.primaryArtistId })
          .eq("id", id);
      }
    }

    const songArtists = await getSongArtists(id);
    const allArtistIds = songArtists.map((a) => a.artist_id);

    const { data: artistSlugsData } = await supabaseAdmin
      .from("artists")
      .select("slug")
      .in("id", allArtistIds);

    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "song_updated",
        description: `Song updated: ${song.title || data.title}`,
        metadata: { song_id: id, title: song.title || data.title },
      });
    }

    revalidatePath("/admin/songs");
    revalidatePath(`/admin/songs/${id}`);
    revalidatePath(`/admin/songs/${id}/edit`);
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");
    revalidatePath(`/admin/music/${id}`);
    revalidatePath("/");
    for (const a of artistSlugsData || []) {
      if (a.slug) revalidatePath(`/artists/${a.slug}`);
    }

    return {
      ...(data as Song),
      artist_ids: songArtists.map((a) => a.artist_id),
      artists: songArtists
        .map((a) => (Array.isArray(a.artists) ? a.artists[0] : (a.artists as unknown as NonNullable<Song["artists"]>[number])))
        .filter(Boolean),
    } as Song;
  } catch (error) {
    console.error("Failed to update song:", error);
    throw error;
  }
}

export async function deleteSong(id: string) {
  try {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("songs")
      .select(
        "title, audio_public_id, video_public_id, cover_public_id, audio_storage_path, video_storage_path, cover_storage_path, video_thumbnail",
      )
      .eq("id", id)
      .single();

    if (fetchError) throw fetchError;

    const pathsToDelete: string[] = [];
    if (existing.audio_public_id) pathsToDelete.push(existing.audio_public_id);
    if (existing.video_public_id) pathsToDelete.push(existing.video_public_id);
    if (existing.cover_public_id) pathsToDelete.push(existing.cover_public_id);
    if (existing.audio_storage_path)
      pathsToDelete.push(existing.audio_storage_path);
    if (existing.video_storage_path)
      pathsToDelete.push(existing.video_storage_path);
    if (existing.cover_storage_path)
      pathsToDelete.push(existing.cover_storage_path);
    if (existing.video_thumbnail) {
      if (existing.video_thumbnail.startsWith("tunex/")) {
        pathsToDelete.push(existing.video_thumbnail);
      }
    }

    for (const path of pathsToDelete) {
      try {
        await deleteFile("songs", path);
      } catch {
        // Continue cleanup even if individual file deletion fails
      }
    }

    const { data: songArtistsData } = await supabaseAdmin
      .from("song_artists")
      .select("artist_id")
      .eq("song_id", id);

    const { error } = await supabaseAdmin.from("songs").delete().eq("id", id);

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "song_deleted",
        description: `Song deleted: ${existing.title}`,
        metadata: { song_id: id, title: existing.title },
      });
    }

    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    if (songArtistsData && songArtistsData.length > 0) {
      const artistIds = songArtistsData.map((a) => a.artist_id);
      const { data: artistSlugsData } = await supabaseAdmin
        .from("artists")
        .select("slug")
        .in("id", artistIds);

      for (const a of artistSlugsData || []) {
        if (a.slug) revalidatePath(`/artists/${a.slug}`);
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to delete song:", error);
    throw error;
  }
}

export async function softDeleteSong(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("songs")
      .update({ deleted_at: new Date().toISOString(), published: false })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to soft delete song:", error);
    throw error;
  }
}

export async function restoreSong(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("songs")
      .update({ deleted_at: null, published: true, status: "active" })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to restore song:", error);
    throw error;
  }
}

export async function bulkDeleteSongs(ids: string[]) {
  try {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("songs")
      .select(
        "id, title, audio_public_id, video_public_id, cover_public_id, audio_storage_path, video_storage_path, cover_storage_path, video_thumbnail",
      )
      .in("id", ids);

    if (fetchError) throw fetchError;

    for (const song of existing || []) {
      const pathsToDelete: string[] = [];
      if (song.audio_public_id) pathsToDelete.push(song.audio_public_id);
      if (song.video_public_id) pathsToDelete.push(song.video_public_id);
      if (song.cover_public_id) pathsToDelete.push(song.cover_public_id);
      if (song.audio_storage_path) pathsToDelete.push(song.audio_storage_path);
      if (song.video_storage_path) pathsToDelete.push(song.video_storage_path);
      if (song.cover_storage_path) pathsToDelete.push(song.cover_storage_path);
      if (song.video_thumbnail && song.video_thumbnail.startsWith("tunex/")) {
        pathsToDelete.push(song.video_thumbnail);
      }

      for (const path of pathsToDelete) {
        try {
          await deleteFile("songs", path);
        } catch {
          // Continue cleanup even if individual file deletion fails
        }
      }
    }

    const { error } = await supabaseAdmin.from("songs").delete().in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk delete songs:", error);
    throw error;
  }
}

export async function bulkUpdateSongStatus(
  ids: string[],
  status: Song["status"],
) {
  try {
    const { error } = await supabaseAdmin
      .from("songs")
      .update({ status })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk update song status:", error);
    throw error;
  }
}

export async function bulkFeatureSongs(ids: string[], featured: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("songs")
      .update({ featured, is_featured: featured })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk feature songs:", error);
    throw error;
  }
}

export async function bulkTrendingSongs(ids: string[], trending: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("songs")
      .update({ is_trending: trending })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk trending songs:", error);
    throw error;
  }
}

export async function bulkRecommendedSongs(
  ids: string[],
  recommended: boolean,
) {
  try {
    const { error } = await supabaseAdmin
      .from("songs")
      .update({ is_recommended: recommended })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk recommended songs:", error);
    throw error;
  }
}

export async function bulkPublishSongs(ids: string[], published: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("songs")
      .update({
        published,
        published_at: published ? new Date().toISOString() : null,
        status: published ? "active" : "draft",
      })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk publish songs:", error);
    throw error;
  }
}

export async function archiveSong(id: string) {
  return updateSong(id, { status: "inactive", published: false });
}

export async function publishSong(id: string) {
  return updateSong(id, {
    status: "active",
    published: true,
    published_at: new Date().toISOString(),
  });
}

export async function schedulePublish(id: string, date: string) {
  return updateSong(id, {
    status: "active",
    published: true,
    published_at: date,
    release_date: date,
  });
}

export async function setSongVisibility(
  id: string,
  visibility: "public" | "private" | "unlisted",
) {
  return updateSong(id, { visibility });
}

export async function setSongDisplayOrder(id: string, order: number) {
  return updateSong(id, { display_order: order });
}

export async function getGenres() {
  try {
    const { data, error } = await supabaseAdmin
      .from("genres")
      .select("name")
      .order("name");

    if (error) throw error;

    return (data || []).map((g: { name: string }) => g.name);
  } catch (error) {
    console.error("Failed to fetch genres:", error);
    return [];
  }
}

export async function getLanguages() {
  try {
    // Return common languages
    return [
      "English",
      "Spanish",
      "French",
      "German",
      "Italian",
      "Portuguese",
      "Hindi",
      "Chinese",
      "Japanese",
      "Korean",
      "Arabic",
      "Russian",
      "Turkish",
      "Dutch",
      "Polish",
      "Swedish",
      "Norwegian",
      "Danish",
      "Finnish",
      "Greek",
    ];
  } catch (error) {
    console.error("Failed to fetch languages:", error);
    return [];
  }
}

export async function getMoods() {
  try {
    // Return common moods
    return [
      "Happy",
      "Sad",
      "Energetic",
      "Calm",
      "Romantic",
      "Angry",
      "Melancholic",
      "Uplifting",
      "Chill",
      "Party",
      "Focus",
      "Relax",
      "Workout",
      "Sleep",
      "Driving",
    ];
  } catch (error) {
    console.error("Failed to fetch moods:", error);
    return [];
  }
}

export async function incrementSongPlays(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("songs")
      .select("plays")
      .eq("id", id)
      .single();

    if (current) {
      await supabaseAdmin
        .from("songs")
        .update({ plays: (current.plays || 0) + 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to increment song plays:", error);
  }
}

export async function getSongVideoSources(
  songId: string,
): Promise<SongVideoSource[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("song_video_sources")
      .select("*")
      .eq("song_id", songId)
      .order("quality", { ascending: true });

    if (error) throw error;
    return (data || []) as SongVideoSource[];
  } catch (error) {
    console.error("Failed to fetch song video sources:", error);
    return [];
  }
}

export async function createSongVideoSource(input: {
  song_id: string;
  quality: string;
  video_url: string;
  cloudinary_public_id?: string | null;
  format?: string | null;
  width?: number | null;
  height?: number | null;
  bitrate?: number | null;
  is_default?: boolean;
}) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized" };
    }

    const {
      song_id,
      quality,
      video_url,
      cloudinary_public_id,
      format,
      width,
      height,
      bitrate,
      is_default,
    } = input;

    if (!song_id || !quality || !video_url) {
      return {
        success: false,
        error: "song_id, quality, and video_url are required",
      };
    }

    const validQualities = [
      "144p",
      "240p",
      "360p",
      "480p",
      "720p",
      "1080p",
      "1440p",
      "2160p",
    ];
    if (!validQualities.includes(quality)) {
      return { success: false, error: `Invalid quality: ${quality}` };
    }

    const { data: existing } = await supabaseAdmin
      .from("song_video_sources")
      .select("id")
      .eq("song_id", song_id)
      .eq("quality", quality)
      .maybeSingle();

    if (existing) {
      return {
        success: false,
        error: "This video quality has already been added.",
      };
    }

    const finalIsDefault = Boolean(is_default);
    if (finalIsDefault) {
      await supabaseAdmin
        .from("song_video_sources")
        .update({ is_default: false })
        .eq("song_id", song_id);
    }

    const { data, error } = await supabaseAdmin
      .from("song_video_sources")
      .insert({
        song_id,
        quality,
        video_url,
        cloudinary_public_id: cloudinary_public_id || null,
        format: format || null,
        width: width || null,
        height: height || null,
        bitrate: bitrate || null,
        is_default: finalIsDefault,
      })
      .select()
      .single();

    if (error) throw error;

    await logAdminActivity({
      adminId: admin.id,
      action: "song_video_source_created",
      description: `Video source added: ${quality} for song ${song_id}`,
      metadata: { song_id, quality, video_source_id: data.id },
    });

    revalidatePath("/admin/music");
    revalidatePath("/");

    return { success: true, data: data as SongVideoSource };
  } catch (error) {
    console.error("Failed to create song video source:", error);
    return { success: false, error: "Failed to create video source" };
  }
}

export async function updateSongVideoSource(
  id: string,
  input: {
    quality?: string;
    video_url?: string;
    cloudinary_public_id?: string | null;
    format?: string | null;
    width?: number | null;
    height?: number | null;
    bitrate?: number | null;
    is_default?: boolean;
  },
) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized" };
    }

    const validQualities = [
      "144p",
      "240p",
      "360p",
      "480p",
      "720p",
      "1080p",
      "1440p",
      "2160p",
    ];
    if (input.quality && !validQualities.includes(input.quality)) {
      return { success: false, error: `Invalid quality: ${input.quality}` };
    }

    if (input.is_default) {
      const { data: current } = await supabaseAdmin
        .from("song_video_sources")
        .select("song_id")
        .eq("id", id)
        .maybeSingle();

      if (current) {
        await supabaseAdmin
          .from("song_video_sources")
          .update({ is_default: false })
          .eq("song_id", current.song_id)
          .neq("id", id);
      }
    }

    const { data, error } = await supabaseAdmin
      .from("song_video_sources")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/music");
    revalidatePath("/");

    return { success: true, data: data as SongVideoSource };
  } catch (error) {
    console.error("Failed to update song video source:", error);
    return { success: false, error: "Failed to update video source" };
  }
}

export async function deleteSongVideoSource(id: string) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized" };
    }

    const { data: existing } = await supabaseAdmin
      .from("song_video_sources")
      .select("cloudinary_public_id, song_id")
      .eq("id", id)
      .maybeSingle();

    if (existing?.cloudinary_public_id) {
      try {
        await deleteFile("songs", existing.cloudinary_public_id);
      } catch {
        // continue cleanup even if delete fails
      }
    }

    const { error } = await supabaseAdmin
      .from("song_video_sources")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await logAdminActivity({
      adminId: admin.id,
      action: "song_video_source_deleted",
      description: `Video source deleted: ${id}`,
      metadata: { video_source_id: id, song_id: existing?.song_id },
    });

    revalidatePath("/admin/music");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete song video source:", error);
    return { success: false, error: "Failed to delete video source" };
  }
}

export async function setDefaultSongVideoSource(
  songId: string,
  sourceId: string,
) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized" };
    }

    await supabaseAdmin
      .from("song_video_sources")
      .update({ is_default: false })
      .eq("song_id", songId)
      .neq("id", sourceId);

    const { data, error } = await supabaseAdmin
      .from("song_video_sources")
      .update({ is_default: true, updated_at: new Date().toISOString() })
      .eq("id", sourceId)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/music");
    revalidatePath("/");

    return { success: true, data: data as SongVideoSource };
  } catch (error) {
    console.error("Failed to set default video source:", error);
    return { success: false, error: "Failed to set default video source" };
  }
}

export async function backfillSongDurations() {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized" };
    }

    const { data: songs, error: fetchError } = await supabaseAdmin
      .from("songs")
      .select("id, title, audio_url, duration")
      .or("duration.is.null,eq.duration.0")
      .not("audio_url", "is", null)
      .limit(50);

    if (fetchError) throw fetchError;

    let updated = 0;
    let failed = 0;

    for (const song of songs || []) {
      if (!song.audio_url) continue;
      try {
        const response = await fetch(song.audio_url);
        if (!response.ok) continue;
        const buffer = Buffer.from(await response.arrayBuffer());
        const metadata = await parseBuffer(
          buffer,
          song.audio_url.split(".").pop() || undefined,
        );
        const duration = metadata.format.duration;
        if (duration && Number.isFinite(duration) && duration > 0) {
          const { error: updateError } = await supabaseAdmin
            .from("songs")
            .update({ duration: Math.round(duration) })
            .eq("id", song.id);
          if (updateError) {
            failed++;
          } else {
            updated++;
          }
        }
      } catch {
        failed++;
      }
    }

    revalidatePath("/admin/music");
    revalidatePath("/admin/songs");

    return { success: true, updated, failed, total: songs?.length || 0 };
  } catch (error) {
    console.error("Failed to backfill song durations:", error);
    return { success: false, error: "Backfill failed" };
  }
}

export async function getAdminMoviesList(): Promise<
  { id: string; name: string }[]
> {
  try {
    console.log("[ADMIN SONGS] Movies list fetch started");
    const { data, error } = await supabaseAdmin
      .from("movies")
      .select("id, name")
      .order("name", { ascending: true });

    if (error) {
      console.error("[ADMIN SONGS] Movies query error:", error);
      return [];
    }
    console.log("[ADMIN SONGS] Movies fetched:", (data || []).length);
    return (data || []).map((m: { id: string; name: string }) => ({
      id: m.id,
      name: m.name,
    }));
  } catch (error) {
    console.error("[ADMIN SONGS] Movies list error:", error);
    return [];
  }
}

export async function getAdminArtistsList(): Promise<
  { id: string; name: string }[]
> {
  try {
    console.log("[ADMIN SONGS] Artists list fetch started");
    const { data, error } = await supabaseAdmin
      .from("artists")
      .select("id, name")
      .order("name", { ascending: true });

    if (error) {
      console.error("[ADMIN SONGS] Artists query error:", error);
      return [];
    }
    console.log("[ADMIN SONGS] Artists fetched:", (data || []).length);
    return (data || []).map((a: { id: string; name: string }) => ({
      id: a.id,
      name: a.name,
    }));
  } catch (error) {
    console.error("[ADMIN SONGS] Artists list error:", error);
    return [];
  }
}

export interface BulkEditSongPayload {
  status?: Song["status"];
  genre?: string;
  language?: string;
  mood?: string;
  visibility?: "public" | "private" | "unlisted";
}

export async function bulkEditSongs(ids: string[], updates: BulkEditSongPayload) {
  try {
    if (!ids || ids.length === 0) return { success: false, count: 0 };

    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.genre !== undefined && updates.genre.trim()) updateData.genre = updates.genre.trim();
    if (updates.language !== undefined && updates.language.trim()) updateData.language = updates.language.trim();
    if (updates.mood !== undefined && updates.mood.trim()) updateData.mood = updates.mood.trim();
    if (updates.visibility !== undefined) updateData.visibility = updates.visibility;

    const { error } = await supabaseAdmin
      .from("songs")
      .update(updateData)
      .in("id", ids);

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "bulk_song_updated",
        description: `Bulk updated ${ids.length} songs`,
        metadata: { count: ids.length, updates },
      });
    }

    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk edit songs:", error);
    throw error;
  }
}

export async function bulkAssignArtist(songIds: string[], artistId: string, artistName?: string) {
  try {
    if (!songIds || songIds.length === 0 || !artistId) {
      return { success: false, count: 0 };
    }

    // 1. Fetch artist details if name not provided
    let finalArtistName = artistName;
    if (!finalArtistName) {
      const { data: artist } = await supabaseAdmin
        .from("artists")
        .select("name")
        .eq("id", artistId)
        .single();
      finalArtistName = artist?.name || "Artist";
    }

    // 2. Update primary artist_id and artist text on songs
    const { error: songUpdateErr } = await supabaseAdmin
      .from("songs")
      .update({
        artist_id: artistId,
        artist: finalArtistName,
        updated_at: new Date().toISOString(),
      })
      .in("id", songIds);

    if (songUpdateErr) throw songUpdateErr;

    // 3. Sync to song_artists table
    for (const sId of songIds) {
      try {
        await syncSongArtists(sId, [artistId], artistId);
      } catch (e) {
        console.warn(`[bulkAssignArtist] song_artist sync note for ${sId}:`, e);
      }
    }

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "bulk_artist_assigned",
        description: `Assigned artist "${finalArtistName}" to ${songIds.length} songs`,
        metadata: { artistId, artistName: finalArtistName, count: songIds.length },
      });
    }

    revalidatePath("/admin/songs");
    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    return { success: true, count: songIds.length };
  } catch (error) {
    console.error("Failed to bulk assign artist:", error);
    throw error;
  }
}

export interface DuplicateCluster {
  groupKey: string;
  reason: "exact_title" | "similar_title_duration" | "matching_audio";
  songs: Array<{
    id: string;
    title: string;
    artist: string;
    duration?: number;
    plays: number;
    cover_url?: string | null;
    audio_url?: string | null;
    created_at: string;
  }>;
}

export async function detectDuplicateSongs(): Promise<DuplicateCluster[]> {
  try {
    const { data: songs, error } = await supabaseAdmin
      .from("songs")
      .select("id, title, artist, duration, plays, cover_url, audio_url, created_at")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error || !songs || songs.length < 2) return [];

    const clusters: DuplicateCluster[] = [];
    const visited = new Set<string>();

    // 1. Group by exact normalized title + artist
    const titleMap = new Map<string, typeof songs>();
    for (const song of songs) {
      const normTitle = (song.title || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const normArtist = (song.artist || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const key = `${normTitle}:::${normArtist}`;
      if (!titleMap.has(key)) {
        titleMap.set(key, []);
      }
      titleMap.get(key)!.push(song);
    }

    for (const [key, group] of titleMap.entries()) {
      if (group.length > 1) {
        clusters.push({
          groupKey: key,
          reason: "exact_title",
          songs: group,
        });
        group.forEach((s) => visited.add(s.id));
      }
    }

    // 2. Group by identical audio URL
    const audioMap = new Map<string, typeof songs>();
    for (const song of songs) {
      if (!song.audio_url || visited.has(song.id)) continue;
      const cleanUrl = song.audio_url.split("?")[0].trim().toLowerCase();
      if (!cleanUrl) continue;
      if (!audioMap.has(cleanUrl)) {
        audioMap.set(cleanUrl, []);
      }
      audioMap.get(cleanUrl)!.push(song);
    }

    for (const [url, group] of audioMap.entries()) {
      if (group.length > 1) {
        clusters.push({
          groupKey: `audio::${url.slice(-20)}`,
          reason: "matching_audio",
          songs: group,
        });
      }
    }

    return clusters;
  } catch (error) {
    console.error("detectDuplicateSongs error:", error);
    return [];
  }
}

export interface MediaDiagnosticReport {
  totalChecked: number;
  healthyCount: number;
  brokenCovers: Array<{ id: string; title: string; artist: string; cover_url?: string | null; issue: string }>;
  brokenAudio: Array<{ id: string; title: string; artist: string; audio_url?: string | null; issue: string }>;
  missingMetadata: Array<{ id: string; title: string; artist: string; issue: string }>;
  missingArtists: Array<{ id: string; title: string; artist: string; issue: string }>;
}

export async function diagnoseMediaIntegrity(): Promise<MediaDiagnosticReport> {
  try {
    const [songsRes, songArtistsRes] = await Promise.all([
      supabaseAdmin
        .from("songs")
        .select("id, title, artist, artist_id, cover_url, audio_url, duration, genre, language, album")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("song_artists")
        .select("song_id"),
    ]);

    const songs = songsRes.data;
    if (songsRes.error || !songs) {
      return { totalChecked: 0, healthyCount: 0, brokenCovers: [], brokenAudio: [], missingMetadata: [], missingArtists: [] };
    }

    const linkedSongIds = new Set((songArtistsRes.data || []).map((sa) => sa.song_id));

    const brokenCovers: MediaDiagnosticReport["brokenCovers"] = [];
    const brokenAudio: MediaDiagnosticReport["brokenAudio"] = [];
    const missingMetadata: MediaDiagnosticReport["missingMetadata"] = [];
    const missingArtists: MediaDiagnosticReport["missingArtists"] = [];

    for (const song of songs) {
      // 1. Check cover
      if (!song.cover_url || !song.cover_url.trim()) {
        brokenCovers.push({
          id: song.id,
          title: song.title,
          artist: song.artist,
          cover_url: song.cover_url,
          issue: "Cover image URL is empty or missing",
        });
      } else if (!song.cover_url.startsWith("http://") && !song.cover_url.startsWith("https://") && !song.cover_url.startsWith("/")) {
        brokenCovers.push({
          id: song.id,
          title: song.title,
          artist: song.artist,
          cover_url: song.cover_url,
          issue: "Cover image URL has invalid format",
        });
      }

      // 2. Check audio
      if (!song.audio_url || !song.audio_url.trim()) {
        brokenAudio.push({
          id: song.id,
          title: song.title,
          artist: song.artist,
          audio_url: song.audio_url,
          issue: "Audio stream URL is missing or empty",
        });
      } else if (!song.audio_url.startsWith("http://") && !song.audio_url.startsWith("https://")) {
        brokenAudio.push({
          id: song.id,
          title: song.title,
          artist: song.artist,
          audio_url: song.audio_url,
          issue: "Audio URL must be a valid HTTP/HTTPS link",
        });
      }

      // 3. Check metadata
      const missingFields: string[] = [];
      if (!song.duration || song.duration <= 0) missingFields.push("duration");
      if (!song.genre || !song.genre.trim()) missingFields.push("genre");
      if (!song.language || !song.language.trim()) missingFields.push("language");

      if (missingFields.length > 0) {
        missingMetadata.push({
          id: song.id,
          title: song.title,
          artist: song.artist,
          issue: `Missing: ${missingFields.join(", ")}`,
        });
      }

      // 4. Check artist relationships
      if (!song.artist_id && !linkedSongIds.has(song.id)) {
        missingArtists.push({
          id: song.id,
          title: song.title,
          artist: song.artist || "Unknown Artist",
          issue: "No verified artist relationship linked in database",
        });
      }
    }

    const problemIds = new Set([
      ...brokenCovers.map((b) => b.id),
      ...brokenAudio.map((b) => b.id),
      ...missingMetadata.map((m) => m.id),
      ...missingArtists.map((a) => a.id),
    ]);

    return {
      totalChecked: songs.length,
      healthyCount: Math.max(0, songs.length - problemIds.size),
      brokenCovers,
      brokenAudio,
      missingMetadata,
      missingArtists,
    };
  } catch (error) {
    console.error("diagnoseMediaIntegrity error:", error);
    return { totalChecked: 0, healthyCount: 0, brokenCovers: [], brokenAudio: [], missingMetadata: [], missingArtists: [] };
  }
}

