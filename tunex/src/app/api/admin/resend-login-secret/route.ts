import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { findAdminByEmail, clearLoginSecret, setLoginSecret } from "@/lib/admin-approval/repository";
import { generateSixDigitSecretCode, hashSecretCode } from "@/lib/admin-approval/secret-code";
import { sendAdminLoginVerificationEmail } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const userAgent = req.headers.get("user-agent") ?? "unknown";

    console.log("[RESEND] Resend request received from IP:", ip);
    console.log("[RESEND] User-Agent:", userAgent);

    const limit = rateLimit(`admin-resend-login-secret:ip:${ip}`, 3, 60 * 60);
    if (!limit.allowed) {
      console.log("[RESEND] Rate limit exceeded for IP:", ip);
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
      console.log("[RESEND] Invalid request body");
      return NextResponse.json(
        { success: false, error: "Invalid request body." },
        { status: 400 }
      );
    }

    const { email } = body as {
      email?: unknown;
    };

    if (typeof email !== "string") {
      console.log("[RESEND] Invalid input type - email:", typeof email);
      return NextResponse.json(
        { success: false, error: "Invalid input." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    console.log("[RESEND] Looking up admin for email:", cleanEmail);

    const admin = await findAdminByEmail(cleanEmail);
    if (!admin) {
      console.log("[RESEND] Admin not found for email:", cleanEmail);
      return NextResponse.json(
        { success: false, reason: "Admin not found", message: "Admin not found." },
        { status: 404 }
      );
    }

    console.log("[RESEND] Admin found:", admin.id, "status:", admin.status);

    if (admin.status !== "approved") {
      console.log("[RESEND] Account not approved:", admin.status);
      return NextResponse.json(
        { success: false, reason: "Account not approved", message: "Account is not approved." },
        { status: 403 }
      );
    }

    if (!admin.login_secret_hash) {
      console.log("[RESEND] No login secret hash found for admin:", admin.id, "- auto-generating new code");
      const plainCode = generateSixDigitSecretCode();
      const codeHash = await hashSecretCode(plainCode);
      const newExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      const { error: secretError } = await setLoginSecret(admin.id, codeHash, newExpiresAt);
      if (secretError) {
        console.error("[RESEND] Auto-heal setLoginSecret failed:", secretError);
        return NextResponse.json(
          { success: false, reason: "No verification code in progress", message: "No verification code in progress. Please sign in again." },
          { status: 404 }
        );
      }
      console.log("[RESEND] Auto-heal: New login secret generated and stored for admin:", admin.id);
      const emailSent = await sendAdminLoginVerificationEmail(admin.email, admin.full_name, plainCode).catch((e) => {
        console.error("[RESEND] auto-heal email send failed:", e);
        return false;
      });
      if (!emailSent) {
        console.error("[RESEND] auto-heal email send failed for", admin.email);
      }
      try {
        await supabaseAdmin.from("email_history").insert({
          to_email: admin.email,
          subject: "TuneX Admin Login Verification",
          body: "Administrator login verification code auto-heal resend",
          status: emailSent ? "sent" : "failed",
        });
      } catch (e) {
        console.error("[RESEND] auto-heal email history insert failed:", e);
      }
      return NextResponse.json({
        success: true,
        message: "A new verification code has been sent to your email.",
        codeSent: true,
      });
    }

    const lockedUntil = admin.login_secret_locked_until;
    if (lockedUntil && new Date(lockedUntil).getTime() > Date.now()) {
      console.log("[RESEND] Account locked until:", lockedUntil);
      return NextResponse.json(
        { success: false, reason: "Account locked", message: "Verification is locked for 15 minutes after too many failed attempts." },
        { status: 429 }
      );
    }

    const expiresAt = admin.login_secret_expires_at;
    if (!expiresAt || new Date(expiresAt).getTime() < Date.now()) {
      console.log("[RESEND] Login secret expired at:", expiresAt, "current time:", new Date().toISOString());
      return NextResponse.json(
        { success: false, reason: "OTP expired", message: "Verification code has expired. Please sign in again." },
        { status: 401 }
      );
    }

    console.log("[RESEND] Clearing old login secret for admin:", admin.id);
    await clearLoginSecret(admin.id).catch((e) =>
      console.error("[admin/resend-login-secret] clear old secret failed:", e)
    );

    const plainCode = generateSixDigitSecretCode();
    const codeHash = await hashSecretCode(plainCode);
    const newExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    console.log("[RESEND] Generated new code for admin:", admin.id, "expires at:", newExpiresAt);

    const { error: updateError } = await setLoginSecret(admin.id, codeHash, newExpiresAt);
    if (updateError) {
      console.error("[RESEND] setLoginSecret failed:", updateError);
      return NextResponse.json(
        { success: false, reason: "Failed to generate new code", message: "Unable to resend verification code. Please try again." },
        { status: 500 }
      );
    }

    console.log("[RESEND] Sending new verification email to:", cleanEmail);
    const emailSent = await sendAdminLoginVerificationEmail(admin.email, admin.full_name, plainCode);
    if (!emailSent) {
      console.error("[RESEND] email send failed for", cleanEmail);
    }

    await Promise.all([
      supabaseAdmin.rpc("log_admin_event", {
        p_action: "login_secret_resent",
        p_target_user_id: admin.supabase_user_id,
        p_email: admin.email,
        p_detail: { admin_account_id: admin.id },
        p_ip_address: ip,
      }),
      supabaseAdmin.from("email_history").insert({
        to_email: admin.email,
        subject: "TuneX Admin Login Verification",
        body: "Administrator login verification code resend",
        status: emailSent ? "sent" : "failed",
      }),
    ]);

    console.log("[RESEND] Resend successful for admin:", admin.id);
    return NextResponse.json({
      success: true,
      message: "A new verification code has been sent to your email.",
    });
  } catch (err) {
    console.error("[RESEND] unexpected error:", err);
    return NextResponse.json(
      { success: false, message: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
