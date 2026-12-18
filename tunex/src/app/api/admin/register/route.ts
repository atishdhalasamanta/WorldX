import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { hashPassword } from "@/lib/admin-approval/password";
import { generateApprovalToken, generateRequestNumber } from "@/lib/admin-approval/token";
import {
  findPendingRequestByEmail,
  insertAdminRequest,
  findAdminByEmail,
  ensureSchemaValidated,
} from "@/lib/admin-approval/repository";
import { sendCompanyApprovalEmail } from "@/lib/admin-approval/email";
import { sendRegistrationConfirmationEmail } from "@/lib/email";
import { encryptPassword } from "@/lib/admin-approval/crypto";
import { ADMIN_APPROVAL_EMAILS } from "@/lib/admin-approval/config";
import { isAdminRole } from "@/lib/admin-approval/types";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function getClientInfo(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  let country = "Unknown";
  const cfIPCountry = req.headers.get("cf-ipcountry");
  if (cfIPCountry) country = cfIPCountry;

  return { ip, country };
}

export async function POST(req: NextRequest) {
  try {
    const { ip, country } = getClientInfo(req);
    const userAgent = req.headers.get("user-agent") ?? "unknown";

    const limit = rateLimit(`admin-register:ip:${ip}`, 8, 60 * 60);
    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    await ensureSchemaValidated();

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid request body." },
        { status: 400 }
      );
    }

    const { full_name: name, email, password, role, country: clientCountry, phone: clientPhone } = body as {
      full_name?: unknown;
      email?: unknown;
      password?: unknown;
      role?: unknown;
      country?: unknown;
      phone?: unknown;
    };

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid input." },
        { status: 400 }
      );
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanRole =
      typeof role === "string" && isAdminRole(role) ? role : "admin";

    const finalCountry =
      typeof clientCountry === "string" && clientCountry.trim().length > 0
        ? clientCountry.trim()
        : country;

    const finalPhone = typeof clientPhone === "string" && clientPhone.trim().length > 0
       ? clientPhone.trim()
       : undefined;

    if (cleanName.length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter your full name." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: "Password must be at least 8 characters long.",
        },
        { status: 400 }
      );
    }

    const existingPending = await findPendingRequestByEmail(cleanEmail);
    if (existingPending) {
      return NextResponse.json(
        {
          success: false,
          error:
            "A registration request for this email is already pending approval.",
        },
        { status: 409 }
      );
    }

    const existingAdmin = await findAdminByEmail(cleanEmail);
    if (existingAdmin) {
      return NextResponse.json(
        {
          success: false,
          error:
            "An admin account for this email already exists. Please contact support.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const passwordEncrypted = encryptPassword(password);

    const { token: approvalToken, expiresAt: approvalExpiry } =
      generateApprovalToken();
    const requestNumber = generateRequestNumber();

    const { request, error: insertError } = await insertAdminRequest({
      full_name: cleanName,
      email: cleanEmail,
      password_hash: passwordHash,
      password_encrypted: passwordEncrypted,
      role_requested: cleanRole,
      approval_token: approvalToken,
      token_expiry: approvalExpiry,
      request_number: requestNumber,
      country: finalCountry,
      phone: finalPhone,
    });

    if (insertError || !request) {
      console.error("[admin/register] insert failed:", insertError);
      return NextResponse.json(
        { success: false, error: "Unable to complete registration." },
        { status: 500 }
      );
    }

    await supabaseAdmin.rpc("log_admin_event", {
      p_action: "register_request",
      p_target_user_id: null,
      p_email: request.email,
      p_detail: { request_id: request.id, request_number: request.request_number, role: request.role_requested },
      p_ip_address: ip,
      p_user_agent: userAgent,
      p_admin_id: null,
    });

    console.log(
      "[admin/register] Request created:",
      requestNumber,
      "for",
      cleanEmail
    );

    const registrationDateTime = new Date(request.created_at).toLocaleString(
      "en-US",
      { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" }
    );

    let approvalEmailSent = false;
    for (const approver of ADMIN_APPROVAL_EMAILS) {
      const emailResult = await sendCompanyApprovalEmail({
        to: approver,
        adminName: request.full_name,
        adminEmail: request.email,
        role: request.role_requested,
        adminCode: "—",
        registrationDateTime,
        registrationId: request.request_number,
        approvalToken: approvalToken,
        country: finalCountry,
        phone: finalPhone,
      });

      if (emailResult) {
        approvalEmailSent = true;
        console.log("[admin/register] Approval email sent to", approver);
      } else {
        console.error(
          "[admin/register] Approval email failed to send to",
          approver
        );
      }
    }

    const confirmationEmailResult = await sendRegistrationConfirmationEmail(
      request.email,
      request.full_name
    );
    
    if (!confirmationEmailResult) {
      console.warn("[admin/register] Registration confirmation email failed, but proceeding.");
    }

    await supabaseAdmin.from("email_history").insert([
      {
        to_email: request.email,
        subject: "WorldX — Admin registration received",
        body: "Admin registration confirmation",
        status: confirmationEmailResult ? "sent" : "failed",
        error_message: confirmationEmailResult ? null : "SMTP delivery failed",
      },
      ...ADMIN_APPROVAL_EMAILS.map((to_email) => ({
        to_email,
        subject: "WorldX — New Admin Registration Requires Approval",
        body: "Admin approval request",
        status: approvalEmailSent ? "sent" : "failed",
        error_message: approvalEmailSent ? null : "SMTP delivery failed",
      })),
    ]);

    const responseMessage = approvalEmailSent
      ? "Registration request submitted successfully. Waiting for Company Approval."
      : "Registration completed. Approval email could not be sent. Please contact administrator.";

    return NextResponse.json({
      success: true,
      message: responseMessage,
      emailWarning: !approvalEmailSent,
      data: {
        id: request.id,
        request_number: request.request_number,
        email: request.email,
      },
    });
  } catch (err) {
    console.error("[admin/register] unexpected error:", err);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
