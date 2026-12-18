import { NextRequest, NextResponse } from "next/server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { createSessionToken, ADMIN_COOKIE_NAME } from "@/lib/admin/session-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type AdminAccount = {
  id: string;
  status: string;
  account_status: string;
  full_name: string;
  email: string;
  admin_code: string;
  role: string;
  last_login_at: string | null;
  supabase_user_id: string | null;
};

type UnknownError = {
  message?: unknown;
  error?: unknown;
  code?: unknown;
  details?: unknown;
  hint?: unknown;
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (typeof error === "string" && error.trim()) {
    return error;
  }

  if (error && typeof error === "object") {
    const candidate = error as UnknownError;

    if (
      typeof candidate.message === "string" &&
      candidate.message.trim()
    ) {
      return candidate.message;
    }

    if (
      typeof candidate.error === "string" &&
      candidate.error.trim()
    ) {
      return candidate.error;
    }
  }

  return fallback;
}

/* -------------------------------------------------------------------------- */
/* POST                                                                       */
/* -------------------------------------------------------------------------- */

export async function POST(request: NextRequest) {
  try {
    console.log("[admin/oauth/google] request started");

    /* ---------------------------------------------------------------------- */
    /* 1. Validate Authorization header                                       */
    /* ---------------------------------------------------------------------- */

    const authorization =
      request.headers.get("authorization");

    if (!authorization) {
      console.error(
        "[admin/oauth/google] Authorization header missing"
      );

      return NextResponse.json(
        {
          success: false,
          status: "unauthenticated",
          message: "Missing authentication token.",
        },
        { status: 401 }
      );
    }

    if (!authorization.startsWith("Bearer ")) {
      console.error(
        "[admin/oauth/google] Invalid Authorization header"
      );

      return NextResponse.json(
        {
          success: false,
          status: "unauthenticated",
          message: "Invalid authentication header.",
        },
        { status: 401 }
      );
    }

    const accessToken = authorization
      .slice("Bearer ".length)
      .trim();

    if (!accessToken) {
      return NextResponse.json(
        {
          success: false,
          status: "unauthenticated",
          message: "Empty authentication token.",
        },
        { status: 401 }
      );
    }

    /* ---------------------------------------------------------------------- */
    /* 2. Verify Supabase user                                                */
    /* ---------------------------------------------------------------------- */

    const {
      data: authData,
      error: authError,
    } =
      await supabaseAdmin.auth.getUser(accessToken);

    const user = authData?.user ?? null;

    if (authError || !user) {
      console.error(
        "[admin/oauth/google] Supabase user verification failed:",
        authError
      );

      return NextResponse.json(
        {
          success: false,
          status: "unauthenticated",
          message: getErrorMessage(
            authError,
            "Unable to verify Google authentication."
          ),
        },
        { status: 401 }
      );
    }

    console.log(
      "[admin/oauth/google] authenticated user:",
      {
        id: user.id,
        email: user.email,
        provider: user.app_metadata?.provider,
      }
    );

    /* ---------------------------------------------------------------------- */
    /* 3. Normalize email                                                     */
    /* ---------------------------------------------------------------------- */

    const email =
      typeof user.email === "string"
        ? user.email.trim().toLowerCase()
        : "";

    if (!email) {
      return NextResponse.json(
        {
          success: false,
          status: "no_email",
          message:
            "No email address was returned by Google.",
        },
        { status: 400 }
      );
    }

    /* ---------------------------------------------------------------------- */
    /* 4. Find admin by Supabase user ID                                      */
    /* ---------------------------------------------------------------------- */

    const {
      data: adminByUserId,
      error: adminByUserIdError,
    } = await supabaseAdmin
      .from("admin_accounts")
      .select(
        "id,status,account_status,full_name,email,admin_code,role,last_login_at,supabase_user_id"
      )
      .eq("supabase_user_id", user.id)
      .maybeSingle();

    if (adminByUserIdError) {
      console.error(
        "[admin/oauth/google] lookup by user ID failed:",
        adminByUserIdError
      );

      return NextResponse.json(
        {
          success: false,
          status: "error",
          message:
            "Unable to verify the admin account.",
        },
        { status: 500 }
      );
    }

    if (adminByUserId) {
      console.log(
        "[admin/oauth/google] Admin found by Supabase user ID:",
        adminByUserId.email
      );

      return buildAdminResponse(
        adminByUserId as AdminAccount,
        supabaseAdmin,
        user.id
      );
    }

    /* ---------------------------------------------------------------------- */
    /* 4. Find admin by normalized email                                       */
    /* ---------------------------------------------------------------------- */

    const {
      data: adminByEmail,
      error: adminByEmailError,
    } = await supabaseAdmin
      .from("admin_accounts")
      .select(
        "id,status,account_status,full_name,email,admin_code,role,last_login_at,supabase_user_id"
      )
      .ilike("email", email)
      .maybeSingle();

    if (adminByEmailError) {
      console.error(
        "[admin/oauth/google] lookup by email failed:",
        adminByEmailError
      );

      return NextResponse.json(
        {
          success: false,
          status: "error",
          message:
            "Unable to verify your admin account.",
        },
        { status: 500 }
      );
    }

    /* ---------------------------------------------------------------------- */
    /* 5. No admin account — 200 not_registered                                */
    /*    MUST NOT create a registration request                               */
    /* ---------------------------------------------------------------------- */

    if (!adminByEmail) {
      console.log(
        "[admin/oauth/google] No admin account for email:",
        email
      );

      return NextResponse.json(
        {
          success: false,
          status: "not_registered",
          message:
            "This Google account is not registered as an admin.",
        },
        { status: 200 }
      );
    }

    const existingAdmin =
      adminByEmail as AdminAccount;

    /* ---------------------------------------------------------------------- */
    /* 6. Block if linked to a different Supabase user                         */
    /* ---------------------------------------------------------------------- */

    if (
      existingAdmin.supabase_user_id &&
      existingAdmin.supabase_user_id !== user.id
    ) {
      console.error(
        "[admin/oauth/google] Admin account linked to another user:",
        email
      );

      return NextResponse.json(
        {
          success: false,
          status: "blocked",
          message:
            "This admin account is already linked to another Google account.",
        },
        { status: 200 }
      );
    }

    /* ---------------------------------------------------------------------- */
    /* 7. Link Supabase user ID if NULL                                        */
    /* ---------------------------------------------------------------------- */

    if (!existingAdmin.supabase_user_id) {
      const {
        data: linkedAdmin,
        error: linkError,
      } = await supabaseAdmin
        .from("admin_accounts")
        .update({
          supabase_user_id: user.id,
          updated_at:
            new Date().toISOString(),
        })
        .eq("id", existingAdmin.id)
        .select(
          "id,status,account_status,full_name,email,admin_code,role,last_login_at,supabase_user_id"
        )
        .single();

      if (linkError || !linkedAdmin) {
        console.error(
          "[admin/oauth/google] Admin linking failed:",
          linkError
        );

        return NextResponse.json(
          {
            success: false,
            status: "error",
            message: getErrorMessage(
              linkError,
              "Unable to link your Google account to the admin account."
            ),
          },
          { status: 500 }
        );
      }

      console.log(
        "[admin/oauth/google] Admin account linked:",
        linkedAdmin.email
      );

      return buildAdminResponse(
        linkedAdmin as AdminAccount,
        supabaseAdmin,
        user.id
      );
    }

    /* ---------------------------------------------------------------------- */
    /* 8. supabase_user_id matches — proceed                                   */
    /* ---------------------------------------------------------------------- */

    return buildAdminResponse(
      existingAdmin,
      supabaseAdmin,
      user.id
    );
  } catch (error) {
    console.error(
      "[admin/oauth/google] unexpected error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        status: "error",
        message: getErrorMessage(
          error,
          "An unexpected error occurred."
        ),
      },
      { status: 500 }
    );
  }
}

