import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { findAdminByEmail, clearLoginSecret } from "@/lib/admin-approval/repository";
import { generateSixDigitSecretCode, hashSecretCode } from "@/lib/admin-approval/secret-code";
import { sendAdminLoginVerificationEmail } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const userAgent = req.headers.get("user-agent") ?? "unknown";

    console.log("[admin/login/forgot-secret] Forgot secret request received from IP:", ip);

    const limit = rateLimit(`admin-forgot-login-secret:ip:${ip}`, 5, 15 * 60);
    if (!limit.allowed) {
      console.log("[admin/login/forgot-secret] Rate limit exceeded for IP:", ip);
      return NextResponse.json(
        {
          success: false,
          message: "Too many requests. Please wait and try again.",
        },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      console.log("[admin/login/forgot-secret] Invalid request body");
      return NextResponse.json(
        { success: false, error: "Invalid request body." },
        { status: 400 }
      );
    }

    const { email } = body as {
      email?: unknown;
    };

    if (typeof email !== "string") {
      console.log("[admin/login/forgot-secret] Invalid input type");
      return NextResponse.json(
        { success: false, error: "Invalid input." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    console.log("[admin/login/forgot-secret] Looking up admin for email:", cleanEmail);

    const admin = await findAdminByEmail(cleanEmail);
    if (!admin) {
      console.log("[admin/login/forgot-secret] Admin not found for email:", cleanEmail, "- returning success for security");
      return NextResponse.json(
        { success: true, message: "A new secret code has been sent to your email." }
      );
    }

    console.log("[admin/login/forgot-secret] Admin found:", admin.id, "status:", admin.status);

    if (admin.status !== "approved") {
      console.log("[admin/login/forgot-secret] Admin not approved:", admin.status, "- returning success for security");
      return NextResponse.json(
        { success: true, message: "A new secret code has been sent to your email." }
      );
    }

    console.log("[admin/login/forgot-secret] Clearing old login secret for admin:", admin.id);
    await clearLoginSecret(admin.id).catch((e) =>
      console.error("[admin/login/forgot-secret] clear old secret failed:", e)
    );

    const plainCode = generateSixDigitSecretCode();
    const codeHash = await hashSecretCode(plainCode);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    console.log("[admin/login/forgot-secret] Generated new code for admin:", admin.id, "expires at:", expiresAt);

    const { setLoginSecret } = await import("@/lib/admin-approval/repository");
    const { error: secretError } = await setLoginSecret(admin.id, codeHash, expiresAt);
    if (secretError) {
      console.error("[admin/login/forgot-secret] setLoginSecret failed:", secretError);
      return NextResponse.json(
        { success: false, message: "Unable to process your request. Please try again." },
        { status: 500 }
      );
    }

    console.log("[admin/login/forgot-secret] Login secret set successfully for admin:", admin.id);
    console.log("[admin/login/forgot-secret] Sending new verification email to:", cleanEmail);
    const emailSent = await sendAdminLoginVerificationEmail(admin.email, admin.full_name, plainCode);
    if (!emailSent) {
      console.error("[admin/login/forgot-secret] email send failed for", cleanEmail);
    }

    await Promise.all([
      supabaseAdmin.rpc("log_admin_event", {
        p_action: "login_secret_forgot_reset",
        p_target_user_id: admin.supabase_user_id,
        p_email: admin.email,
        p_detail: { admin_account_id: admin.id },
        p_ip_address: ip,
      }),
      supabaseAdmin.from("email_history").insert({
        to_email: admin.email,
        subject: "TuneX Admin Login Verification",
        body: "Administrator forgot-login-secret reset email",
        status: emailSent ? "sent" : "failed",
      }),
      supabaseAdmin.from("login_history").insert({
        admin_id: admin.id,
        email: admin.email,
        ip_address: ip,
        user_agent: userAgent,
        status: "success",
      }),
    ]);

    console.log("[admin/login/forgot-secret] Forgot secret successful for admin:", admin.id);
    return NextResponse.json({
      success: true,
      message: "A new secret code has been sent to your email.",
    });
  } catch (err) {
    console.error("[admin/login/forgot-secret] unexpected error:", err);
    return NextResponse.json(
      { success: false, message: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
