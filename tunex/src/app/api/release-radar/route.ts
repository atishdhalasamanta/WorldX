import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getReleaseRadarData, getCatalogueArtists } from "@/lib/release-radar/repository";
import type { ReleaseRadarTab, ReleaseRadarSort } from "@/types/release-radar";

export const runtime = "nodejs";

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);

    const tab = (searchParams.get("tab") || "new") as ReleaseRadarTab;
    const type = (searchParams.get("type") || "all") as "all" | "single" | "album";
    const search = searchParams.get("search") || undefined;
    const sort = (searchParams.get("sort") || undefined) as ReleaseRadarSort | undefined;
    const artistId = searchParams.get("artistId") || undefined;
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.max(1, Math.min(60, parseInt(searchParams.get("limit") || "24", 10) || 24));

    const [radarData, artists] = await Promise.all([
      getReleaseRadarData(
        {
          tab,
          type,
          search,
          sort,
          artistId,
          startDate,
          endDate,
          page,
          limit,
        },
        userId
      ),
      getCatalogueArtists(userId),
    ]);

    return ok({
      ...radarData,
      artists,
    });
  } catch (err) {
    console.error("[api/release-radar] GET error:", err);
    return fail("Failed to fetch release radar data.", 500);
  }
}
