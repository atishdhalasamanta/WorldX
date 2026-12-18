import "server-only";

import { NextRequest, NextResponse } from "next/server";

export interface AdminSessionInfo {
  id: string;
  email: string;
  name: string;
  role: string;
  admin_code: string;
  auth_method: string;
}

/**
 * Validate the admin session via the existing `/api/admin/session` endpoint.
 * The session itself is stored in the `wx_admin_session` cookie and verified
 * by middleware (`src/proxy.ts`). We re-validate here so each API route can
 * reject requests that bypass the middleware (e.g. internal curl, tests).
 */
export async function validateAdminSession(
  req: NextRequest
): Promise<AdminSessionInfo | null> {
  try {
    const cookieHeader = req.headers.get("cookie") || "";
    const sessionRes = await fetch(`${req.nextUrl.origin}/api/admin/session`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });
    if (!sessionRes.ok) return null;
    const sessionData = await sessionRes.json();
    if (!sessionData.success || !sessionData.admin) return null;
    return sessionData.admin as AdminSessionInfo;
  } catch {
    return null;
  }
}

export function adminUnauthorized() {
  return NextResponse.json(
    { success: false, error: "Unauthorized" },
    { status: 401 }
  );
}
