import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getPublicUserProfile } from "@/lib/services/social";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    const targetId = request.nextUrl.searchParams.get("id");
    if (!targetId) {
      return NextResponse.json({ success: false, error: "id is required" }, { status: 400 });
    }

    const profile = await getPublicUserProfile(targetId, userId);
    if (!profile) {
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: profile });
  } catch (error) {
    console.error("[api/social/profile] GET error:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch profile" }, { status: 500 });
  }
}
