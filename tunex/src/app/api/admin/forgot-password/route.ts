import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseAnon } from "@/lib/supabase/anon";
import { findAdminByEmail, findAuthUserByEmail } from "@/lib/admin-approval/repository";
import { decryptPassword } from "@/lib/admin-approval/crypto";

export const runtime = "nodejs";

type SupabaseErrorLike = {
  name?: unknown;
  message?: unknown;
  status?: unknown;
  code?: unknown;
  details?: unknown;
  hint?: unknown;
  cause?: unknown;
};

function logSupabaseError(label: string, error: unknown) {
  const e = error as SupabaseErrorLike;
  console.error(`[admin/forgot-password] ${label}`, {
    name: typeof e.name === "string" ? e.name : undefined,
    message: typeof e.message === "string" ? e.message : undefined,
    status: typeof e.status === "number" ? e.status : undefined,
    code: typeof e.code === "string" ? e.code : undefined,
    details: typeof e.details === "string" ? e.details : undefined,
    hint: typeof e.hint === "string" ? e.hint : undefined,
    cause: e.cause,
  });
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

    const limit = rateLimit(`admin-forgot-password:ip:${ip}`, 5, 15 * 60);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "RATE_LIMITED",
          message: "Too many requests. Please wait a moment and try again.",
        },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "INVALID_BODY", message: "Invalid request body." },
        { status: 400 }
      );
    }

    const { email } = body as { email?: unknown };

    if (typeof email !== "string") {
      return NextResponse.json(
        { success: false, error: "INVALID_INPUT", message: "Invalid input." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: "INVALID_EMAIL", message: "Invalid email address." },
        { status: 400 }
      );
    }

    const admin = await findAdminByEmail(cleanEmail);
    const isEligible = admin && (admin.status === "approved" || admin.status === "pending");

    if (!isEligible) {
      return NextResponse.json({
        success: true,
        message: "If an eligible admin account exists for this email, a password reset link has been sent.",
      });
    }

    let authUserId = admin!.supabase_user_id;

    if (!authUserId) {
      const existingUser = await findAuthUserByEmail(cleanEmail);
      authUserId = existingUser?.id ?? null;
    }

    if (!authUserId && admin!.password_encrypted) {
      try {
        const password = decryptPassword(admin!.password_encrypted);
        const { data, error } = await supabaseAdmin.auth.admin.createUser({
          email: cleanEmail,
          password,
          email_confirm: true,
          user_metadata: { full_name: admin!.full_name },
          app_metadata: { admin_candidate: true },
        });

        if (error) {
          if (error.code === "email_exists") {
            const retryUser = await findAuthUserByEmail(cleanEmail);
            authUserId = retryUser?.id ?? null;
          } else {
            logSupabaseError("createUser error", error);
            return NextResponse.json(
              {
                success: false,
                error: "CREATE_USER_FAILED",
                message: "Password reset is temporarily unavailable. Please try again later.",
              },
              { status: 500 }
            );
          }
        } else {
          authUserId = data.user?.id ?? null;

          if (authUserId && admin!.supabase_user_id !== authUserId) {
            try {
              await supabaseAdmin
                .from("admin_accounts")
                .update({ supabase_user_id: authUserId })
                .eq("id", admin!.id);
            } catch (updateErr) {
              console.error("[admin/forgot-password] Failed to sync auth user ID:", updateErr);
            }
          }
        }
      } catch (err) {
        logSupabaseError("createUser unexpected error", err);
        return NextResponse.json(
          {
            success: false,
            error: "CREATE_USER_ERROR",
            message: "Password reset is temporarily unavailable. Please try again later.",
          },
          { status: 500 }
        );
      }
    }

    if (!authUserId) {
      console.error("[admin/forgot-password] No Supabase Auth user for eligible admin:", {
        adminId: admin!.id,
        email: cleanEmail,
      });
      return NextResponse.json(
        {
          success: false,
          error: "NO_AUTH_USER",
          message: "Password reset is temporarily unavailable. Please try again later.",
        },
        { status: 500 }
      );
    }

    const base = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (!base) {
      console.error("[admin/forgot-password] NEXT_PUBLIC_APP_URL is not configured");
      return NextResponse.json(
        {
          success: false,
          error: "MISSING_APP_URL",
          message: "Password reset is temporarily unavailable. Please try again later.",
        },
        { status: 500 }
      );
    }

    const redirectTo = new URL("/admin/reset-password", base).toString();

    const { error } = await supabaseAnon.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo,
    });

    if (error) {
      logSupabaseError("resetPasswordForEmail FAILED", error);

      let safeCode = "RESET_EMAIL_FAILED";
      const e = error as SupabaseErrorLike;
      if (typeof e.status === "number" && e.status === 500 && (!e.code || e.code === "")) {
        safeCode = "EMAIL_PROVIDER_ERROR";
      } else if (typeof e.code === "string") {
        safeCode = e.code.toUpperCase().replace(/[^A-Z0-9_]/g, "_");
      }

      return NextResponse.json(
        {
          success: false,
          error: safeCode,
          message: "Password reset is temporarily unavailable. Please try again later.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "If an eligible admin account exists for this email, a password reset link has been sent.",
    });
  } catch (err) {
    logSupabaseError("unexpected error", err);
    return NextResponse.json(
      { success: false, error: "UNEXPECTED_ERROR", message: "An unexpected error occurred. Please try again later." },
      { status: 500 }
    );
  }
}
