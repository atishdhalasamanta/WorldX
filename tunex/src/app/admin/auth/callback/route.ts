import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import { getServerSupabaseClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { assertCountryAccess } from "@/lib/security/country-access";
import { createSessionToken, ADMIN_COOKIE_NAME } from "@/lib/admin/session-token";
import {
  findAdminBySupabaseUserId,
  findAdminByEmail,
} from "@/lib/admin-approval/repository";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);

  const code = url.searchParams.get("code");
  const requestId = url.searchParams.get("requestId");

  /*
   * ---------------------------------------------------------
   * Validate OAuth code
   * ---------------------------------------------------------
   */
  if (!code) {
    console.error("[ADMIN GOOGLE CALLBACK] Missing OAuth code");
    redirect("/admin/login?error=missing_code");
  }

  /*
   * ---------------------------------------------------------
   * Country access check
   * ---------------------------------------------------------
   */
  try {
    await assertCountryAccess(request);
  } catch (error) {
    console.error(
      "[ADMIN GOOGLE CALLBACK] Country access blocked:",
      error
    );

    redirect("/admin/login?error=region_blocked");
  }

  try {
    /*
     * -------------------------------------------------------
     * IMPORTANT:
     * Google OAuth is using PKCE.
     *
     * Therefore the OAuth code MUST be exchanged using the
     * request-aware Supabase SSR client.
     *
     * DO NOT use supabaseAdmin.auth.exchangeCodeForSession()
     * here because the service-role client does not have the
     * browser PKCE verifier cookie.
     * -------------------------------------------------------
     */
    const supabase = await getServerSupabaseClient();

    const { data, error } =
      await supabase.auth.exchangeCodeForSession(code);

    if (error || !data?.session) {
      console.error(
        "[ADMIN GOOGLE CALLBACK] Code exchange failed:",
        error
      );

      redirect("/admin/login?error=oauth_failed");
    }

    /*
     * -------------------------------------------------------
     * Get authenticated Supabase user
     * -------------------------------------------------------
     */
    const {
      data: { user: verifiedUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !verifiedUser) {
      console.error(
        "[ADMIN GOOGLE CALLBACK] User verification failed:",
        authError
      );

      redirect("/admin/login?error=invalid_oauth_user");
    }

    /*
     * -------------------------------------------------------
     * Get normalized email
     * -------------------------------------------------------
     */
    const email =
      typeof verifiedUser.email === "string"
        ? verifiedUser.email.trim().toLowerCase()
        : "";

    if (!email) {
      console.error(
        "[ADMIN GOOGLE CALLBACK] Google account has no email"
      );

      redirect("/admin/login?error=no_email");
    }

    console.log(
      "[ADMIN GOOGLE CALLBACK] OAuth user:",
      verifiedUser.id,
      email
    );

    /*
     * -------------------------------------------------------
     * Find existing admin account
     *
     * Google login must NEVER create a new admin account.
     * The Google email must already belong to an admin.
     * -------------------------------------------------------
     */
    let admin = await findAdminBySupabaseUserId(verifiedUser.id);

    if (!admin) {
      admin = await findAdminByEmail(email);
    }

    if (!admin) {
      console.warn(
        "[ADMIN GOOGLE CALLBACK] Admin account not registered:",
        email
      );

      redirect("/admin/login?status=not_registered");
    }

    /*
     * -------------------------------------------------------
     * Prevent account takeover.
     *
     * If this admin account is already linked to a different
     * Supabase user, reject this Google account.
     * -------------------------------------------------------
     */
    if (
      admin.supabase_user_id &&
      admin.supabase_user_id !== verifiedUser.id
    ) {
      console.warn(
        "[ADMIN GOOGLE CALLBACK] Supabase user mismatch:",
        {
          adminId: admin.id,
          existingSupabaseUserId: admin.supabase_user_id,
          incomingSupabaseUserId: verifiedUser.id,
        }
      );

      redirect("/admin/login?status=blocked");
    }

    /*
     * -------------------------------------------------------
     * Link Supabase/Google user to existing admin account
     * -------------------------------------------------------
     */
    if (!admin.supabase_user_id) {
      const { error: linkError } = await supabaseAdmin
        .from("admin_accounts")
        .update({
          supabase_user_id: verifiedUser.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", admin.id);

      if (linkError) {
        console.error(
          "[ADMIN GOOGLE CALLBACK] Failed to link admin account:",
          linkError
        );

        redirect("/admin/login?error=link_failed");
      }

      /*
       * Keep the local object in sync because the session below
       * should use the current Supabase user ID.
       */
      admin.supabase_user_id = verifiedUser.id;
    }

    /*
     * -------------------------------------------------------
     * Admin approval checks
     * -------------------------------------------------------
     */

    if (admin.status === "rejected") {
      console.warn(
        "[ADMIN GOOGLE CALLBACK] Admin account rejected:",
        admin.id
      );

      redirect("/admin/login?status=rejected");
    }

    if (admin.status !== "approved") {
      console.warn(
        "[ADMIN GOOGLE CALLBACK] Admin account not approved:",
        {
          adminId: admin.id,
          status: admin.status,
        }
      );

      redirect(
        requestId
          ? `/admin/request?id=${encodeURIComponent(requestId)}`
          : "/admin/login?status=pending"
      );
    }

    /*
     * -------------------------------------------------------
     * Account status checks
     * -------------------------------------------------------
     */
    if (
      admin.account_status === "suspended" ||
      admin.account_status === "locked"
    ) {
      console.warn(
        "[ADMIN GOOGLE CALLBACK] Admin account blocked:",
        {
          adminId: admin.id,
          accountStatus: admin.account_status,
        }
      );

      redirect("/admin/login?status=blocked");
    }

    /*
     * -------------------------------------------------------
     * Only admin role can access admin dashboard.
     * -------------------------------------------------------
     */
    if (admin.role !== "admin") {
      console.warn(
        "[ADMIN GOOGLE CALLBACK] Invalid admin role:",
        {
          adminId: admin.id,
          role: admin.role,
        }
      );

      redirect("/admin/login?status=forbidden");
    }

    /*
     * -------------------------------------------------------
     * Login timestamp
     * -------------------------------------------------------
     */
    const loginTime = new Date().toISOString();

    /*
     * -------------------------------------------------------
     * CREATE ADMIN APPLICATION SESSION
     *
     * This is required by:
     *
     *   /api/admin/presence/heartbeat
     *
     * The heartbeat validates:
     *
     *   wx_admin_session.sessionId
     *
     * and then looks for:
     *
     *   admin_sessions.session_id
     *
     * -------------------------------------------------------
     */
    const sessionId = crypto.randomUUID();

    console.log(
      "[ADMIN GOOGLE CALLBACK] Creating admin session:",
      `${sessionId.substring(0, 8)}...`
    );

    const { error: sessionInsertError } = await supabaseAdmin
      .from("admin_sessions")
      .insert({
        admin_id: admin.id,
        user_id: verifiedUser.id,
        session_id: sessionId,
        is_online: true,
        login_at: loginTime,
        last_seen: loginTime,
        logout_at: null,
        updated_at: loginTime,
      });

    if (sessionInsertError) {
      console.error(
        "[ADMIN GOOGLE CALLBACK] Failed to create admin session:",
        sessionInsertError
      );

      redirect("/admin/login?error=session_creation_failed");
    }

    /*
     * -------------------------------------------------------
     * Update admin last login
     * -------------------------------------------------------
     */
    const { error: adminUpdateError } = await supabaseAdmin
      .from("admin_accounts")
      .update({
        last_login_at: loginTime,
        updated_at: loginTime,
      })
      .eq("id", admin.id);

    if (adminUpdateError) {
      /*
       * Do not fail an otherwise valid login just because
       * last_login_at could not be updated.
       */
      console.error(
        "[ADMIN GOOGLE CALLBACK] Failed to update last_login_at:",
        adminUpdateError
      );
    }

    /*
     * -------------------------------------------------------
     * CREATE TUNEX ADMIN SESSION TOKEN
     *
     * IMPORTANT:
     * sessionId is passed as the 8th argument.
     *
     * src/proxy.ts already supports:
     *
     *   sessionId?: string
     *
     * and stores it inside the signed token.
     * -------------------------------------------------------
     */
    const sessionToken = createSessionToken(
      verifiedUser.id,
      admin.role,
      admin.email,
      admin.full_name,
      admin.admin_code,
      24,
      "google",
      sessionId
    );

    /*
     * -------------------------------------------------------
     * Set custom TuneX admin session cookie
     * -------------------------------------------------------
     */
    const cookieStore = await cookies();

    cookieStore.set(ADMIN_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    /*
     * -------------------------------------------------------
     * SUCCESS
     * -------------------------------------------------------
     */
    console.log(
      "[ADMIN GOOGLE CALLBACK] Google admin login successful:",
      {
        adminId: admin.id,
        supabaseUserId: verifiedUser.id,
        sessionId: `${sessionId.substring(0, 8)}...`,
        authMethod: "google",
      }
    );

    redirect("/admin/dashboard");
  } catch (error) {
    /*
     * Next.js redirect() throws a special internal error.
     * Re-throw it so redirects continue normally.
     */
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      typeof (error as { digest?: unknown }).digest === "string" &&
      (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }

    console.error(
      "[ADMIN GOOGLE CALLBACK] Unexpected error:",
      error
    );

    redirect("/admin/login?error=oauth_failed");
  }
}