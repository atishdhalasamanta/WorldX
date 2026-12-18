import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { findAdminByEmail, findPendingRequestByEmail } from "@/lib/admin-approval/repository";

export const runtime = "nodejs";

/**
 * GET /api/admin/status?email=<email>
 *
 * Returns ONLY the trusted approval status for an admin, looked up server-side.
 * Never returns password hashes, tokens, or any privileged data. Used by the
 * registration pending/rejected/approved screens.
 */
export async function GET(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

    const limit = rateLimit(`admin-status:ip:${ip}`, 30, 60 * 60);
    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many requests." },
        { status: 429 }
      );
    }

    const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "Invalid email." },
        { status: 400 }
      );
    }

    const admin = await findAdminByEmail(email);
    if (admin) {
      return NextResponse.json({
        success: true,
        found: true,
        status: admin.status,
        full_name: admin.full_name,
        admin_code: admin.admin_code,
      });
    }

    const request = await findPendingRequestByEmail(email);
    if (request) {
      return NextResponse.json({
        success: true,
        found: true,
        status: request.status,
        full_name: request.full_name,
        request_number: request.request_number,
        created_at: request.created_at,
      });
    }

    return NextResponse.json({ success: true, found: false });
  } catch (err) {
    console.error("[admin/status] unexpected error:", err);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
