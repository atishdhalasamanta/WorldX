import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSocialDirectory } from "@/lib/services/social";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId } = await auth();
    const data = await getSocialDirectory(userId);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("[api/social/feed] GET error:", error);
    return NextResponse.json({ success: false, error: "Failed to load social feed" }, { status: 500 });
  }
}
