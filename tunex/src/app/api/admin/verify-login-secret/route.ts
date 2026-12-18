import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";

import { rateLimit } from "@/lib/rate-limit";
import {
  verifySecretCode,
  generateSixDigitSecretCode,
  hashSecretCode,
} from "@/lib/admin-approval/secret-code";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createEphemeralSupabaseAuthClient } from "@/lib/supabase/ephemeral-auth";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import {
  findAdminByEmail,
  updateAdminLoginCount,
  updateAdminSecretVerified,
  clearLoginSecret,
  incrementLoginSecretAttempts,
  resetLoginSecretAttempts,
  insertLoginHistory,
  setLoginSecret,
} from "@/lib/admin-approval/repository";
import { decryptPassword } from "@/lib/admin-approval/crypto";
import {
  sendSuccessfulAdminLoginEmail,
  sendAdminLoginVerificationEmail,
} from "@/lib/email";
import { createSessionToken, ADMIN_COOKIE_NAME } from "@/lib/admin/session-token";
import { logAdminActivity } from "@/lib/admin-activity";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const userAgent = req.headers.get("user-agent") ?? "unknown";
    const cookieStore = await cookies();

    console.log("[VERIFY] Verify request received from IP:", ip);
    console.log("[VERIFY] User-Agent:", userAgent);
    console.log(
      "[VERIFY] All cookies received:",
      cookieStore
        .getAll()
        .map((c) => c.name)
        .join(", "),
    );
    console.log("[VERIFY] NODE_ENV:", process.env.NODE_ENV);
    console.log("[VERIFY] Request headers host:", req.headers.get("host"));
    console.log(
      "[VERIFY] Request protocol:",
      req.headers.get("x-forwarded-proto") || "http",
    );

    const limit = rateLimit(`admin-verify-login-secret:ip:${ip}`, 15, 15 * 60);
    if (!limit.allowed) {
      console.log("[VERIFY] Rate limit exceeded for IP:", ip);
      return NextResponse.json(
        {
          success: false,
          error: "Rate limit exceeded",
          reason: "Too many failed attempts. Please try again later.",
          possibleCauses: [
            "Multiple failed verification attempts in the last 15 minutes",
          ],
        },
        { status: 429 },
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      console.log("[VERIFY] Invalid request body");
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request body",
          reason: "The request body could not be parsed as JSON.",
          possibleCauses: [
            "Malformed JSON payload",
            "Unexpected request format",
          ],
        },
        { status: 400 },
      );
    }

    const { email, secretCode } = body as {
      email?: unknown;
      secretCode?: unknown;
    };

    if (typeof email !== "string" || typeof secretCode !== "string") {
      console.log(
        "[VERIFY] Invalid input types - email:",
        typeof email,
        "secretCode:",
        typeof secretCode,
      );
      return NextResponse.json(
        {
          success: false,
          error: "Invalid input",
          reason: "Email and secret code must be strings.",
          possibleCauses: [
            "Client-side validation missing",
            "Empty or null payload fields",
          ],
        },
        { status: 400 },
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanSecretCode = secretCode.trim();

    console.log("[VERIFY] Looking up admin for email:", cleanEmail);

    const admin = await findAdminByEmail(cleanEmail);
    if (!admin) {
      console.log("[VERIFY] Admin not found for email:", cleanEmail);
      await verifySecretCode(
        cleanSecretCode,
        "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv",
      );
      await insertLoginHistory({
        admin_id: null,
        email: cleanEmail,
        ip_address: ip,
        user_agent: userAgent,
        status: "failed",
      }).catch((e) =>
        console.error("[admin/verify-login-secret] history insert failed:", e),
      );
      return NextResponse.json(
        {
          success: false,
          error: "Admin not found",
          reason: "No admin account matches the provided email.",
          possibleCauses: [
            "Email not registered as admin",
            "Typo in email address",
            "Account was removed",
            "Challenge cookie may belong to a different account",
          ],
        },
        { status: 401 },
      );
    }

    console.log("[VERIFY] Admin found:", admin.id, "checking lock status");

    const lockedUntil = admin.login_secret_locked_until;
    if (lockedUntil && new Date(lockedUntil).getTime() > Date.now()) {
      console.log("[VERIFY] Account locked until:", lockedUntil);
      return NextResponse.json(
        {
          success: false,
          error: "Account temporarily locked",
          reason: "Too many failed verification attempts.",
          locked: true,
          lockedUntil,
          possibleCauses: [
            "5 or more incorrect verification codes entered",
            "Wait 15 minutes before retrying",
          ],
        },
        { status: 429 },
      );
    }

    const loginSecretHash = admin.login_secret_hash;
    if (!loginSecretHash) {
      console.log(
        "[VERIFY] No login secret hash found for admin:",
        admin.id,
        "- auto-healing by generating new code",
      );
      const plainCode = generateSixDigitSecretCode();
      const codeHash = await hashSecretCode(plainCode);
      const newExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      const { error: secretError } = await setLoginSecret(
        admin.id,
        codeHash,
        newExpiresAt,
      );
      if (secretError) {
        console.error("[VERIFY] Auto-heal setLoginSecret failed:", secretError);
        return NextResponse.json(
          {
            success: false,
            error: "Login secret not initialized",
            reason:
              "login_secret_hash is NULL in database. This account was likely approved before the login secret system was enabled.",
            possibleCauses: [
              "Account approved before verification system was enabled",
              "Approval workflow did not generate login secret",
              "Database migration not applied",
            ],
          },
          { status: 401 },
        );
      }
      console.log(
        "[VERIFY] Auto-heal: New login secret generated and stored for admin:",
        admin.id,
      );
      await sendAdminLoginVerificationEmail(
        admin.email,
        admin.full_name,
        plainCode,
      ).catch((e) =>
        console.error(
          "[admin/verify-login-secret] auto-heal email send failed:",
          e,
        ),
      );
      await logAdminActivity({
        adminId: admin.id,
        action: "login_secret_auto_healed",
        description: "Login secret was auto-healed",
        metadata: { admin_account_id: admin.id },
        ipAddress: ip,
        userAgent: userAgent,
      }).catch((e) =>
        console.error(
          "[admin/verify-login-secret] logAdminActivity failed:",
          e,
        ),
      );

      await supabaseAdmin.rpc("log_admin_event", {
        p_action: "login_secret_auto_healed",
        p_target_user_id: admin.supabase_user_id,
        p_email: admin.email,
        p_detail: { admin_account_id: admin.id },
        p_ip_address: ip,
        p_user_agent: userAgent,
        p_admin_id: admin.id,
      });
      return NextResponse.json({
        success: false,
        error: "New verification code sent",
        message:
          "A new verification code has been sent to your email. Please enter it to continue.",
        codeSent: true,
        attemptsRemaining: 5,
      });
    }

    const expiresAt = admin.login_secret_expires_at;
    if (!expiresAt || new Date(expiresAt).getTime() < Date.now()) {
      console.log(
        "[VERIFY] Login secret expired at:",
        expiresAt,
        "current time:",
        new Date().toISOString(),
      );
      await clearLoginSecret(admin.id).catch((e) =>
        console.error(
          "[admin/verify-login-secret] clear expired secret failed:",
          e,
        ),
      );
      await insertLoginHistory({
        admin_id: admin.id,
        email: cleanEmail,
        ip_address: ip,
        user_agent: userAgent,
        status: "failed",
      }).catch((e) =>
        console.error("[admin/verify-login-secret] history insert failed:", e),
      );
      return NextResponse.json(
        {
          success: false,
          error: "Verification code expired",
          reason: `The login secret expired at ${expiresAt}. Current time: ${new Date().toISOString()}`,
          expired: true,
          attemptsRemaining: 0,
          possibleCauses: [
            "Too much time elapsed between login and verification",
            "Server time skew",
            "Login secret maxAge exceeded (10 minutes)",
          ],
        },
        { status: 401 },
      );
    }

    console.log("[VERIFY] Verifying secret code for admin:", admin.id);
    console.log(
      "[VERIFY] Input code (first 3 chars):",
      cleanSecretCode.substring(0, 3) + "***",
    );
    console.log(
      "[VERIFY] Stored hash (first 20 chars):",
      loginSecretHash.substring(0, 20) + "...",
    );
    console.log("[VERIFY] Calling bcrypt.compare()...");
    const secretCodeOk = await verifySecretCode(
      cleanSecretCode,
      loginSecretHash,
    );
    console.log("[VERIFY] bcrypt.compare() result:", secretCodeOk);
    console.log("[VERIFY] Secret code verification result:", secretCodeOk);

    if (!secretCodeOk) {
      const attempts = (admin.login_secret_attempts ?? 0) + 1;
      console.log("[VERIFY] Incorrect code. Attempt:", attempts, "of 5");

      if (attempts >= 5) {
        const lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        console.log("[VERIFY] Locking account until:", lockedUntil);
        await supabaseAdmin
          .from("admin_accounts")
          .update({
            login_secret_attempts: attempts,
            login_secret_locked_until: lockedUntil,
            updated_at: new Date().toISOString(),
          })
          .eq("id", admin.id);
      } else {
        await incrementLoginSecretAttempts(admin.id).catch((e) =>
          console.error(
            "[admin/verify-login-secret] increment attempts failed:",
            e,
          ),
        );
      }

      await insertLoginHistory({
        admin_id: admin.id,
        email: cleanEmail,
        ip_address: ip,
        user_agent: userAgent,
        status: "failed",
      }).catch((e) =>
        console.error("[admin/verify-login-secret] history insert failed:", e),
      );

      if (attempts >= 5) {
        return NextResponse.json({
          success: false,
          error: "Too many failed attempts",
          message:
            "Too many failed attempts. Verification is locked for 15 minutes.",
          attemptsRemaining: 0,
          locked: true,
          possibleCauses: [
            "5 or more incorrect codes entered",
            "Wait 15 minutes before retrying",
          ],
        });
      }

      const remaining = 5 - attempts;
      return NextResponse.json({
        success: false,
        error: "Incorrect verification code",
        message: "Incorrect verification code.",
        attemptsRemaining: remaining,
        possibleCauses: [
          "Typo in 6-digit code",
          "Code did not match the one sent via email",
          "Expired code (10 minute limit)",
        ],
      });
    }

    console.log(
      "[VERIFY] Secret code verified successfully for admin:",
      admin.id,
    );

    await resetLoginSecretAttempts(admin.id).catch((e) =>
      console.error("[admin/verify-login-secret] reset attempts failed:", e),
    );

    await clearLoginSecret(admin.id).catch((e) =>
      console.error("[admin/verify-login-secret] clear secret failed:", e),
    );

    await updateAdminSecretVerified(admin.id).catch((e) =>
      console.error(
        "[admin/verify-login-secret] update secret verified failed:",
        e,
      ),
    );

    await updateAdminLoginCount(admin.id).catch((e) =>
      console.error(
        "[admin/verify-login-secret] login count update failed:",
        e,
      ),
    );

    const loginTime = new Date().toISOString();
    await supabaseAdmin
      .from("admin_accounts")
      .update({ last_login_at: loginTime })
      .eq("id", admin.id);

    await insertLoginHistory({
      admin_id: admin.id,
      email: cleanEmail,
      ip_address: ip,
      user_agent: userAgent,
      status: "success",
    }).catch((e) =>
      console.error("[admin/verify-login-secret] history insert failed:", e),
    );

    try {
      await logAdminActivity({
        adminId: admin.id,
        action: "admin_login",
        description: "Admin logged in successfully",
        metadata: { secret_code_verified: true, admin_account_id: admin.id },
        ipAddress: ip,
        userAgent: userAgent,
      });

      await logAdminActivity({
        adminId: admin.id,
        action: "secret_code_verified",
        description: "Admin verified secret code and logged in",
        metadata: { admin_account_id: admin.id },
        ipAddress: ip,
        userAgent: userAgent,
      });

      await supabaseAdmin.rpc("log_admin_event", {
        p_action: "secret_code_verified",
        p_target_user_id: admin.supabase_user_id,
        p_email: admin.email,
        p_detail: { admin_account_id: admin.id },
        p_ip_address: ip,
        p_user_agent: userAgent,
        p_admin_id: admin.id,
      });
    } catch (e) {
      console.error("[admin/verify-login-secret] activity logging failed:", e);
    }

    console.log(
      "[VERIFY] Checking for wx_admin_challenge cookie via next/headers",
    );
    const challenge = cookieStore.get("wx_admin_challenge")?.value;
    if (!challenge) {
      console.log(
        "[VERIFY] wx_admin_challenge cookie not found. All cookies:",
        cookieStore
          .getAll()
          .map((c) => c.name)
          .join(", "),
      );
      return NextResponse.json(
        {
          success: false,
          error: "Challenge cookie missing",
          reason:
            "wx_admin_challenge was not found in incoming request cookies",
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
        { status: 401 },
      );
    }

    console.log("[VERIFY] Challenge cookie found. Decrypting...");
    let credentials: { email: string; password: string; expiresAt: string };
    try {
      credentials = JSON.parse(decryptPassword(challenge));
      console.log("[VERIFY] Challenge decrypted for email:", credentials.email);
    } catch (e) {
      console.error("[VERIFY] Failed to decrypt challenge:", e);
      return NextResponse.json(
        {
          success: false,
          error: "Invalid session cookie",
          reason:
            "The login challenge could not be decrypted. It may have been tampered with.",
          possibleCauses: [
            "Cookie value was corrupted",
            "ADMIN_APPROVAL_ENCRYPTION_KEY changed",
            "Cookie tampered manually",
          ],
        },
        { status: 401 },
      );
    }

    if (credentials.email !== cleanEmail) {
      console.log(
        "[VERIFY] Email mismatch in challenge:",
        credentials.email,
        "vs",
        cleanEmail,
      );
      return NextResponse.json(
        {
          success: false,
          error: "Email mismatch in challenge",
          reason: `Challenge email (${credentials.email}) does not match verified email (${cleanEmail}).`,
          possibleCauses: [
            "Multiple login attempts in different tabs",
            "Challenge cookie was overwritten",
            "Session hijacking attempt detected",
          ],
        },
        { status: 401 },
      );
    }

    if (new Date(credentials.expiresAt).getTime() < Date.now()) {
      console.log(
        "[VERIFY] Challenge expired at:",
        credentials.expiresAt,
        "current time:",
        new Date().toISOString(),
      );
      return NextResponse.json(
        {
          success: false,
          error: "Challenge expired",
          reason: `The login challenge expired at ${credentials.expiresAt}. Current time: ${new Date().toISOString()}`,
          possibleCauses: [
            "Too much time elapsed between login and verification",
            "Server time skew",
            "Client clock significantly off",
          ],
        },
        { status: 401 },
      );
    }

    console.log("[VERIFY] Creating Supabase session for:", cleanEmail);
    const ephemeralAuth = createEphemeralSupabaseAuthClient();
    const { data: authData, error: authError } =
      await ephemeralAuth.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });
    if (authError || !authData.session) {
      console.error("[VERIFY] Supabase auth failed:", authError);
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

    console.log("[VERIFY] Session created successfully for:", cleanEmail);

    try {
      const ssrSupabase = await getServerSupabaseClient();
      await ssrSupabase.auth.setSession({
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
      });
    } catch {
      // SSR cookie sync is best-effort
    }

    if (!admin.supabase_user_id && authData.user?.id) {
      try {
        await supabaseAdmin
          .from("admin_accounts")
          .update({
            supabase_user_id: authData.user.id,
            updated_at: new Date().toISOString(),
          })
          .eq("id", admin.id);
        console.log(
          "[VERIFY] Linked admin_accounts.supabase_user_id:",
          authData.user.id,
        );
        admin.supabase_user_id = authData.user.id;
      } catch (linkError) {
        console.error("[VERIFY] Failed to link supabase_user_id:", linkError);
      }
    }

    let recordedSessionId: string | null = null;

    // Record admin session presence
    try {
      console.log("[ADMIN LOGIN] Creating admin session record");

      // Generate ONE secure session ID
      const sessionId = randomUUID();
      recordedSessionId = sessionId;
      console.log(
        "[ADMIN LOGIN] session_id generated:",
        sessionId.substring(0, 8) + "...",
      );

      const now = new Date().toISOString();
      const insertPayload: Record<string, unknown> = {
        admin_id: admin.id,
        user_id: admin.supabase_user_id,
        session_id: sessionId,
        is_online: true,
        login_at: now,
        last_seen: now,
        logout_at: null,
        updated_at: now,
      };

      const { error: sessionError } = await supabaseAdmin
        .from("admin_sessions")
        .insert(insertPayload);

      if (sessionError) {
        console.error(
          "[ADMIN LOGIN] admin_sessions insert failed:",
          sessionError,
        );
        return NextResponse.json(
          {
            success: false,
            error: "Failed to create admin session",
            reason: sessionError.message || "Unable to create session record.",
            possibleCauses: [
              "Database constraint violation",
              "Missing admin_accounts row",
              "Invalid supabase_user_id reference",
            ],
          },
          { status: 500 },
        );
      }

      console.log(
        "[ADMIN LOGIN] admin_sessions insert successful, session_id:",
        sessionId,
      );
      console.log(
        "[ADMIN LOGIN] session_id present in cookie will be:",
        sessionId.substring(0, 8) + "...",
      );
    } catch (e) {
      console.error("[ADMIN LOGIN] Error recording admin session:", e);
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create admin session",
          reason:
            e instanceof Error
              ? e.message
              : "An unexpected error occurred while creating the admin session.",
          possibleCauses: [
            "Server misconfiguration",
            "Database connectivity issue",
            "Foreign key constraint failed",
          ],
        },
        { status: 500 },
      );
    }

    const emailSent = await sendSuccessfulAdminLoginEmail(
      admin.email,
      admin.full_name,
      loginTime,
      ip,
    );
    if (!emailSent) {
      console.error("[VERIFY] success email send failed for", cleanEmail);
    }

    await Promise.all([
      supabaseAdmin.from("email_history").insert({
        to_email: admin.email,
        subject: "Successful Admin Login",
        body: "Administrator successful login notification",
        status: emailSent ? "sent" : "failed",
      }),
    ]);

    // Create admin session token for middleware
    // IMPORTANT: The exact same sessionId must be used in the cookie
    if (!recordedSessionId) {
      console.error(
        "[ADMIN LOGIN] CRITICAL: No session ID available for cookie",
      );
      throw new Error("Session ID not available. Please try again.");
    }

    const sessionToken = createSessionToken(
      authData.user.id,
      admin.role,
      admin.email,
      admin.full_name,
      admin.admin_code,
      24,
      "password",
      recordedSessionId,
    );
    console.log(
      "[ADMIN LOGIN] Admin session token created, sessionId in token:",
      recordedSessionId.substring(0, 8) + "...",
    );

    const response = NextResponse.json({
      success: true,
      message: "Secret code verified. Welcome!",
      admin: {
        id: admin.id,
        full_name: admin.full_name,
        email: admin.email,
        admin_code: admin.admin_code,
        role: admin.role,
        last_login_at: loginTime,
      },
      session: {
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
      },
      sessionId: recordedSessionId,
    });

    // Set the admin session cookie for middleware (non-persistent session cookie: omitted maxAge/expires)
    console.log("[VERIFY] Setting wx_admin_session session cookie");
    response.cookies.set(ADMIN_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
    console.log("[VERIFY] wx_admin_session cookie set successfully");

    response.cookies.delete("wx_admin_challenge");
    console.log("[VERIFY] wx_admin_challenge cookie deleted");

    return response;
  } catch (err) {
    console.error("[VERIFY] unexpected error:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Unexpected server error",
        reason:
          err instanceof Error
            ? err.message
            : "An unexpected error occurred during verification.",
        possibleCauses: [
          "Server misconfiguration",
          "Database connectivity issue",
          "Encryption key missing or invalid",
        ],
      },
      { status: 500 },
    );
  }
}
