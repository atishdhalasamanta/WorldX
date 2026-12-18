import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { verifyPassword } from "@/lib/admin-approval/password";
import {
  findAdminByEmail,
  findPendingRequestByEmail,
  incrementAdminFailedAttempts,
  resetAdminFailedAttempts,
  insertLoginHistory,
  incrementFailedLogin,
} from "@/lib/admin-approval/repository";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createEphemeralSupabaseAuthClient } from "@/lib/supabase/ephemeral-auth";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { getClientIP } from "@/lib/ip-geolocation";
import {
  logAdminActivity,
} from "@/lib/admin-activity";
import {
  isBlockedCountry,
  getCountryFromRequest,
} from "@/lib/security/country-access";
import {
  createSessionToken,
  ADMIN_COOKIE_NAME,
} from "@/lib/admin/session-token";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

/**
 * POST /api/admin/login
 *
 * ADMIN LOGIN FLOW
 *
 * Email
 *   +
 * Password
 *   ↓
 * Supabase Auth
 *   ↓
 * admin_accounts status check
 *   ↓
 * admin_sessions
 *   ↓
 * wx_admin_session cookie
 *   ↓
 * Dashboard
 *
 * IMPORTANT:
 * Secret code is NOT part of this login flow.
 *
 * Secret code is generated and emailed during
 * registration/approval only.
 */
