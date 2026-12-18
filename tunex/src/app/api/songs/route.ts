import { NextRequest, NextResponse } from "next/server";

import {
  createSong,
  getSongById,
  updateSong,
} from "@/lib/songs/repository";
import {
  uploadAudioFile,
  uploadCoverFile,
  uploadVideoFile,
  uploadVideoThumbnailFile,
  deleteFile,
  getAudioDuration,
} from "@/lib/songs/storage.server";
import {
  validateAudioFile,
  validateImageFile,
  validateVideoFile,
} from "@/lib/songs/storage";
import {
  importUrlToCloudinary,
  safeDeleteCloudinaryAsset,
  normalizeImageValue,
} from "@/lib/cloudinary/image-service.server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { verifySessionToken, ADMIN_COOKIE_NAME } from "@/lib/admin/session-token";
import { getAuthenticatedPlaybackUserId, redactSongMediaForGuest } from "@/lib/playback/server-auth";
import { invalidateWordSyncCache } from "@/lib/lyrics/wordSyncService";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";

async function getAuthUser(req: NextRequest) {
  const supabase = await getServerSupabaseClient();
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  let token = bearer;
  if (!token) {
    const cookieHeader = req.headers.get("cookie") || "";
    const match = cookieHeader.match(/sb-[^-]+-auth-token=([^;]+)/);
    if (match) {
      try {
        token = decodeURIComponent(match[1]);
      } catch {
        token = null;
      }
    }
  }

  if (token) {
    try {
      const { data, error } = await supabase.auth.getUser(token);
      if (!error && data.user) return data.user;
    } catch {
      // Fall through to admin session check.
    }
  }

  const adminSession = await getAdminFromSession(req);
  if (adminSession) {
    return { id: adminSession.id, role: adminSession.role } as unknown as {
      id: string;
    };
  }

  return null;
}

async function getAdminFromSession(
  req: NextRequest,
): Promise<{ id: string; role: string } | null> {
  try {
    const cookieStore = req.cookies;
    const sessionCookie = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (!sessionCookie) return null;

    const session = verifySessionToken(sessionCookie);
    if (!session) return null;

    return { id: session.sub, role: session.role };
  } catch {
    return null;
  }
}

async function isAdmin(req: NextRequest, userId: string): Promise<boolean> {
  try {
    const supabase = await getServerSupabaseClient();
    const { data } = await supabase
      .from("admin_accounts")
      .select("role")
      .eq("supabase_user_id", userId)
      .maybeSingle();

    if (data?.role === "admin") return true;

    const adminSession = await getAdminFromSession(req);
    if (adminSession?.role === "admin") return true;

    return false;
  } catch {
    return false;
  }
}

function ok<T>(data: T, status = 200) {
  return NextResponse.json(
    { success: true, data } as { success: true; data: T },
    { status },
  );
}

