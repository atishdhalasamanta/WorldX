import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getListeningInsights } from "@/app/actions/listening-insights";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const periodParam = request.nextUrl.searchParams.get("period");
    const period = periodParam === "monthly" ? "monthly" : "yearly";
    const stats = await getListeningInsights(userId, period);

    return NextResponse.json({ success: true, data: stats });
  } catch (error) {
    console.error("[api/user/wrapped] GET error:", error);
    return NextResponse.json({ success: false, error: "Failed to load Wrapped report" }, { status: 500 });
  }
}
