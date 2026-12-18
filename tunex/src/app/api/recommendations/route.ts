import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { rateLimit } from "@/lib/rate-limit";
import { getSmartRecommendationsBundle } from "@/lib/services/ai-recommendations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    const rateKey = `recs:${userId || request.headers.get("x-forwarded-for") || "anon"}`;
    const rl = rateLimit(rateKey, 60, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many recommendation requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const { searchParams } = new URL(request.url);
    const seedSongId = searchParams.get("seedSongId");
    const mood = searchParams.get("mood");
    const limitParam = parseInt(searchParams.get("limit") || "12", 10);
    const limit = Number.isFinite(limitParam) ? Math.min(30, Math.max(4, limitParam)) : 12;

    const bundle = await getSmartRecommendationsBundle({
      userId,
      seedSongId,
      mood,
      limit,
    });

    return NextResponse.json({
      success: true,
      data: bundle,
    });
  } catch (error) {
    console.error("[api/recommendations] GET error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to compute recommendations" },
      { status: 500 }
    );
  }
}
