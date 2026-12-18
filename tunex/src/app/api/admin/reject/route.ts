import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import {
  findRequestByToken,
  findAdminIdByEmail,
  updateRequestRejected,
  isExpired,
  rejectPublicAdmin,
} from "@/lib/admin-approval/repository";
import { sendAdminRejectedEmail } from "@/lib/email";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ADMIN_APPROVAL_EMAILS } from "@/lib/admin-approval/config";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";

export const runtime = "nodejs";

const base = () => process.env.NEXT_PUBLIC_APP_URL ?? "";
const redirect = (path: string) =>
  NextResponse.redirect(new URL(path, base()));

/**
 * GET /api/admin/reject?token=<secure_token>
 *
 * Company rejection entrypoint (the red "REJECT ADMIN" email button).
 *
 *   - Missing token                -> /admin/login
 *   - No pending request for token -> /admin/login
 *   - Token expired                -> /admin/login
 */

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

  const limit = rateLimit(`admin-reject:ip:${ip}`, 30, 60 * 60);
  if (!limit.allowed) {
    return redirect("/admin/login");
  }

  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return redirect("/admin/login");
  }

  const request = await findRequestByToken(token);
  if (!request) {
    console.log("[admin/reject] Token not found or already used");
    return redirect("/admin/login");
  }

  if (isExpired(request.approval_token_expires_at)) {
    console.log("[admin/reject] Token expired");
    return redirect("/admin/login");
  }

  if (request.status !== "pending") {
    console.log("[admin/reject] Request not pending, status:", request.status);
    return redirect("/admin/login");
  }

  // Clear the token to prevent reuse (single-use)
  const { error: clearError } = await supabaseAdmin
    .from("admin_requests")
    .update({ 
      approval_token: null,
      approval_token_expires_at: null
    })
    .eq("id", request.id);
  
  if (clearError) {
    console.error("[admin/reject] token clear failed:", clearError);
  }

  // Fetch approver UUID from email to avoid storing email in UUID column
  const approverEmail = ADMIN_APPROVAL_EMAILS[0] ?? "Email Approval";
  const approverId = await findAdminIdByEmail(approverEmail);

  const { error } = await updateRequestRejected(request.id, approverId);
  if (error) {
    console.error("[admin/reject] update failed:", error);
    return redirect("/admin/login");
  }

  // Sync public.admin row to rejected (if auth user exists).
  if (request.supabase_user_id) {
    const { error: publicAdminError } = await rejectPublicAdmin({
      supabase_user_id: request.supabase_user_id,
      rejected_by: approverId,
    });
    if (publicAdminError) {
      console.error("[admin/reject] public.admin sync failed:", publicAdminError);
    }
  }

  // Notify the applicant. This must NOT roll back the DB update if it fails.
  const emailResult = await sendAdminRejectedEmail(request.email, request.full_name);
  if (!emailResult) {
    console.error("[admin/reject] rejection email failed to send");
  } else {
    console.log("[admin/reject] rejection email sent successfully");
  }

  const admin = await getServerAdmin();
  if (admin) {
    await logAdminActivity({
      adminId: admin.id,
      action: "admin_request_rejected",
      description: `Admin request rejected for ${request.email}`,
      metadata: { request_id: request.id, email: request.email },
    });
  }

  console.log("[admin/reject] Admin rejected:", request.email);
  return redirect("/admin/login");
}

