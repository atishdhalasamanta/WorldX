import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedPlaybackUserId,
  isValidSongIdFormat,
  validateAndAuthorizeSongForUser,
} from "@/lib/playback/server-auth";
import type { Song as PlayerSong } from "@/lib/playerStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_COLLECTION_IDS = 100;

async function handleAuthorize(songId: string | null, collectionIds?: string[]) {
  const userId = await getAuthenticatedPlaybackUserId();

  if (!userId) {
    return NextResponse.json(
      {
        success: false,
        error: "Authentication required to start music playback.",
        code: "UNAUTHORIZED",
      },
      { status: 401 }
    );
  }

  if (!isValidSongIdFormat(songId)) {
    return NextResponse.json(
      {
        success: false,
        error: "A valid songId is required.",
        code: "INVALID_SONG_ID",
      },
      { status: 400 }
    );
  }

  const primary = await validateAndAuthorizeSongForUser(songId, userId);
  if (!primary) {
    return NextResponse.json(
      {
        success: false,
        error: "This song is unavailable or no longer published.",
        code: "SONG_UNAVAILABLE",
      },
      { status: 404 }
    );
  }

  let authorizedCollection: PlayerSong[] = [primary.playerSong];

  if (Array.isArray(collectionIds) && collectionIds.length > 0) {
    const uniqueValidIds = Array.from(
      new Set(collectionIds.filter((id) => isValidSongIdFormat(id)))
    ).slice(0, MAX_COLLECTION_IDS);

    const validatedResults = await Promise.all(
      uniqueValidIds.map((id) =>
        id === primary.playerSong.id
          ? Promise.resolve(primary)
          : validateAndAuthorizeSongForUser(id, userId)
      )
    );

    const resolvedSongs = validatedResults
      .filter((r): r is NonNullable<typeof r> => Boolean(r))
      .map((r) => r.playerSong);

    if (resolvedSongs.length > 0) {
      authorizedCollection = resolvedSongs;
    }
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        song: primary.playerSong,
        collection: authorizedCollection,
        streamUrl: primary.playerSong.audio,
        videoSources: primary.videoSources,
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      songId?: unknown;
      collectionIds?: unknown;
    } | null;

    const songId = typeof body?.songId === "string" ? body.songId.trim() : null;
    const collectionIds = Array.isArray(body?.collectionIds)
      ? body.collectionIds.filter((id): id is string => typeof id === "string")
      : undefined;

    return await handleAuthorize(songId, collectionIds);
  } catch (error) {
    console.error("[api/playback/authorize] POST error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Unable to authorize playback right now.",
        code: "AUTHORIZATION_ERROR",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const songId = request.nextUrl.searchParams.get("songId");
    return await handleAuthorize(songId ? songId.trim() : null);
  } catch (error) {
    console.error("[api/playback/authorize] GET error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Unable to authorize playback right now.",
        code: "AUTHORIZATION_ERROR",
      },
      { status: 500 }
    );
  }
}
