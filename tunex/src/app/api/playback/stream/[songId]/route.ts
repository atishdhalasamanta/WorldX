import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import {
  getAuthenticatedPlaybackUserId,
  isValidSongIdFormat,
  validateAndAuthorizeSongForUser,
  verifyActiveConnectStreamAuthorization,
  verifyPlaybackToken,
} from "@/lib/playback/server-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function inferAudioMimeType(filePathOrUrl: string): string {
  const clean = filePathOrUrl.toLowerCase().split("?")[0];
  if (clean.endsWith(".wav")) return "audio/wav";
  if (clean.endsWith(".flac")) return "audio/flac";
  if (clean.endsWith(".ogg") || clean.endsWith(".opus")) return "audio/ogg";
  if (clean.endsWith(".m4a") || clean.endsWith(".aac")) return "audio/mp4";
  if (clean.endsWith(".webm")) return "audio/webm";
  return "audio/mpeg";
}

function parseRangeHeader(
  rangeHeader: string | null,
  totalSize: number
): { start: number; end: number } | null {
  if (!rangeHeader || !rangeHeader.startsWith("bytes=")) return null;
  const [rawStart, rawEnd] = rangeHeader.replace("bytes=", "").split("-");
  const start = rawStart ? parseInt(rawStart, 10) : 0;
  const end = rawEnd ? parseInt(rawEnd, 10) : totalSize - 1;

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    end >= totalSize ||
    start > end
  ) {
    return null;
  }

  return { start, end };
}

async function handleStreamRequest(
  request: NextRequest,
  songId: string,
  method: "GET" | "HEAD"
) {
  if (!isValidSongIdFormat(songId)) {
    return NextResponse.json(
      { success: false, error: "Invalid song ID.", code: "INVALID_SONG_ID" },
      { status: 400 }
    );
  }

  const connectToken = request.nextUrl.searchParams.get("ct");
  let userId: string | null = null;

  if (connectToken) {
    const connectAuth = await verifyActiveConnectStreamAuthorization(connectToken, songId);
    if (!connectAuth.authorized) {
      return NextResponse.json(
        {
          success: false,
          error: "TuneX Connect stream session expired or disconnected.",
          code: "INVALID_CONNECT_TOKEN",
        },
        { status: 403 }
      );
    }
    userId = connectAuth.userId;
  } else {
    userId = await getAuthenticatedPlaybackUserId();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized. Sign in to stream audio.",
          code: "UNAUTHORIZED",
        },
        { status: 401 }
      );
    }

    const token = request.nextUrl.searchParams.get("pt");
    if (token && !verifyPlaybackToken(token, userId, songId)) {
      return NextResponse.json(
        {
          success: false,
          error: "Playback token expired or invalid.",
          code: "INVALID_PLAYBACK_TOKEN",
        },
        { status: 403 }
      );
    }
  }

  const validated = await validateAndAuthorizeSongForUser(songId, userId);
  if (!validated || !validated.rawAudioUrl) {
    return NextResponse.json(
      {
        success: false,
        error: "Song audio is unavailable.",
        code: "SONG_UNAVAILABLE",
      },
      { status: 404 }
    );
  }

  const targetUrl = validated.rawAudioUrl;
  const rangeHeader = request.headers.get("range");

  // 1. Local public/ file streaming with safe path containment
  if (targetUrl.startsWith("/")) {
    const publicRoot = path.resolve(process.cwd(), "public");
    const resolvedFile = path.resolve(publicRoot, targetUrl.replace(/^\/+/, ""));

    if (!resolvedFile.startsWith(publicRoot + path.sep)) {
      return NextResponse.json({ error: "Invalid media path" }, { status: 403 });
    }

    try {
      const stat = await fs.stat(resolvedFile);
      const totalSize = stat.size;
      const mimeType = inferAudioMimeType(resolvedFile);
      const parsedRange = parseRangeHeader(rangeHeader, totalSize);

      if (parsedRange) {
        const { start, end } = parsedRange;
        const chunkSize = end - start + 1;
        const headers = new Headers({
          "Content-Type": mimeType,
          "Content-Length": String(chunkSize),
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Accept-Ranges": "bytes",
          "Cache-Control": "private, no-store",
        });

        if (method === "HEAD") {
          return new NextResponse(null, { status: 206, headers });
        }

        const handle = await fs.open(resolvedFile, "r");
        try {
          const buffer = Buffer.alloc(chunkSize);
          await handle.read(buffer, 0, chunkSize, start);
          return new NextResponse(buffer, { status: 206, headers });
        } finally {
          await handle.close();
        }
      }

      const headers = new Headers({
        "Content-Type": mimeType,
        "Content-Length": String(totalSize),
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, no-store",
      });

      if (method === "HEAD") {
        return new NextResponse(null, { status: 200, headers });
      }

      const fileBuffer = await fs.readFile(resolvedFile);
      return new NextResponse(fileBuffer, { status: 200, headers });
    } catch (err) {
      console.error("[api/playback/stream] Local file error:", err);
      return NextResponse.json({ error: "Audio file not found" }, { status: 404 });
    }
  }

  // 2. Remote upstream audio stream proxy (Cloudinary / Supabase Storage / CDN)
  let parsedRemote: URL;
  try {
    parsedRemote = new URL(targetUrl);
    if (!["http:", "https:"].includes(parsedRemote.protocol)) {
      return NextResponse.json({ error: "Invalid audio source" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid audio source" }, { status: 400 });
  }

  try {
    const upstreamHeaders: HeadersInit = {};
    if (rangeHeader) {
      upstreamHeaders["Range"] = rangeHeader;
    }

    const upstreamResponse = await fetch(parsedRemote.toString(), {
      method,
      headers: upstreamHeaders,
      cache: "no-store",
    });

    if (!upstreamResponse.ok && upstreamResponse.status !== 206) {
      return NextResponse.json(
        { error: "Upstream audio stream unavailable" },
        { status: upstreamResponse.status === 404 ? 404 : 502 }
      );
    }

    const responseHeaders = new Headers();
    const copyHeaders = [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
      "etag",
      "last-modified",
    ];

    for (const h of copyHeaders) {
      const val = upstreamResponse.headers.get(h);
      if (val) responseHeaders.set(h, val);
    }

    if (!responseHeaders.has("content-type")) {
      responseHeaders.set("content-type", inferAudioMimeType(targetUrl));
    }
    if (!responseHeaders.has("accept-ranges")) {
      responseHeaders.set("accept-ranges", "bytes");
    }
    responseHeaders.set("Cache-Control", "private, no-store");
    if (request.nextUrl.searchParams.get("download") === "1") {
      const safeFileId = songId.replace(/[^a-zA-Z0-9_-]/g, "");
      responseHeaders.set(
        "Content-Disposition",
        `attachment; filename="tunex-${safeFileId || "track"}.audio"`
      );
    }

    return new NextResponse(method === "HEAD" ? null : upstreamResponse.body, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  } catch (err) {
    console.error("[api/playback/stream] Upstream proxy error:", err);
    return NextResponse.json(
      { error: "Failed to stream audio" },
      { status: 502 }
    );
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ songId: string }> }
) {
  const { songId } = await context.params;
  return handleStreamRequest(request, songId, "GET");
}

export async function HEAD(
  request: NextRequest,
  context: { params: Promise<{ songId: string }> }
) {
  const { songId } = await context.params;
  return handleStreamRequest(request, songId, "HEAD");
}