export async function POST(
  req: NextRequest
) {
  try {
    /*
     * ==========================================================
     * REQUEST INFORMATION
     * ==========================================================
     */
    const ip =
      await getClientIP(req);

    const userAgent =
      req.headers.get(
        "user-agent"
      ) || "unknown";

    console.log(
      "[LOGIN] Login request received from IP:",
      ip
    );

    /*
     * ==========================================================
     * RATE LIMIT
     * ==========================================================
     */
    const limit =
      rateLimit(
        `admin-login:ip:${ip}`,
        10,
        15 * 60
      );

    if (!limit.allowed) {
      console.log(
        "[LOGIN] Rate limit exceeded:",
        ip
      );

      try {
        await insertLoginHistory({
          admin_id: null,
          email: "unknown",
          ip_address: ip,
          user_agent:
            userAgent,
          status: "blocked",
        });
      } catch (error) {
        console.error(
          "[admin/login] Blocked history insert failed:",
          error
        );
      }

      return NextResponse.json(
        {
          success: false,
          status: "blocked",
          message:
            "Too many attempts. Please try again later.",
        },
        {
          status: 429,
        }
      );
    }

    /*
     * ==========================================================
     * PARSE BODY
     * ==========================================================
     */
    let body: unknown;

    try {
      body =
        await req.json();
    } catch {
      console.log(
        "[LOGIN] Invalid request body"
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Invalid request body.",
        },
        {
          status: 400,
        }
      );
    }

    const {
      email,
      password,
    } =
      body as {
        email?: unknown;
        password?: unknown;
      };

    /*
     * ==========================================================
     * INPUT VALIDATION
     * ==========================================================
     */
    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      console.log(
        "[LOGIN] Invalid input types:",
        {
          email:
            typeof email,
          password:
            typeof password,
        }
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Invalid input.",
        },
        {
          status: 400,
        }
      );
    }

    const cleanEmail =
      email
        .trim()
        .toLowerCase();

    if (
      !cleanEmail ||
      !password
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Email and password are required.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * ==========================================================
     * COUNTRY RESTRICTION
     * ==========================================================
     */
    try {
      const countryCode =
        await getCountryFromRequest(
          req
        );

      if (
        isBlockedCountry(
          countryCode
        )
      ) {
        console.log(
          "[LOGIN] Blocked login from country:",
          countryCode
        );

        try {
          await insertLoginHistory({
            admin_id: null,
            email:
              cleanEmail,
            ip_address:
              ip,
            user_agent:
              userAgent,
            status:
              "blocked",
          });
        } catch {
          // Ignore history failure.
        }

        return NextResponse.json(
          {
            success: false,
            message:
              "Access denied. This service is not available in your region.",
          },
          {
            status: 403,
          }
        );
      }
    } catch (error) {
      console.error(
        "[LOGIN] Country check failed:",
        error
      );
    }

    /*
     * Generic failure prevents account enumeration.
     */
    const genericFail =
      NextResponse.json(
        {
          success: false,
          message:
            "Invalid email or password.",
        },
        {
          status: 401,
        }
      );

    /*
     * ==========================================================
     * FIND ADMIN ACCOUNT
     * ==========================================================
     */
    console.log(
      "[LOGIN] Looking up admin:",
      cleanEmail
    );

    const admin =
      await findAdminByEmail(
        cleanEmail
      );

    /*
     * ==========================================================
     * ADMIN NOT FOUND
     * ==========================================================
     */
    if (!admin) {
      console.log(
        "[LOGIN] Admin not found:",
        cleanEmail
      );

      const pendingRequest =
        await findPendingRequestByEmail(
          cleanEmail
        );

      if (pendingRequest) {
        console.log(
          "[LOGIN] Pending request found:",
          cleanEmail
        );

        try {
          await insertLoginHistory({
            admin_id: null,
            email:
              cleanEmail,
            ip_address:
              ip,
            user_agent:
              userAgent,
            status:
              "failed",
          });
        } catch (error) {
          console.error(
            "[admin/login] Pending history insert failed:",
            error
          );
        }

        return NextResponse.json(
          {
            success: false,
            status:
              "pending",
            message:
              "Your registration request is pending approval.",
          },
          {
            status: 401,
          }
        );
      }

      /*
       * Dummy verification to reduce timing differences.
       */
      try {
        await verifyPassword(
          password,
          "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv"
        );
      } catch {
        // Intentionally ignored.
      }

      try {
        await incrementFailedLogin(
          ip
        );
      } catch (error) {
        console.error(
          "[admin/login] Failed login tracking failed:",
          error
        );
      }

      try {
        await insertLoginHistory({
          admin_id: null,
          email:
            cleanEmail,
          ip_address:
            ip,
          user_agent:
            userAgent,
          status:
            "failed",
        });
      } catch (error) {
        console.error(
          "[admin/login] History insert failed:",
          error
        );
      }

      return genericFail;
    }

    console.log(
      "[LOGIN] Admin found:",
      {
        id: admin.id,
        email:
          admin.email,
        status:
          admin.status,
        account_status:
          admin.account_status,
        supabase_user_id:
          admin.supabase_user_id,
      }
    );

    /*
     * ==========================================================
     * PENDING
     * ==========================================================
     */
    if (
      admin.status ===
      "pending"
    ) {
      try {
        await insertLoginHistory({
          admin_id:
            admin.id,
          email:
            cleanEmail,
          ip_address:
            ip,
          user_agent:
            userAgent,
          status:
            "failed",
        });
      } catch (error) {
        console.error(
          "[admin/login] Pending history insert failed:",
          error
        );
      }

      return NextResponse.json(
        {
          success: false,
          status:
            "pending",
          message:
            "Your registration request is pending approval.",
        },
        {
          status: 401,
        }
      );
    }

    /*
     * ==========================================================
     * REJECTED
     * ==========================================================
     */
    if (
      admin.status ===
      "rejected"
    ) {
      try {
        await insertLoginHistory({
          admin_id:
            admin.id,
          email:
            cleanEmail,
          ip_address:
            ip,
          user_agent:
            userAgent,
          status:
            "failed",
        });
      } catch (error) {
        console.error(
          "[admin/login] Rejected history insert failed:",
          error
        );
      }

      return NextResponse.json(
        {
          success: false,
          status:
            "rejected",
          message:
            "Your registration request has been rejected.",
        },
        {
          status: 401,
        }
      );
    }

    /*
     * ==========================================================
     * SUSPENDED / LOCKED
     * ==========================================================
     */
    if (
      admin.account_status ===
        "suspended" ||
      admin.account_status ===
        "locked"
    ) {
      console.log(
        "[LOGIN] Admin account blocked:",
        admin.account_status
      );

      try {
        await insertLoginHistory({
          admin_id:
            admin.id,
          email:
            cleanEmail,
          ip_address:
            ip,
          user_agent:
            userAgent,
          status:
            "blocked",
        });
      } catch (error) {
        console.error(
          "[admin/login] Blocked history insert failed:",
          error
        );
      }

      return NextResponse.json(
        {
          success: false,
          status:
            "blocked",
          message:
            "Your account has been suspended. Please contact support.",
        },
        {
          status: 403,
        }
      );
    }

    /*
     * ==========================================================
     * SUPABASE AUTH PASSWORD LOGIN
     *
     * NO SECRET CODE HERE.
     * ==========================================================
     */
    console.log(
      "[LOGIN] Supabase password authentication started:",
      cleanEmail
    );

    const ephemeralAuth = createEphemeralSupabaseAuthClient();
    const {
      data: authData,
      error: authError,
    } =
      await ephemeralAuth.auth.signInWithPassword(
        {
          email:
            cleanEmail,
          password,
        }
      );

    if (authData?.session && !authError) {
      try {
        const ssrSupabase = await getServerSupabaseClient();
        await ssrSupabase.auth.setSession({
          access_token: authData.session.access_token,
          refresh_token: authData.session.refresh_token,
        });
      } catch {
        // SSR cookie sync is best-effort alongside wx_admin_session
      }
    }

    const passwordOk =
      Boolean(
        authData?.session &&
        !authError
      );

    const authUserId =
      authData?.user?.id ??
      null;

    const authSession =
      authData?.session ??
      null;

    /*
     * Detailed diagnostic logging.
     *
     * Do NOT log the password.
     */
    console.log(
      "[LOGIN] Supabase authentication result:",
      {
        success:
          passwordOk,
        userId:
          authUserId,
        error:
          authError
            ? {
                message:
                  authError.message,
                code:
                  authError.code,
                status:
                  authError.status,
              }
            : null,
      }
    );

    /*
     * ==========================================================
     * PASSWORD FAILURE
     * ==========================================================
     */
    if (
      !passwordOk ||
      !authUserId ||
      !authSession
    ) {
      console.log(
        "[LOGIN] Password verification failed:",
        {
          email:
            cleanEmail,
          authError:
            authError?.message ??
            "No Supabase session returned.",
        }
      );

      try {
        await incrementAdminFailedAttempts(
          admin.id
        );
      } catch (error) {
        console.error(
          "[admin/login] Increment failed attempts failed:",
          error
        );
      }

      try {
        await incrementFailedLogin(
          ip
        );
      } catch (error) {
        console.error(
          "[admin/login] Failed login tracking failed:",
          error
        );
      }

      try {
        await insertLoginHistory({
          admin_id:
            admin.id,
          email:
            cleanEmail,
          ip_address:
            ip,
          user_agent:
            userAgent,
          status:
            "failed",
        });
      } catch (error) {
        console.error(
          "[admin/login] Failed history insert failed:",
          error
        );
      }

      return genericFail;
    }

    /*
     * ==========================================================
     * VERIFY AUTH USER IS THE SAME USER LINKED TO ADMIN
     * ==========================================================
     */
    if (
      admin.supabase_user_id &&
      admin.supabase_user_id !==
        authUserId
    ) {
      console.error(
        "[LOGIN] Supabase Auth user does not match admin account:",
        {
          adminId:
            admin.id,
          expected:
            admin.supabase_user_id,
          received:
            authUserId,
        }
      );

      try {
        await insertLoginHistory({
          admin_id:
            admin.id,
          email:
            cleanEmail,
          ip_address:
            ip,
          user_agent:
            userAgent,
          status:
            "failed",
        });
      } catch (error) {
        console.error(
          "[admin/login] Identity mismatch history failed:",
          error
        );
      }

      return genericFail;
    }

    /*
     * If the admin record somehow has no linked Auth ID,
     * repair the relationship after successful password auth.
     */
    if (
      !admin.supabase_user_id
    ) {
      console.log(
        "[LOGIN] Admin has no supabase_user_id. Linking Auth user:",
        authUserId
      );

      const {
        error:
          linkError,
      } =
        await supabaseAdmin
          .from(
            "admin_accounts"
          )
          .update({
            supabase_user_id:
              authUserId,
            updated_at:
              new Date().toISOString(),
          })
          .eq(
            "id",
            admin.id
          );

      if (linkError) {
        console.error(
          "[LOGIN] Failed to link Auth user to admin:",
          linkError
        );

        return genericFail;
      }
    }

    console.log(
      "[LOGIN] Password verified successfully:",
      cleanEmail
    );

    /*
     * ==========================================================
     * RESET FAILED ATTEMPTS
     * ==========================================================
     */
    try {
      await resetAdminFailedAttempts(
        admin.id
      );
    } catch (error) {
      console.error(
        "[admin/login] Reset failed attempts failed:",
        error
      );
    }

    /*
     * ==========================================================
     * LOGIN HISTORY
     * ==========================================================
     */
    try {
      await insertLoginHistory({
        admin_id:
          admin.id,
        email:
          cleanEmail,
        ip_address:
          ip,
        user_agent:
          userAgent,
        status:
          "success",
      });
    } catch (error) {
      console.error(
        "[admin/login] Login history insert failed:",
        error
      );
    }

    /*
     * ==========================================================
     * CREATE ADMIN SESSION
     * ==========================================================
     */
    const loginTime =
      new Date().toISOString();

    const sessionId =
      randomUUID();

    try {
      const {
        error:
          sessionInsertError,
      } =
        await supabaseAdmin
          .from(
            "admin_sessions"
          )
          .insert({
            admin_id:
              admin.id,

            user_id:
              authUserId,

            session_id:
              sessionId,

            is_online:
              true,

            login_at:
              loginTime,

            last_seen:
              loginTime,

            logout_at:
              null,

            updated_at:
              loginTime,
          });

      if (
        sessionInsertError
      ) {
        console.error(
          "[LOGIN] admin_sessions insert failed:",
          sessionInsertError
        );
      } else {
        console.log(
          "[LOGIN] admin_sessions created:",
          sessionId.substring(
            0,
            8
          ) + "..."
        );
      }
    } catch (sessionError) {
      console.error(
        "[LOGIN] admin_sessions insert exception:",
        sessionError
      );
    }

    /*
     * ==========================================================
     * ADMIN ACTIVITY LOGGING
     * ==========================================================
     */
    try {
      await logAdminActivity({
        adminId:
          admin.id,
        action:
          "admin_login",
        description:
          "Admin logged in successfully",
        metadata: {
          phase:
            "password_verified",
        },
        ipAddress:
          ip,
        userAgent,
      });
    } catch (error) {
      console.error(
        "[admin/login] logAdminActivity failed:",
        error
      );
    }

    /*
     * ==========================================================
     * SECURITY EVENT
     * ==========================================================
     */
    try {
      await supabaseAdmin.rpc(
        "log_admin_event",
        {
          p_action:
            "admin_login",

          p_target_user_id:
            authUserId,

          p_email:
            admin.email,

          p_detail: {
            admin_account_id:
              admin.id,
          },

          p_ip_address:
            ip,

          p_user_agent:
            userAgent,

          p_admin_id:
            admin.id,
        }
      );
    } catch (error) {
      console.error(
        "[admin/login] log_admin_event exception:",
        error
      );
    }

    /*
     * ==========================================================
     * UPDATE LAST LOGIN
     * ==========================================================
     */
    try {
      const {
        error:
          lastLoginError,
      } =
        await supabaseAdmin
          .from(
            "admin_accounts"
          )
          .update({
            last_login_at:
              loginTime,
            login_count:
              (admin.login_count ??
                0) + 1,
            first_login_completed:
              true,
            updated_at:
              loginTime,
          })
          .eq(
            "id",
            admin.id
          );

      if (
        lastLoginError
      ) {
        console.error(
          "[admin/login] last_login_at update failed:",
          lastLoginError
        );
      }
    } catch (error) {
      console.error(
        "[admin/login] last login update exception:",
        error
      );
    }

    /*
     * ==========================================================
     * CREATE WORLDX ADMIN SESSION TOKEN
     * ==========================================================
     */
    const sessionToken =
      createSessionToken(
        authUserId,
        admin.role,
        admin.email,
        admin.full_name,
        admin.admin_code,
        24,
        "password",
        sessionId
      );

    /*
     * ==========================================================
     * RESPONSE
     * ==========================================================
     */
    const response =
      NextResponse.json({
        success:
          true,

        message:
          "Login successful.",

        admin: {
          id:
            admin.id,

          full_name:
            admin.full_name,

          email:
            admin.email,

          admin_code:
            admin.admin_code,

          role:
            admin.role,

          last_login_at:
            loginTime,
        },

        session: {
          access_token:
            authSession.access_token,

          refresh_token:
            authSession.refresh_token,
        },

        sessionId,
      });

    /*
     * ==========================================================
     * ADMIN COOKIE
     * ==========================================================
     */
    response.cookies.set(
      ADMIN_COOKIE_NAME,
      sessionToken,
      {
        httpOnly:
          true,

        secure:
          process.env.NODE_ENV ===
          "production",

        sameSite:
          "lax",

        path:
          "/",
      }
    );

    console.log(
      "[LOGIN] Admin login completed successfully:",
      {
        email:
          cleanEmail,
        adminId:
          admin.id,
        authUserId,
        sessionId,
      }
    );

    return response;
  } catch (error) {
    console.error(
      "[LOGIN] Unexpected error:",
      error
    );

    return NextResponse.json(
      {
        success:
          false,
        message:
          "An unexpected error occurred.",
      },
      {
        status: 500,
      }
    );
  }
}