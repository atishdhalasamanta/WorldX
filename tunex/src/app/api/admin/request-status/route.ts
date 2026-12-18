import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { findRequestById } from "@/lib/admin-approval/repository";

export const runtime = "nodejs";

/** Returns only the fields required by the waiting screen. */
export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!rateLimit(`admin-request-status:ip:${ip}`, 60, 60 * 60).allowed) {
    return NextResponse.json({ success: false, error: "Too many requests." }, { status: 429 });
  }

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ success: false, error: "Invalid request id." }, { status: 400 });
  }

  const request = await findRequestById(id);
  if (!request) {
    return NextResponse.json({ success: true, found: false });
  }

  return NextResponse.json({
    success: true,
    found: true,
    status: request.status,
    rejection_reason: request.rejection_reason ?? null,
  });
}
