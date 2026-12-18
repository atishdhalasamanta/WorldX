import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { toggleUserFollow } from "@/lib/services/social";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as { targetUserId?: string } | null;
    const targetUserId = body?.targetUserId?.trim();
    if (!targetUserId) {
      return NextResponse.json({ success: false, error: "targetUserId is required" }, { status: 400 });
    }
    if (targetUserId === userId) {
      return NextResponse.json({ success: false, error: "You cannot follow yourself" }, { status: 400 });
    }

    const result = await toggleUserFollow(userId, targetUserId);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("[api/social/follow] POST error:", error);
    return NextResponse.json({ success: false, error: "Failed to update follow status" }, { status: 500 });
  }
}
