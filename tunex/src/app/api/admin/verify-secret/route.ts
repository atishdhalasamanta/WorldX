import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

import { rateLimit } from "@/lib/rate-limit";
import { verifySecretCode } from "@/lib/admin-approval/secret-code";
import {
  supabaseAdmin,
} from "@/lib/supabase/admin";
import { createEphemeralSupabaseAuthClient } from "@/lib/supabase/ephemeral-auth";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import {
  findAdminByEmail,
  updateSecretCodeVerified,
  resetFailedSecretAttempts,
  updateAdminLoginCount,
  insertLoginHistory,
} from "@/lib/admin-approval/repository";
import { decryptPassword } from "@/lib/admin-approval/crypto";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const userAgent = req.headers.get("user-agent") ?? "unknown";
    const cookieStore = await cookies();

    console.log("[VERIFY-SECRET] Verify request received from IP:", ip);
    console.log("[VERIFY-SECRET] All cookies received:", cookieStore.getAll().map((c) => c.name).join(", "));

    const limit = rateLimit(`admin-verify-secret:ip:${ip}`, 15, 15 * 60);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Rate limit exceeded",
          reason: "Too many attempts. Please try again later.",
          possibleCauses: [
            "Multiple failed verification attempts in the last 15 minutes",
          ],
        },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request body",
          reason: "The request body could not be parsed as JSON.",
          possibleCauses: ["Malformed JSON payload", "Unexpected request format"],
        },
        { status: 400 }
      );
    }

    const { email, secretCode } = body as {
      email?: unknown;
      secretCode?: unknown;
    };

    if (typeof email !== "string" || typeof secretCode !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid input",
          reason: "Email and secret code must be strings.",
          possibleCauses: ["Client-side validation missing", "Empty or null payload fields"],
        },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanSecretCode = secretCode.trim();

    const genericFail = NextResponse.json(
      {
        success: false,
        error: "Incorrect secret code",
        reason: "The verification code did not match our records.",
        possibleCauses: [
          "Typo in secret code",
          "Wrong permanent secret code",
          "Account secret not configured",
        ],
      },
      { status: 401 }
    );

    const admin = await findAdminByEmail(cleanEmail);
    if (!admin) {
      await verifySecretCode(cleanSecretCode, "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
      await insertLoginHistory({
        admin_id: null,
        email: cleanEmail,
        ip_address: ip,
        user_agent: userAgent,
        status: "failed",
      }).catch((e) => console.error("[admin/verify-secret] history insert failed:", e));
      return genericFail;
    }

    const lockedUntil = admin.secret_verification_locked_until;
    if (lockedUntil && new Date(lockedUntil).getTime() > Date.now()) {
      return NextResponse.json(
        {
          success: false,
          error: "Account temporarily locked",
          reason: "Too many failed verification attempts.",
          locked: true,
          lockedUntil,
          possibleCauses: [
            "5 or more incorrect verification attempts",
            "Wait 15 minutes before retrying",
          ],
        },
        { status: 429 }
      );
    }

    const secretCodeOk = await verifySecretCode(
      cleanSecretCode,
      admin.secret_code_hash ?? ""
    );

    if (!secretCodeOk) {
      const attempts = (admin.failed_secret_attempts ?? 0) + 1;
      const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
      await supabaseAdmin.from("admin_accounts").update({
        failed_secret_attempts: attempts,
        last_secret_attempt_at: new Date().toISOString(),
        secret_verification_locked_until: lockedUntil,
        updated_at: new Date().toISOString(),
      }).eq("id", admin.id);
      await insertLoginHistory({
        admin_id: admin.id,
        email: cleanEmail,
        ip_address: ip,
        user_agent: userAgent,
        status: "failed",
      }).catch((e) => console.error("[admin/verify-secret] history insert failed:", e));

      if (attempts >= 5) {
        return NextResponse.json({
          success: false,
          error: "Too many failed attempts",
          message: "Too many failed attempts. Verification is locked for 15 minutes.",
          attemptsRemaining: 0,
          locked: true,
          possibleCauses: [
            "5 or more incorrect secret codes",
            "Wait 15 minutes before retrying",
          ],
        });
      }

      const remaining = 5 - attempts;
      return NextResponse.json({
        success: false,
        error: "Incorrect secret code",
        message: "Incorrect secret code.",
        attemptsRemaining: remaining,
        possibleCauses: [
          "Typo in permanent secret code",
          "Wrong secret code",
          "Forgot permanent secret code",
        ],
      });
    }

    await updateSecretCodeVerified(admin.id).catch((e) =>
      console.error("[admin/verify-secret] update secret code verified failed:", e)
    );

    await resetFailedSecretAttempts(admin.id).catch((e) =>
      console.error("[admin/verify-secret] reset failed secret attempts failed:", e)
    );

    await updateAdminLoginCount(admin.id).catch((e) =>
      console.error("[admin/verify-secret] login count update failed:", e)
    );

    await insertLoginHistory({
      admin_id: admin.id,
      email: cleanEmail,
      ip_address: ip,
      user_agent: userAgent,
      status: "success",
    }).catch((e) => console.error("[admin/verify-secret] history insert failed:", e));
    await supabaseAdmin.rpc("log_admin_event", {
      p_action: "secret_code_verified",
      p_target_user_id: null,
      p_email: admin.email,
      p_detail: { admin_account_id: admin.id },
      p_ip_address: ip,
      p_user_agent: userAgent,
      p_admin_id: admin.id,
    });

    console.log("[VERIFY-SECRET] Checking for wx_admin_challenge cookie");
    const challenge = cookieStore.get("wx_admin_challenge")?.value;
    if (!challenge) {
      console.log("[VERIFY-SECRET] wx_admin_challenge cookie not found. All cookies:", cookieStore.getAll().map((c) => c.name).join(", "));
      return NextResponse.json(
        {
          success: false,
          error: "Challenge cookie missing",
          reason: "wx_admin_challenge was not found in incoming request cookies",
          possibleCauses: [
            "Cookie never created",
            "Cookie expired (10 minute maxAge)",
            "credentials: include missing on fetch",
            "Secure cookie blocked on HTTP",
            "SameSite policy blocked cookie",
            "Middleware removed cookie",
            "Cookie path mismatch",
            "Cookie domain mismatch",
            "Browser blocked third-party cookie",
          ],
        },
        { status: 401 }
      );
    }

    let credentials: { email: string; password: string; expiresAt: string };
    try {
      credentials = JSON.parse(decryptPassword(challenge));
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid session cookie",
          reason: "The login challenge could not be decrypted. It may have been tampered with.",
          possibleCauses: [
            "Cookie value was corrupted",
            "ADMIN_APPROVAL_ENCRYPTION_KEY changed",
            "Cookie tampered manually",
          ],
        },
        { status: 401 }
      );
    }
    if (credentials.email !== cleanEmail || new Date(credentials.expiresAt).getTime() < Date.now()) {
      return NextResponse.json(
        {
          success: false,
          error: "Challenge expired or email mismatch",
          reason: "The login challenge is invalid or expired.",
          possibleCauses: [
            "Cookie expired",
            "Email mismatch",
            "Multiple login sessions",
          ],
        },
        { status: 401 }
      );
    }

    const ephemeralAuth = createEphemeralSupabaseAuthClient();
    const { data: authData, error: authError } = await ephemeralAuth.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });
    if (authError || !authData.session) {
      return NextResponse.json(
        {
          success: false,
          error: "Supabase auth failed",
          reason: authError?.message || "Unable to create your secure session.",
          possibleCauses: [
            "Supabase service temporarily unavailable",
            "Admin account not synced with Supabase Auth",
            "Password changed since login",
            "Supabase credentials expired",
          ],
        },
        { status: 401 }
      );
    }

    try {
      const ssrSupabase = await getServerSupabaseClient();
      await ssrSupabase.auth.setSession({
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
      });
    } catch {
      // SSR cookie sync is best-effort
    }

    const response = NextResponse.json({
      success: true,
      message: "Secret code verified. Welcome!",
      admin: {
        id: admin.id,
        full_name: admin.full_name,
        email: admin.email,
        admin_code: admin.admin_code,
        role: admin.role,
        last_login_at: admin.last_login_at,
      },
      session: {
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
      },
    });

    response.cookies.delete("wx_admin_challenge");

    return response;
  } catch (err) {
    console.error("[admin/verify-secret] unexpected error:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Unexpected server error",
        reason: err instanceof Error ? err.message : "An unexpected error occurred during verification.",
        possibleCauses: [
          "Server misconfiguration",
          "Database connectivity issue",
          "Encryption key missing or invalid",
        ],
      },
      { status: 500 }
    );
  }
}