function fail(message: string, status = 400) {
  return NextResponse.json(
    { success: false, error: message } as { success: false; error: string },
    { status },
  );
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(
      1,
      parseInt(searchParams.get("page") || "1", 10) || 1,
    );
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20),
    );
    const search = searchParams.get("search") || "";
    const genre = searchParams.get("genre") || "";
    const mood = searchParams.get("mood") || "";
    const status = searchParams.get("status") || "";
    const published = searchParams.get("published") || "";

    const supabase = await getServerSupabaseClient();
    let query = supabase
      .from("songs")
      .select("*", { count: "exact" })
      .eq("published", true)
      .is("deleted_at", null);

    if (search) {
      query = query.or(`title.ilike.%${search}%,artist.ilike.%${search}%`);
    }
    if (genre) {
      query = query.eq("genre", genre);
    }
    if (mood) {
      query = query.ilike("mood", mood);
    }
    if (status) {
      query = query.eq("status", status);
    }
    if (published !== "") {
      query = query.eq("published", published === "true");
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) throw error;

    const authenticatedUserId = await getAuthenticatedPlaybackUserId();
    const safeSongs = authenticatedUserId
      ? (data || [])
      : (data || []).map((row) => redactSongMediaForGuest(row as Record<string, unknown>));

    return ok({
      data: safeSongs,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: count ? Math.ceil(count / limit) : 0,
      },
    });
  } catch (err) {
    console.error("[api/songs] GET error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return fail("Unauthorized.", 401);

    const admin = await isAdmin(req, user.id);
    if (!admin) return fail("Forbidden. Admin only.", 403);

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return fail("Invalid JSON body.", 400);
    }

    const title = (body.title as string | undefined)?.trim();
    const artist = (body.artist as string | undefined)?.trim();
    const artist_id =
      (body.artist_id as string | undefined)?.trim() || undefined;
    const artist_ids = (body.artist_ids as string[] | undefined) || undefined;
    const manual_artists =
      (body.manual_artists as string[] | undefined) || undefined;
    const featured_artists =
      (body.featured_artists as string | undefined)?.trim() || undefined;
    const composer =
      (body.composer as string | undefined)?.trim() || undefined;
    const producer =
      (body.producer as string | undefined)?.trim() || undefined;
    const lyricist =
      (body.lyricist as string | undefined)?.trim() || undefined;
    const credits = Array.isArray(body.credits)
      ? (body.credits as Array<{ role?: string; name?: string }>)
      : undefined;
    const album = (body.album as string | undefined)?.trim() || undefined;
    const genre = (body.genre as string | undefined)?.trim();
    const language = (body.language as string | undefined)?.trim();
    const mood = (body.mood as string | undefined)?.trim() || undefined;
    const lyrics = (body.lyrics as string | undefined)?.trim() || undefined;
    const lyrics_type =
      (body.lyrics_type as string | undefined)?.trim() || undefined;
    const description =
      (body.description as string | undefined)?.trim() || undefined;
    const rawDuration = body.duration == null ? NaN : Number(body.duration);
    const duration =
      Number.isFinite(rawDuration) && rawDuration >= 0
        ? Math.round(rawDuration)
        : undefined;
    const rawVideoDuration = Number(body.video_duration);
    const video_duration =
      Number.isFinite(rawVideoDuration) && rawVideoDuration >= 0
        ? Math.round(rawVideoDuration)
        : undefined;
    const explicit = body.explicit === true;

    if (!title || !artist || !genre || !language) {
      return fail(
        "Missing required fields: title, artist, genre, language.",
        400,
      );
    }

    const rawAudioUrl = (body.audio_url as string | undefined)?.trim() || "";
    const audio_url = rawAudioUrl || null;

    if (!audio_url) {
      return fail("Please provide an audio URL or upload an audio file.", 400);
    }

    try {
      const url = new URL(audio_url);
      if (!["http:", "https:"].includes(url.protocol)) {
        return fail("Please provide a valid audio URL.", 400);
      }
    } catch {
      return fail("Please provide a valid audio URL.", 400);
    }
    const rawCoverUrl = normalizeImageValue(body.cover_url);
    let cover_url: string | null = null;
    let cover_public_id = normalizeImageValue(body.cover_public_id);

    if (rawCoverUrl) {
      try {
        const importRes = await importUrlToCloudinary({
          url: rawCoverUrl,
          folder: "tunex/songs/covers",
        });
        cover_url = importRes.url;
        cover_public_id = importRes.publicId;
      } catch (importErr) {
        return fail(
          `Failed to process cover image: ${importErr instanceof Error ? importErr.message : "Invalid image URL"}`,
          400
        );
      }
    }

    const video_url = (body.video_url as string | undefined)?.trim() || null;
    const video_thumbnail =
      (body.video_thumbnail as string | undefined)?.trim() || null;
    const audio_public_id =
      (body.audio_public_id as string | undefined)?.trim() || null;
    const video_public_id =
      (body.video_public_id as string | undefined)?.trim() || null;
    const has_video = body.has_video === true;
    const video_source_type =
      (body.video_source_type as "upload" | "youtube" | undefined) || "upload";
    const youtube_video_id =
      (body.youtube_video_id as string | undefined)?.trim() || null;
    const cleanup_public_ids = Array.isArray(body.cleanup_public_ids)
      ? (body.cleanup_public_ids as unknown[]).filter(
          (id): id is string => typeof id === "string" && id.trim().length > 0,
        )
      : [];

    async function cleanupUploads(): Promise<void> {
      if (cleanup_public_ids.length === 0) return;
      await Promise.allSettled(
        cleanup_public_ids.map((publicId) => deleteFile("songs", publicId)),
      );
    }

    try {
      const result = await createSong({
        title,
        artist,
        artist_id,
        artist_ids,
        manual_artists,
        featured_artists,
        composer,
        producer,
        lyricist,
        credits,
        album,
        genre,
        language,
        mood,
        lyrics,
        lyrics_type: (lyrics_type ||
          (lyrics ? detectLyricsType(lyrics) : "plain")) as "plain" | "lrc",
        description,
        cover_url,
        audio_url,
        cover_storage_path: cover_public_id,
        audio_storage_path: audio_public_id,
        cover_public_id,
        audio_public_id,
        video_url,
        video_storage_path: video_public_id,
        video_public_id,
        video_thumbnail,
        has_video,
        video_duration,
        video_source_type,
        youtube_video_id,
        duration,
        explicit,
        movie_id: null,
        created_by: user.id,
      });

      if (result.error) {
        await cleanupUploads();
        return fail(result.error);
      }

      if (!result.song?.id) {
        await cleanupUploads();
        return fail("Song created but no ID was returned.", 500);
      }

      const createdSong = result.song as Record<string, unknown> & {
        artist_ids?: string[];
        artists?: Array<{ slug?: string }>;
      };
      const createdArtistIds = createdSong.artist_ids || [];
      if (createdArtistIds.length > 0) {
        const supabase = await getServerSupabaseClient();
        const { data: artistSlugsData } = await supabase
          .from("artists")
          .select("slug")
          .in("id", createdArtistIds);
        for (const a of artistSlugsData || []) {
          if (a.slug) revalidatePath(`/artists/${a.slug}`);
        }
      }

      return ok(result.song, 201);
    } catch (dbErr) {
      await cleanupUploads();
      console.error("[api/songs] Database error:", dbErr);
      const dbMessage =
        dbErr instanceof Error
          ? dbErr.message
          : "Database error while creating song.";
      const fieldMatch = dbMessage.match(
        /invalid input syntax for type (\w+): "([^"]+)"/,
      );
      if (fieldMatch) {
        return fail(
          `Invalid value for ${fieldMatch[1]}: "${fieldMatch[2]}". Please check the field format.`,
          400,
        );
      }
      return fail("Database error while creating song. Please try again.", 500);
    }
  } catch (err) {
    console.error("[api/songs] POST unexpected error:", err);
    const message =
      err instanceof Error ? err.message : "An unexpected error occurred.";
    return fail(message, 500);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return fail("Unauthorized.", 401);

    const admin = await isAdmin(req, user.id);
    if (!admin) return fail("Forbidden. Admin only.", 403);

    const formData = await req.formData();
    const songId = formData.get("songId") as string | null;

    if (!songId) {
      return fail("Missing songId.", 400);
    }

    const existing = await getSongById(songId);
    if (!existing) {
      return fail("Song not found.", 404);
    }

    const title = (formData.get("title") as string | null)?.trim();
    const artist = (formData.get("artist") as string | null)?.trim();
    const artist_id =
      (formData.get("artist_id") as string | null)?.trim() || undefined;
    const artist_ids_raw = formData.get("artist_ids");
    let artist_ids: string[] | undefined;
    if (artist_ids_raw) {
      try {
        artist_ids = JSON.parse(artist_ids_raw as string);
      } catch {
        artist_ids = undefined;
      }
    }
    const manual_artists_raw = formData.get("manual_artists");
    let manual_artists: string[] | undefined;
    if (manual_artists_raw) {
      try {
        manual_artists = JSON.parse(manual_artists_raw as string);
      } catch {
        manual_artists = undefined;
      }
    }
    const featured_artists =
      (formData.get("featured_artists") as string | null)?.trim() || undefined;
    const composer =
      (formData.get("composer") as string | null)?.trim() || undefined;
    const producer =
      (formData.get("producer") as string | null)?.trim() || undefined;
    const lyricist =
      (formData.get("lyricist") as string | null)?.trim() || undefined;
    const album = (formData.get("album") as string | null)?.trim() || undefined;
    const genre = (formData.get("genre") as string | null)?.trim();
    const language = (formData.get("language") as string | null)?.trim();
    const mood = (formData.get("mood") as string | null)?.trim() || undefined;
    const lyrics =
      (formData.get("lyrics") as string | null)?.trim() || undefined;
    const lyrics_type =
      (formData.get("lyrics_type") as string | null)?.trim() || undefined;
    const description =
      (formData.get("description") as string | null)?.trim() || undefined;
    const movie_id =
      (formData.get("movie_id") as string | null)?.trim() || undefined;
    const durationRaw = formData.get("duration");
    const rawDuration =
      durationRaw == null || durationRaw === "" ? NaN : Number(durationRaw);
    let duration =
      Number.isFinite(rawDuration) && rawDuration >= 0
        ? Math.round(rawDuration)
        : undefined;
    const video_durationRaw = formData.get("video_duration");
    const rawVideoDuration = video_durationRaw
      ? Number(video_durationRaw)
      : NaN;
    const video_duration =
      Number.isFinite(rawVideoDuration) && rawVideoDuration >= 0
        ? Math.round(rawVideoDuration)
        : undefined;
    const explicit = formData.get("explicit") === "true";
    const theme_color =
      (formData.get("theme_color") as string | null)?.trim() || undefined;
    const video_source_type =
      (formData.get("video_source_type") as string | null)?.trim() || undefined;
    const youtube_video_id =
      (formData.get("youtube_video_id") as string | null)?.trim() || undefined;

    if (!title || !artist || !genre || !language) {
      return fail("Missing required fields: title, artist, genre, language.");
    }

    const audioRaw = formData.get("audioFile");
    const coverRaw = formData.get("coverFile");
    const videoRaw = formData.get("videoFile");
    const videoThumbnailRaw = formData.get("videoThumbnailFile");

    const isCoverFile = coverRaw instanceof File;
    const isAudioFile = audioRaw instanceof File;
    const isVideoFile = videoRaw instanceof File;
    const isVideoThumbnailFile = videoThumbnailRaw instanceof File;

    const coverUrlInput = normalizeImageValue(formData.get("coverUrl"));
    const audioUrlInput =
      (formData.get("audioUrl") as string | null)?.trim() || null;
    const videoUrlInput =
      (formData.get("videoUrl") as string | null)?.trim() || null;
    const coverPublicIdInput =
      (formData.get("cover_public_id") as string | null)?.trim() ||
      (formData.get("coverPublicId") as string | null)?.trim() ||
      null;
    const audioPublicIdInput =
      (formData.get("audio_public_id") as string | null)?.trim() ||
      (formData.get("audioPublicId") as string | null)?.trim() ||
      null;
    const videoPublicIdInput =
      (formData.get("video_public_id") as string | null)?.trim() ||
      (formData.get("videoPublicId") as string | null)?.trim() ||
      null;
    const videoThumbnailUrlInput =
      (formData.get("videoThumbnailUrl") as string | null)?.trim() ||
      (formData.get("video_thumbnail") as string | null)?.trim() ||
      null;
    const videoThumbnailPublicIdInput =
      (formData.get("video_thumbnail_public_id") as string | null)?.trim() ||
      null;

    const removeCover =
      formData.get("removeCover") === "true" ||
      (formData.has("coverUrl") &&
        !isCoverFile &&
        !coverUrlInput);
    const removeAudio = formData.get("removeAudio") === "true";
    const removeVideo = formData.get("removeVideo") === "true";

    const oldCoverPublicId =
      existing.cover_public_id || existing.cover_storage_path;

    let coverPublicId: string | null | undefined = coverPublicIdInput || undefined;
    let audioPublicId: string | null | undefined = audioPublicIdInput || undefined;
    let videoPublicId: string | null | undefined = videoPublicIdInput || undefined;
    let videoThumbnailPublicId: string | null | undefined = videoThumbnailPublicIdInput || undefined;
    let coverUrl: string | null | undefined;
    let audioUrl: string | null | undefined = audioUrlInput || undefined;
    let videoUrl: string | null | undefined = videoUrlInput || undefined;
    let videoThumbnailUrl: string | null | undefined = videoThumbnailUrlInput || undefined;

    if (removeCover) {
      coverUrl = null;
      coverPublicId = null;
    } else if (isCoverFile && coverRaw.size > 0) {
      const coverValidation = validateImageFile(coverRaw);
      if (coverValidation) return fail(coverValidation);
      const uploadResult = await uploadCoverFile(coverRaw, user.id);
      if (uploadResult.error) {
        const err = uploadResult.error.toLowerCase().includes("upload failed")
          ? uploadResult.error
          : `Cover upload failed: ${uploadResult.error}`;
        return fail(err);
      }
      coverPublicId = uploadResult.publicId || undefined;
      coverUrl = uploadResult.url || undefined;
    } else if (coverUrlInput) {
      if (coverUrlInput !== existing.cover_url) {
        if (coverPublicIdInput) {
          coverUrl = coverUrlInput;
          coverPublicId = coverPublicIdInput;
        } else {
          try {
            const importRes = await importUrlToCloudinary({
              url: coverUrlInput,
              folder: "tunex/songs/covers",
            });
            coverUrl = importRes.url;
            coverPublicId = importRes.publicId;
          } catch (importErr) {
            return fail(
              `Failed to process cover image: ${importErr instanceof Error ? importErr.message : "Invalid image URL"}`,
              400
            );
          }
        }
      } else {
        coverUrl = existing.cover_url;
        coverPublicId = coverPublicIdInput || existing.cover_public_id;
      }
    }

    if (removeAudio) {
      if (existing.audio_public_id)
        await deleteFile("songs", existing.audio_public_id).catch(() => {});
      if (existing.audio_storage_path)
        await deleteFile("songs", existing.audio_storage_path).catch(() => {});
      audioUrl = null;
      audioPublicId = null;
    }

    if (removeVideo) {
      if (existing.video_public_id)
        await deleteFile("songs", existing.video_public_id).catch(() => {});
      if (existing.video_storage_path)
        await deleteFile("songs", existing.video_storage_path).catch(() => {});
      if (existing.video_thumbnail) {
        const thumbPublicId = existing.video_thumbnail.startsWith("tunex/")
          ? existing.video_thumbnail
          : existing.video_thumbnail.startsWith("covers/")
            ? null
            : existing.thumbnail_storage_path || existing.video_thumbnail;
        if (thumbPublicId && thumbPublicId.startsWith("tunex/")) {
          await deleteFile("songs", thumbPublicId).catch(() => {});
        }
      }
      videoUrl = null;
      videoPublicId = null;
      videoThumbnailUrl = null;
      videoThumbnailPublicId = null;
    }

    if (isAudioFile && audioRaw.size > 0) {
      const audioValidation = validateAudioFile(audioRaw);
      if (audioValidation) return fail(audioValidation);
      if (existing.audio_public_id)
        await deleteFile("songs", existing.audio_public_id).catch(() => {});
      if (existing.audio_storage_path)
        await deleteFile("songs", existing.audio_storage_path).catch(() => {});
      const uploadResult = await uploadAudioFile(audioRaw, user.id);
      if (uploadResult.error) {
        if (coverPublicId && isCoverFile)
          await deleteFile("songs", coverPublicId).catch(() => {});
        const err = uploadResult.error.toLowerCase().includes("upload failed")
          ? uploadResult.error
          : `Audio upload failed: ${uploadResult.error}`;
        return fail(err);
      }
      audioPublicId = uploadResult.publicId || undefined;
      audioUrl = uploadResult.url || undefined;
      if (!duration) {
        const audioDuration = await getAudioDuration(audioRaw);
        if (audioDuration) duration = audioDuration;
      }
    } else if (audioUrlInput) {
      audioUrl = audioUrlInput;
      if (audioPublicIdInput) {
        audioPublicId = audioPublicIdInput;
      }
    }

    if (isVideoFile && videoRaw.size > 0) {
      const videoValidation = validateVideoFile(videoRaw);
      if (videoValidation) return fail(videoValidation);
      if (existing.video_public_id)
        await deleteFile("songs", existing.video_public_id).catch(() => {});
      if (existing.video_storage_path)
        await deleteFile("songs", existing.video_storage_path).catch(() => {});
      const uploadResult = await uploadVideoFile(videoRaw, user.id);
      if (uploadResult.error) {
        if (coverPublicId && isCoverFile)
          await deleteFile("songs", coverPublicId).catch(() => {});
        if (audioPublicId && isAudioFile)
          await deleteFile("songs", audioPublicId).catch(() => {});
        const err = uploadResult.error.toLowerCase().includes("upload failed")
          ? uploadResult.error
          : `Video upload failed: ${uploadResult.error}`;
        return fail(err);
      }
      videoPublicId = uploadResult.publicId || undefined;
      videoUrl = uploadResult.url || undefined;
    } else if (videoUrlInput) {
      videoUrl = videoUrlInput;
      if (videoPublicIdInput) {
        videoPublicId = videoPublicIdInput;
      }
    }

    if (isVideoThumbnailFile && videoThumbnailRaw.size > 0) {
      const thumbValidation = validateImageFile(videoThumbnailRaw);
      if (thumbValidation) return fail(thumbValidation);
      if (
        existing.video_thumbnail &&
        existing.video_thumbnail.startsWith("tunex/")
      ) {
        await deleteFile("songs", existing.video_thumbnail).catch(() => {});
      }
      const uploadResult = await uploadVideoThumbnailFile(
        videoThumbnailRaw,
        user.id,
      );
      if (uploadResult.error) {
        if (coverPublicId && isCoverFile)
          await deleteFile("songs", coverPublicId).catch(() => {});
        if (audioPublicId && isAudioFile)
          await deleteFile("songs", audioPublicId).catch(() => {});
        if (videoPublicId && isVideoFile)
          await deleteFile("songs", videoPublicId).catch(() => {});
        const err = uploadResult.error.toLowerCase().includes("upload failed")
          ? uploadResult.error
          : `Video thumbnail upload failed: ${uploadResult.error}`;
        return fail(err);
      }
      videoThumbnailPublicId = uploadResult.publicId || undefined;
      videoThumbnailUrl = uploadResult.url || undefined;
    } else if (videoThumbnailUrlInput) {
      videoThumbnailUrl = videoThumbnailUrlInput;
      if (videoThumbnailPublicIdInput) {
        videoThumbnailPublicId = videoThumbnailPublicIdInput;
      }
    }

    const hasVideo = Boolean(videoUrl || existing.video_url);

    const result = await updateSong(songId, {
      title,
      artist,
      artist_id,
      artist_ids,
      manual_artists,
      featured_artists,
      composer,
      producer,
      lyricist,
      album,
      genre,
      language,
      mood,
      lyrics,
      lyrics_type: (lyrics_type ||
        (lyrics ? detectLyricsType(lyrics) : "plain")) as "plain" | "lrc",
      description,
      cover_url: removeCover ? null : (coverUrl ?? existing.cover_url),
      image_url: removeCover ? null : (coverUrl ?? existing.cover_url ?? existing.image_url),
       audio_url: removeAudio ? "" : (audioUrl ?? existing.audio_url),
      cover_public_id: removeCover ? null : (coverPublicId ?? existing.cover_public_id),
      audio_public_id: removeAudio ? null : (audioPublicId ?? existing.audio_public_id),
      video_url: videoUrl ?? (removeVideo ? null : existing.video_url),
      video_public_id:
        videoPublicId ?? (removeVideo ? null : existing.video_public_id),
      video_thumbnail:
        videoThumbnailUrl ?? (removeVideo ? null : existing.video_thumbnail),
      has_video: hasVideo,
      video_duration: video_duration ?? existing.video_duration,
      video_source_type:
        (video_source_type as "upload" | "youtube" | undefined) ??
        existing.video_source_type,
      youtube_video_id:
        youtube_video_id ?? (removeVideo ? null : existing.youtube_video_id),
      duration: isNaN(duration as number) ? existing.duration : duration,
      explicit,
      movie_id: movie_id ?? existing.movie_id,
      theme_color: theme_color ?? existing.theme_color,
    });

    if (result.error) {
      if (coverPublicId && isCoverFile)
        await deleteFile("songs", coverPublicId).catch(() => {});
      if (audioPublicId && isAudioFile)
        await deleteFile("songs", audioPublicId).catch(() => {});
      if (videoPublicId && isVideoFile)
        await deleteFile("songs", videoPublicId).catch(() => {});
      if (videoThumbnailPublicId && isVideoThumbnailFile)
        await deleteFile("songs", videoThumbnailPublicId).catch(() => {});
      return fail(result.error);
    }

    // Safely cleanup old cover asset AFTER database update has succeeded
    if (
      oldCoverPublicId &&
      (removeCover || (coverPublicId && coverPublicId !== oldCoverPublicId))
    ) {
      await safeDeleteCloudinaryAsset(oldCoverPublicId, {
        table: "songs",
        id: songId,
      });
    }

    const updated = await getSongById(songId);
    if (lyrics !== undefined && lyrics !== existing.lyrics) {
      await invalidateWordSyncCache(songId).catch(() => {});
    }
    if (updated) {
      const allUpdatedArtistIds =
        updated.artist_ids || (updated.artist_id ? [updated.artist_id] : []);
      if (allUpdatedArtistIds.length > 0) {
        const supabase = await getServerSupabaseClient();
        const { data: artistSlugsData } = await supabase
          .from("artists")
          .select("slug")
          .in("id", allUpdatedArtistIds);
        for (const a of artistSlugsData || []) {
          if (a.slug) revalidatePath(`/artists/${a.slug}`);
        }
      }
    }

    revalidatePath("/admin/songs");
    revalidatePath("/admin/music");
    revalidatePath(`/admin/songs/${songId}/edit`);
    revalidatePath("/");

    return ok(updated, 200);
  } catch (err) {
    console.error("[api/songs] PUT error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}

function detectLyricsType(lyrics: string | null | undefined): "plain" | "lrc" {
  if (!lyrics?.trim()) return "plain";
  return /\[\d{1,2}:\d{2}/.test(lyrics) ? "lrc" : "plain";
}
