import { NextRequest, NextResponse } from "next/server";
import { normalizeLanguageCode } from "@/lib/lyrics/languages";
import {
  invalidateWordSyncCache,
  persistWordTimingsToSupabase,
  resolveWordSyncedLyrics,
} from "@/lib/lyrics/wordSyncService";
import type { KaraokeLine } from "@/lib/lyrics/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const songId = searchParams.get("songId")?.trim();
    const language = normalizeLanguageCode(searchParams.get("language") || "original");
    const forceRefresh = searchParams.get("refresh") === "true";

    if (!songId) {
      return NextResponse.json(
        { error: "Missing songId query parameter", code: "MISSING_SONG_ID" },
        { status: 400 }
      );
    }

    const payload = await resolveWordSyncedLyrics({
      songId,
      language,
      forceRefresh,
    });

    return NextResponse.json(payload, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load word-synced lyrics";
    console.error("[api/lyrics/word-sync] GET error:", message);
    return NextResponse.json(
      { error: message, code: "WORD_SYNC_FAILED" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    let body: {
      songId?: string;
      language?: string;
      forceRefresh?: boolean;
      adHocLyrics?: string;
      romanizedLyrics?: string;
      lines?: KaraokeLine[];
    };

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body", code: "INVALID_JSON" },
        { status: 400 }
      );
    }

    const songId = body.songId?.trim();
    const language = normalizeLanguageCode(body.language || "original");

    if (!songId) {
      return NextResponse.json(
        { error: "Missing songId", code: "MISSING_SONG_ID" },
        { status: 400 }
      );
    }

    // Optional explicit persistence of edited word-level lines
    if (Array.isArray(body.lines) && body.lines.length > 0) {
      await invalidateWordSyncCache(songId, language);
      const saved = await persistWordTimingsToSupabase({
        songId,
        language,
        lines: body.lines,
        alignmentSource: "enhanced_lrc",
      });

      return NextResponse.json(
        {
          songId,
          language,
          syncMode: "word",
          alignmentSource: "enhanced_lrc",
          lines: body.lines,
          plainLines: body.lines.map((l) => l.text),
          cached: saved,
          generatedAt: new Date().toISOString(),
        },
        { status: 200 }
      );
    }

    const payload = await resolveWordSyncedLyrics({
      songId,
      language,
      forceRefresh: body.forceRefresh === true,
      adHocLyrics: body.adHocLyrics,
      romanizedLyrics: body.romanizedLyrics,
    });

    return NextResponse.json(payload, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Word alignment failed";
    console.error("[api/lyrics/word-sync] POST error:", message);
    return NextResponse.json(
      { error: message, code: "WORD_SYNC_FAILED" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const songId = searchParams.get("songId")?.trim();
    const language = searchParams.get("language")?.trim();

    if (!songId) {
      return NextResponse.json(
        { error: "Missing songId", code: "MISSING_SONG_ID" },
        { status: 400 }
      );
    }

    await invalidateWordSyncCache(songId, language || undefined);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to invalidate word-sync cache";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