/* -------------------------------------------------------------------------- */
/* Build approved admin response                                              */
/* -------------------------------------------------------------------------- */

function buildAdminResponse(
  admin: AdminAccount,
  adminDb: typeof supabaseAdmin,
  supabaseUserId: string
) {
  /* ------------------------------------------------------------------------ */
  /* Rejected                                                                 */
  /* ------------------------------------------------------------------------ */

  if (admin.status === "rejected") {
    return NextResponse.json({
      success: true,
      status: "rejected",
      message:
        "Your registration request has been rejected.",
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Pending                                                                  */
  /* ------------------------------------------------------------------------ */

  if (admin.status !== "approved") {
    return NextResponse.json({
      success: true,
      status: "pending",
      message:
        "Your admin registration is still pending approval.",
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Suspended / Locked                                                       */
  /* ------------------------------------------------------------------------ */

  if (
    admin.account_status === "suspended" ||
    admin.account_status === "locked"
  ) {
    return NextResponse.json({
      success: true,
      status: "blocked",
      message:
        "Your admin account has been suspended or locked. Please contact support.",
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Role must be admin                                                       */
  /* ------------------------------------------------------------------------ */

  if (admin.role !== "admin") {
    return NextResponse.json({
      success: false,
      status: "forbidden",
      message:
        "Your account does not have admin privileges.",
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Last login                                                               */
  /* ------------------------------------------------------------------------ */

  const loginTime =
    new Date().toISOString();

  void adminDb
    .from("admin_accounts")
    .update({
      last_login_at: loginTime,
      updated_at: loginTime,
    })
    .eq("id", admin.id)
    .then((result: { error: { message?: string; code?: string; details?: string; hint?: string } | null }) => {
      if (result.error) {
        console.error(
          "[admin/oauth/google] last_login_at update failed:",
          result.error
        );
      }
    });

  /* ------------------------------------------------------------------------ */
  /* Create admin session token                                               */
  /* ------------------------------------------------------------------------ */

  const sessionToken =
    createSessionToken(
      supabaseUserId,
      admin.role,
      admin.email,
      admin.full_name,
      admin.admin_code,
      24,
      "google"
    );

  /* ------------------------------------------------------------------------ */
  /* Create response + set cookie                                             */
  /* ------------------------------------------------------------------------ */

  const response =
    NextResponse.json({
      success: true,
      status: "approved",
      message: "Admin access verified.",
      admin: {
        id: admin.id,
        full_name: admin.full_name,
        email: admin.email,
        admin_code: admin.admin_code,
        role: admin.role,
        last_login_at: loginTime,
      },
    });

  response.cookies.set(
    ADMIN_COOKIE_NAME,
    sessionToken,
    {
      httpOnly: true,
      secure:
        process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 24 * 60 * 60,
    }
  );

  return response;
}
