import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { findAdminByEmail, forgotSecretCode } from "@/lib/admin-approval/repository";
import { generateSecretCode, hashSecretCode } from "@/lib/admin-approval/secret-code";
import { encryptPassword } from "@/lib/admin-approval/crypto";
import { sendSecretAdminCodeEmail } from "@/lib/email";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const userAgent = req.headers.get("user-agent") ?? "unknown";

    const limit = rateLimit(`admin-forgot-secret:ip:${ip}`, 5, 15 * 60);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          success: false,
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
        { success: false, error: "Invalid request body." },
        { status: 400 }
      );
    }

    const { email, password } = body as {
      email?: unknown;
      password?: unknown;
    };

    if (typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json(
        { success: false, error: "Invalid input." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    const admin = await findAdminByEmail(cleanEmail);
    if (!admin) {
      return NextResponse.json({
        success: true,
        message: "If an admin account with that email exists, a new secret code has been sent.",
      });
    }

    if (admin.status !== "approved") {
      return NextResponse.json({
        success: true,
        message: "If an admin account with that email exists, a new secret code has been sent.",
      });
    }

    let passwordOk = false;

    const { data, error } = await supabaseAdmin.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    passwordOk = Boolean(data.user && !error);
    try {
      await supabaseAdmin.auth.signOut();
    } catch {
      // ignore sign-out errors
    }

    if (!passwordOk) {
      await insertLoginHistory({
        admin_id: admin.id,
        email: cleanEmail,
        ip_address: ip,
        user_agent: userAgent,
        status: "failed",
      }).catch((e) => console.error("[admin/forgot-secret] history insert failed:", e));
      return NextResponse.json({
        success: false,
        message: "Invalid email or password.",
      }, { status: 401 });
    }

    const plainSecretCode = generateSecretCode();
    const secretCodeHash = await hashSecretCode(plainSecretCode);
    const secretCodeEncrypted = encryptPassword(plainSecretCode);

    const { error: updateError } = await forgotSecretCode(
      admin.id,
      secretCodeHash,
      secretCodeEncrypted
    );

    if (updateError) {
      console.error("[admin/forgot-secret] update failed:", updateError);
      return NextResponse.json(
        { success: false, message: "Unable to process your request. Please try again." },
        { status: 500 }
      );
    }

    const sent = await sendSecretAdminCodeEmail(admin.email, admin.full_name, plainSecretCode);
    if (!sent) {
      console.error("[admin/forgot-secret] email send failed for", cleanEmail);
    }

    await Promise.all([
      supabaseAdmin.rpc("log_admin_event", {
        p_action: "forgot_secret_code",
        p_target_user_id: admin.supabase_user_id,
        p_email: cleanEmail,
        p_detail: { admin_account_id: admin.id },
        p_ip_address: ip,
        p_user_agent: userAgent,
        p_admin_id: admin.id,
      }),
      supabaseAdmin.from("email_history").insert({
        to_email: admin.email,
        subject: "TuneX Admin Secret Code",
        body: "Administrator forgot-secret-code reset email",
        status: sent ? "sent" : "failed",
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "If an admin account with that email exists, a new secret code has been sent.",
    });
  } catch (err) {
    console.error("[admin/forgot-secret] unexpected error:", err);
    return NextResponse.json(
      { success: false, message: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}

async function insertLoginHistory(input: {
  admin_id: string | null;
  email: string;
  ip_address: string;
  user_agent?: string;
  status: "success" | "failed" | "blocked";
}): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from("login_history")
    .insert({
      admin_id: input.admin_id,
      email: input.email,
      ip_address: input.ip_address,
      user_agent: input.user_agent ?? null,
      status: input.status,
    });

  return { error: error?.message ?? null };
}
