import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { findAdminByEmail } from "@/lib/admin-approval/repository";
import { decryptPassword } from "@/lib/admin-approval/crypto";
import { sendSecretAdminCodeEmail } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const userAgent = req.headers.get("user-agent") || null;

    const limit = rateLimit(`admin-resend-secret:ip:${ip}`, 3, 60 * 60);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many requests. Please try again later.",
        },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid request body." },
        { status: 400 }
      );
    }

    const { email } = body as {
      email?: unknown;
    };

    if (typeof email !== "string") {
      return NextResponse.json(
        { success: false, error: "Invalid input." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    const admin = await findAdminByEmail(cleanEmail);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Admin not found." },
        { status: 404 }
      );
    }

    if (admin.status !== "approved") {
      return NextResponse.json(
        { success: false, message: "Account is not approved." },
        { status: 403 }
      );
    }

    if (!admin.secret_code_encrypted) {
      return NextResponse.json(
        { success: false, message: "No secret code has been generated. Please contact support." },
        { status: 404 }
      );
    }

    if (admin.secret_verification_locked_until && new Date(admin.secret_verification_locked_until).getTime() > Date.now()) {
      return NextResponse.json({ success: false, message: "Verification is locked for 15 minutes after too many failed attempts." }, { status: 429 });
    }

    let plainSecretCode: string;
    try {
      plainSecretCode = decryptPassword(admin.secret_code_encrypted);
    } catch {
      return NextResponse.json(
        { success: false, message: "Unable to resend secret code. Please use Forgot Secret Code." },
        { status: 500 }
      );
    }

    const sent = await sendSecretAdminCodeEmail(admin.email, admin.full_name, plainSecretCode);
    if (!sent) {
      return NextResponse.json({ success: false, message: "Unable to send the verification code." }, { status: 503 });
    }

    await Promise.all([
      supabaseAdmin.rpc("log_admin_event", {
        p_action: "secret_code_resent",
        p_target_user_id: admin.supabase_user_id,
        p_email: admin.email,
        p_detail: { admin_account_id: admin.id },
        p_ip_address: ip,
        p_user_agent: userAgent,
        p_admin_id: admin.id,
      }),
      supabaseAdmin.from("email_history").insert({
        to_email: admin.email,
        subject: "TuneX Admin Secret Code",
        body: "Administrator secret-code resend email",
        status: "sent",
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "A new secret code has been sent to your email.",
    });
  } catch (err) {
    console.error("[admin/resend-secret] unexpected error:", err);
    return NextResponse.json(
      { success: false, message: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
