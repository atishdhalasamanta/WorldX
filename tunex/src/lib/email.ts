import "server-only";

import { sendEmail as sendSmtpEmail } from "@/lib/smtp/transporter";

/**
 * Server-side transactional email service.
 *
 * SECURITY:
 * - This module is `server-only` and uses the centralized SMTP transporter.
 * - The service-role key and any admin secrets are NEVER used here.
 *
 * This module is used only for custom TuneX application emails
 * (registration confirmations, warnings, approvals, login notices).
 */

const APP_NAME = "TuneX";

const EMAIL_FROM =
  process.env.EMAIL_FROM ??
  process.env.EMAIL_USER ??
  process.env.SMTP_USER ??
  "noreply@tunex.com";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Send an email via the centralized SMTP transporter.
 *
 * Returns `true` if the provider accepted the message, `false` if email is
 * not configured or the send failed. Callers should treat a `false` result as
 * non-fatal — the database transaction must NOT be rolled back because email
 * failed (see admin approve/reject routes).
 */
export async function sendEmail(input: SendEmailInput): Promise<boolean> {
  const text = input.text ?? htmlToText(input.html);

  return sendSmtpEmail({
    from: `"${APP_NAME}" <${EMAIL_FROM}>`,
    to: input.to,
    subject: input.subject,
    text,
    html: input.html,
  });
}

function htmlToText(html: string): string {
  return html
    .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\b[^>]*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|tr|h[1-6]|li|table|section|article)>/gi, "\n")
    .replace(/<\/t[dh]>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&bull;/gi, "•")
    .replace(/&#(\d+);/g, (entity, value: string) => {
      const codePoint = Number.parseInt(value, 10);
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : entity;
    })
    .replace(/&#x([\da-f]+);/gi, (entity, value: string) => {
      const codePoint = Number.parseInt(value, 16);
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : entity;
    })
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* -------------------------------------------------------------------------- */
/* 2. Admin registration confirmation email                                    */
/* -------------------------------------------------------------------------- */

export function sendRegistrationConfirmationEmail(email: string, name: string) {
  const subject = "TuneX — Admin Access Request Received";

  const html = `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#080B16;padding:36px 16px;">
    <div style="max-width:540px;margin:0 auto;background:#111A32;border:1px solid #263451;border-radius:24px;padding:36px;color:#F8FAFC;box-shadow:0 12px 40px rgba(0,0,0,0.65);">
      <p style="margin:0 0 10px;font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#06B6D4;font-weight:700;">TuneX Security</p>
      <h1 style="margin:0 0 12px;font-size:24px;color:#F8FAFC;font-weight:700;">Request Received</h1>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-bottom:14px;">
        Hi ${escapeHtml(name)}, your TuneX admin access request has been received and is pending approval.
      </p>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-bottom:14px;">
        An authorized TuneX administrator will review your request. You will receive an email notification once a decision is made.
      </p>
      <div style="margin:24px 0;padding:16px;background:#17213B;border:1px solid #263451;border-radius:14px;color:#B8C4D9;font-size:13px;line-height:1.5;">
        If you did not request this access, please contact an authorized TuneX administrator immediately.
      </div>
      <p style="margin:24px 0 0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;text-align:center;">
        TuneX made by WorldX &bull; Powered by WorldX Team
      </p>
    </div>
  </div>`;

  return sendEmail({ to: email, subject, html });
}

/* -------------------------------------------------------------------------- */
/* 3. Existing-user admin registration warning                                  */
/* -------------------------------------------------------------------------- */

export function sendExistingUserWarningEmail(email: string) {
  const subject = "TuneX Admin Access Request Attempt";

  const html = `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#080B16;padding:36px 16px;">
    <div style="max-width:540px;margin:0 auto;background:#111A32;border:1px solid #263451;border-radius:24px;padding:36px;color:#F8FAFC;box-shadow:0 12px 40px rgba(0,0,0,0.65);">
      <p style="margin:0 0 10px;font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#F59E0B;font-weight:700;">TuneX Security Notice</p>
      <h1 style="margin:0 0 12px;font-size:24px;color:#F8FAFC;font-weight:700;">Account Notice</h1>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-bottom:14px;">
        An attempt was made to request admin access using your TuneX account. Your account is currently registered as a standard user, so no admin account was created and your existing user access remains unchanged.
      </p>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-bottom:14px;">
        If this was you, contact an authorized TuneX administrator to request elevated access. If this was not you, please review your account security.
      </p>
      <p style="margin:24px 0 0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;text-align:center;">
        TuneX made by WorldX &bull; Powered by WorldX Team
      </p>
    </div>
  </div>`;

  return sendEmail({ to: email, subject, html });
}

/* -------------------------------------------------------------------------- */
/* 4. Founder/CEO approval request email (with Approve / Reject buttons)        */
/* -------------------------------------------------------------------------- */

export function sendApprovalRequestNotificationEmail(
  to: string,
  applicant: {
    applicantName: string;
    applicantEmail: string;
    registrationDateTime: string;
    roleRequested: string;
    approvalToken: string;
  }
) {
  const subject = "New TuneX Admin Access Request";

  const base = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const approveUrl = `${base}/api/admin/approve?token=${encodeURIComponent(
    applicant.approvalToken
  )}`;
  const rejectUrl = `${base}/api/admin/reject?token=${encodeURIComponent(
    applicant.approvalToken
  )}`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
  <style>
    .approval-action-cell { display: block; padding: 8px 0; text-align: center; }
    .approval-action { display: block; width: 100%; max-width: 280px; box-sizing: border-box; margin: 0 auto; }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#080B16;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#080B16;">
    <tr>
      <td align="center" style="padding:36px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#111A32;border:1px solid #263451;border-radius:24px;color:#F8FAFC;font-family:Inter,Segoe UI,Arial,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,0.65);">
          <tr>
            <td align="center" style="padding:36px 36px 0;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:#06B6D4;font-weight:700;">
                TuneX Admin Portal
              </p>
              <h2 style="margin:0;font-size:24px;color:#F8FAFC;font-weight:700;">
                New Admin Access Request
              </h2>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:16px 36px 0;">
              <p style="margin:0;color:#B8C4D9;font-size:14px;line-height:1.6;">
                A new admin access request has been submitted and is waiting for your review.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 36px 0;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #263451;border-radius:18px;background-color:#17213B;">
                <tr>
                  <td style="padding:20px;color:#B8C4D9;font-size:14px;line-height:2;">
                    <p style="margin:0 0 10px;color:#06B6D4;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;font-weight:700;">
                      Applicant Details
                    </p>
                    <strong style="color:#F8FAFC;">Name:</strong> ${escapeHtml(applicant.applicantName)}<br/>
                    <strong style="color:#F8FAFC;">Email:</strong> ${escapeHtml(applicant.applicantEmail)}<br/>
                    <strong style="color:#F8FAFC;">Requested Role:</strong> Admin<br/>
                    <strong style="color:#F8FAFC;">Requested At:</strong> ${escapeHtml(applicant.registrationDateTime)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:28px 36px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td class="approval-action-cell">
                    <a class="approval-action" href="${approveUrl}" target="_blank" style="background-color:#22C55E;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:15px;padding:15px 28px;border-radius:14px;border:1px solid #16A34A;font-family:Inter,Segoe UI,Arial,sans-serif;display:inline-block;">
                      &#x2714; Approve Access
                    </a>
                  </td>
                  <td class="approval-action-cell">
                    <a class="approval-action" href="${rejectUrl}" target="_blank" style="background-color:#EF4444;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:15px;padding:15px 28px;border-radius:14px;border:1px solid #DC2626;font-family:Inter,Segoe UI,Arial,sans-serif;display:inline-block;">
                      &#x2716; Reject Access
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:0 36px 36px;">
              <p style="margin:0 0 10px;color:#8291AA;font-size:12px;line-height:1.5;">
                This approval link is secure, single-use, and expires in 24 hours.
              </p>
              <p style="margin:0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;">
                TuneX made by WorldX &bull; Powered by WorldX Team
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendEmail({ to, subject, html });
}

/* -------------------------------------------------------------------------- */
/* 5. Admin approved email                                                     */
/* -------------------------------------------------------------------------- */

export function sendAdminApprovedEmail(
  email: string,
  name: string,
  opts?: { loginUrl?: string }
) {
  const subject = "🎉 Your TuneX Admin Access Has Been Approved";

  const loginUrl =
    opts?.loginUrl ?? `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/admin/login`;

  const html = `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#080B16;padding:36px 16px;">
    <div style="max-width:540px;margin:0 auto;background:#111A32;border:1px solid #263451;border-radius:24px;padding:36px;color:#F8FAFC;box-shadow:0 12px 40px rgba(0,0,0,0.65);">
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#22C55E;font-weight:700;">Account Approved</p>
      <h1 style="margin:0 0 12px;font-size:24px;color:#F8FAFC;font-weight:700;">Welcome to TuneX Admin</h1>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-bottom:16px;">
        Hi ${escapeHtml(name)}, your TuneX admin access request has been <strong style="color:#22C55E;">approved</strong>. You can now sign in to the TuneX admin console with your email and password.
      </p>
      <div style="margin:28px 0;text-align:center;">
        <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background:linear-gradient(135deg, #6366F1, #06B6D4);color:#FFFFFF;text-decoration:none;font-weight:700;padding:14px 32px;border-radius:14px;box-shadow:0 4px 20px rgba(99,102,241,0.35);">
          Sign In to Admin Console
        </a>
      </div>
      <p style="color:#8291AA;font-size:13px;line-height:1.6;word-break:break-all;">
        Admin URL: <a href="${escapeHtml(loginUrl)}" style="color:#06B6D4;">${escapeHtml(loginUrl)}</a>
      </p>
      <p style="margin:24px 0 0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;text-align:center;">
        TuneX made by WorldX &bull; Powered by WorldX Team
      </p>
    </div>
  </div>`;

  return sendEmail({ to: email, subject, html });
}

/* -------------------------------------------------------------------------- */
/* 6. Admin registration approved email                                       */
/* -------------------------------------------------------------------------- */

export function sendAdminRegistrationApprovedEmail(
  email: string,
  name: string,
  opts?: {
    adminId?: string;
    adminCode?: string;
    approvalTime?: string;
    loginUrl?: string;
  }
) {
  const subject = "Your TuneX Administrator Account Has Been Approved";

  const loginUrl =
    opts?.loginUrl ?? `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/admin/login`;

  const html = `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#080B16;padding:36px 16px;">
    <div style="max-width:540px;margin:0 auto;background:#111A32;border:1px solid #263451;border-radius:24px;padding:36px;color:#F8FAFC;box-shadow:0 12px 40px rgba(0,0,0,0.65);">
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#22C55E;font-weight:700;">Registration Confirmed</p>
      <h1 style="margin:0 0 12px;font-size:24px;color:#F8FAFC;font-weight:700;">Congratulations!</h1>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-bottom:12px;">
        Hello ${escapeHtml(name)}, your administrator account has been <strong style="color:#22C55E;">approved</strong>.
      </p>
      <p style="color:#8291AA;font-size:13px;line-height:1.5;">
        Approval Time: ${escapeHtml(opts?.approvalTime ?? new Date().toLocaleString())}
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #263451;border-radius:18px;background-color:#17213B;margin:20px 0;">
        <tr>
          <td style="padding:20px;color:#B8C4D9;font-size:14px;line-height:2;">
            <p style="margin:0 0 10px;color:#06B6D4;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;font-weight:700;">Account Details</p>
            <strong style="color:#F8FAFC;">Admin ID:</strong> ${escapeHtml(opts?.adminId ?? "—")}<br/>
            <strong style="color:#F8FAFC;">Admin Code:</strong> ${escapeHtml(opts?.adminCode ?? "—")}<br/>
            <strong style="color:#F8FAFC;">Secret Code Expiry:</strong> 30 Days
          </td>
        </tr>
      </table>

      <p style="color:#B8C4D9;font-size:13px;line-height:1.6;margin-bottom:20px;">
        Never share this code with anyone. TuneX and WorldX Team will never ask for your secret code.
      </p>
      <div style="text-align:center;margin:24px 0;">
        <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background:linear-gradient(135deg, #6366F1, #06B6D4);color:#FFFFFF;text-decoration:none;font-weight:700;padding:14px 32px;border-radius:14px;box-shadow:0 4px 20px rgba(99,102,241,0.35);">
          Go To Admin Login
        </a>
      </div>
      <p style="margin:24px 0 0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;text-align:center;">
        TuneX made by WorldX &bull; Powered by WorldX Team
      </p>
    </div>
  </div>`;

  return sendEmail({ to: email, subject, html });
}

/* -------------------------------------------------------------------------- */
/* 7. Secret admin code email                                                  */
/* -------------------------------------------------------------------------- */

export function sendSecretAdminCodeEmail(
  email: string,
  name: string,
  secretCode: string
) {
  const subject = "TuneX Admin Secret Code";

  const html = `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#080B16;padding:36px 16px;">
    <div style="max-width:540px;margin:0 auto;background:#111A32;border:1px solid #263451;border-radius:24px;padding:36px;color:#F8FAFC;box-shadow:0 12px 40px rgba(0,0,0,0.6);">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.25em;text-transform:uppercase;color:#06B6D4;font-weight:700;">Security Token</p>
      <h1 style="margin:0 0 12px;font-size:24px;color:#F8FAFC;font-weight:700;">TuneX Admin Secret Code</h1>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-bottom:12px;">
        Hello ${escapeHtml(name)}, your TuneX administrator account has been approved.
      </p>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-top:14px;">
        Your Secret Code:
      </p>
      <div style="color:#06B6D4;font-size:26px;font-weight:700;letter-spacing:0.25em;text-align:center;padding:20px;background:#17213B;border-radius:14px;border:1px dashed #6366F1;margin:16px 0;">
        ${escapeHtml(secretCode)}
      </div>
      <p style="color:#8291AA;font-size:13px;line-height:1.6;">
        Keep this code private.<br/>
        It is required every time you log in.<br/>
        Do not share it with anyone.
      </p>
      <p style="margin:24px 0 0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;text-align:center;">
        TuneX made by WorldX &bull; Powered by WorldX Team
      </p>
    </div>
  </div>`;

  const text =
    `Hello ${name},\n\n` +
    `Your TuneX administrator account has been approved.\n\n` +
    `Your Secret Code:\n\n` +
    `${secretCode}\n\n` +
    `Keep this code private.\n` +
    `It is required every time you log in.\n` +
    `Do not share it with anyone.\n\n` +
    `TuneX made by WorldX • Powered by WorldX Team`;

  return sendEmail({ to: email, subject, html, text });
}

/** Password-login second factor. This deliberately uses the existing SMTP transporter. */
export function sendAdminSecurityVerificationEmail(input: {
  email: string;
  name: string;
  code: string;
  loginTime: string;
  ipAddress: string;
  location: string;
}) {
  const subject = "TuneX Admin Security Verification";
  const detail = (label: string, value: string) =>
    `<tr><td style="padding:6px 0;color:#6366F1;font-weight:700;">${label}</td><td style="padding:6px 0;color:#F8FAFC;">${escapeHtml(value)}</td></tr>`;
  const html = `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#080B16;padding:36px 16px;">
    <div style="max-width:540px;margin:0 auto;background:#111A32;border:1px solid #263451;border-radius:24px;padding:36px;color:#F8FAFC;box-shadow:0 12px 40px rgba(0,0,0,0.6);">
      <p style="margin:0;color:#06B6D4;font-size:12px;font-weight:800;letter-spacing:.2em;">TUNEX SECURITY</p>
      <h1 style="margin:10px 0 16px;color:#F8FAFC;font-size:24px;font-weight:700;">Verify your administrator login</h1>
      <p style="color:#B8C4D9;line-height:1.6;font-size:14px;">Hello ${escapeHtml(input.name)}, use this code to complete your admin sign-in. It expires in <strong>10 minutes</strong>.</p>
      <div style="margin:24px 0;padding:20px;text-align:center;background:#17213B;border:1px dashed #6366F1;border-radius:14px;color:#06B6D4;font-size:32px;font-weight:800;letter-spacing:.3em;">${escapeHtml(input.code)}</div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;line-height:1.8;">${detail("Admin Name", input.name)}${detail("Admin Email", input.email)}${detail("Login Time", input.loginTime)}${detail("IP Address", input.ipAddress)}${detail("Approximate Location", input.location)}</table>
      <p style="margin:24px 0 0;color:#F59E0B;font-size:13px;line-height:1.6;"><strong>Never share this code with anyone.</strong> If this login was not initiated by you, ignore this email immediately.</p>
      <p style="margin:22px 0 0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;text-align:center;">TuneX made by WorldX &bull; Powered by WorldX Team</p>
    </div>
  </div>`;
  return sendEmail({ to: input.email, subject, html });
}

/* -------------------------------------------------------------------------- */
/* 8. Admin rejected email                                                     */
/* -------------------------------------------------------------------------- */

export function sendAdminRejectedEmail(
  email: string,
  name: string,
  opts?: { reason?: string }
) {
  const subject = "❌ Your TuneX Admin Access Request Was Rejected";

  const reasonHtml = opts?.reason
    ? `<div style="margin:16px 0;padding:16px;background:#17213B;border-radius:12px;border:1px solid rgba(239,68,68,0.3);color:#EF4444;font-size:13px;line-height:1.5;">
         <strong>Reason:</strong> ${escapeHtml(opts.reason)}
       </div>`
    : "";

  const html = `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#080B16;padding:36px 16px;">
    <div style="max-width:540px;margin:0 auto;background:#111A32;border:1px solid #263451;border-radius:24px;padding:36px;color:#F8FAFC;box-shadow:0 12px 40px rgba(0,0,0,0.6);">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.25em;text-transform:uppercase;color:#EF4444;font-weight:700;">Access Decision</p>
      <h1 style="margin:0 0 12px;font-size:24px;color:#F8FAFC;font-weight:700;">Request Rejected</h1>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;">
        Hi ${escapeHtml(name)}, unfortunately your request for TuneX admin access has been <strong style="color:#EF4444;">rejected</strong>. You do not currently have admin privileges.
      </p>
      ${reasonHtml}
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-top:14px;">
        If you believe this was a mistake or have questions, please contact an authorized TuneX administrator.
      </p>
      <p style="margin:24px 0 0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;text-align:center;">
        TuneX made by WorldX &bull; Powered by WorldX Team
      </p>
    </div>
  </div>`;

  return sendEmail({ to: email, subject, html });
}

/* -------------------------------------------------------------------------- */
/* 9. Successful admin login security notification                              */
/* -------------------------------------------------------------------------- */

export function sendAdminLoginNotificationEmail(
  email: string,
  name: string,
  loginTime: string
) {
  const subject = "TuneX — New Admin Sign-In";

  const html = `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#080B16;padding:36px 16px;">
    <div style="max-width:540px;margin:0 auto;background:#111A32;border:1px solid #263451;border-radius:24px;padding:36px;color:#F8FAFC;box-shadow:0 12px 40px rgba(0,0,0,0.6);">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.25em;text-transform:uppercase;color:#06B6D4;font-weight:700;">Security Notice</p>
      <h1 style="margin:0 0 12px;font-size:24px;color:#F8FAFC;font-weight:700;">New Admin Sign-In</h1>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-bottom:14px;">
        A new sign-in to your TuneX admin account was detected.
      </p>
      <div style="margin:16px 0;padding:16px;background:#17213B;border-radius:12px;border:1px solid #263451;color:#B8C4D9;font-size:13px;line-height:1.8;">
        <strong style="color:#F8FAFC;">Account:</strong> ${escapeHtml(name)} (${escapeHtml(email)})<br/>
        <strong style="color:#F8FAFC;">Time:</strong> ${escapeHtml(loginTime)}
      </div>
      <p style="color:#8291AA;font-size:14px;line-height:1.6;">
        If this was not you, please secure your account credentials immediately.
      </p>
      <p style="margin:24px 0 0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;text-align:center;">
        TuneX made by WorldX &bull; Powered by WorldX Team
      </p>
    </div>
  </div>`;

  return sendEmail({ to: email, subject, html });
}

/* -------------------------------------------------------------------------- */
/* 10. TuneX Admin Login Verification email                                      */
/* -------------------------------------------------------------------------- */

export function sendAdminLoginVerificationEmail(
  email: string,
  name: string,
  code: string
) {
  const subject = "TuneX Admin Login Verification";

  const html = `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#080B16;padding:36px 16px;">
    <div style="max-width:540px;margin:0 auto;background:#111A32;border:1px solid #263451;border-radius:24px;padding:36px;color:#F8FAFC;box-shadow:0 12px 40px rgba(0,0,0,0.6);">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.25em;text-transform:uppercase;color:#06B6D4;font-weight:700;">Two-Factor Auth</p>
      <h1 style="margin:0 0 12px;font-size:24px;color:#F8FAFC;font-weight:700;">Login Verification Code</h1>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-bottom:12px;">
        Hello Admin, a login request was detected for your TuneX administrator account.
      </p>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-top:14px;">
        Your verification code is:
      </p>
      <div style="color:#06B6D4;font-size:30px;font-weight:800;letter-spacing:0.25em;text-align:center;padding:20px;background:#17213B;border-radius:14px;border:1px dashed #6366F1;margin:16px 0;">
        ${escapeHtml(code)}
      </div>
      <p style="color:#8291AA;font-size:13px;line-height:1.6;">
        This code will expire in 10 minutes. If this login was not initiated by you, please ignore this email.
      </p>
      <p style="margin:24px 0 0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;text-align:center;">
        TuneX made by WorldX &bull; Powered by WorldX Team
      </p>
    </div>
  </div>`;

  const text =
    `Hello Admin,\n\n` +
    `A login request was detected for your TuneX administrator account.\n\n` +
    `Your verification code is:\n\n` +
    `${code}\n\n` +
    `This code will expire in 10 minutes.\n\n` +
    `If this login was not initiated by you, please ignore this email.\n\n` +
    `TuneX made by WorldX • Powered by WorldX Team`;

  return sendEmail({ to: email, subject, html, text });
}

/* -------------------------------------------------------------------------- */
/* 11. Successful Admin Login email                                            */
/* -------------------------------------------------------------------------- */

export function sendSuccessfulAdminLoginEmail(
  email: string,
  name: string,
  loginTime: string,
  ipAddress?: string
) {
  const subject = "Successful Admin Login";
  const dateStr = new Date(loginTime).toLocaleDateString();
  const timeStr = new Date(loginTime).toLocaleTimeString();
  const ipDisplay = ipAddress && ipAddress !== "unknown" ? escapeHtml(ipAddress) : "Not available";

  const html = `
  <div style="font-family:Inter,Segoe UI,Arial,sans-serif;background:#080B16;padding:36px 16px;">
    <div style="max-width:540px;margin:0 auto;background:#111A32;border:1px solid #263451;border-radius:24px;padding:36px;color:#F8FAFC;box-shadow:0 12px 40px rgba(0,0,0,0.6);">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.25em;text-transform:uppercase;color:#22C55E;font-weight:700;">Security Audit</p>
      <h1 style="margin:0 0 12px;font-size:24px;color:#F8FAFC;font-weight:700;">Successful Admin Login</h1>
      <p style="color:#B8C4D9;font-size:14px;line-height:1.6;margin-bottom:12px;">
        Hello Admin, your TuneX administrator account has successfully logged in.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #263451;border-radius:14px;background-color:#17213B;margin:16px 0;">
        <tr><td style="padding:16px 20px;color:#B8C4D9;font-size:13px;line-height:2;">
          <strong style="color:#F8FAFC;">Date:</strong> ${escapeHtml(dateStr)}<br/>
          <strong style="color:#F8FAFC;">Time:</strong> ${escapeHtml(timeStr)}<br/>
          <strong style="color:#F8FAFC;">IP Address:</strong> ${ipDisplay}
        </td></tr>
      </table>
      <p style="color:#8291AA;font-size:13px;line-height:1.6;">
        If this was you, no action is required. If you do not recognize this login, change your password immediately.
      </p>
      <p style="margin:24px 0 0;color:#8291AA;font-size:12px;border-top:1px solid #263451;padding-top:16px;text-align:center;">
        TuneX made by WorldX &bull; Powered by WorldX Team
      </p>
    </div>
  </div>`;

  const text =
    `Hello Admin,\n\n` +
    `Your TuneX administrator account has successfully logged in.\n\n` +
    `Login Details:\n\n` +
    `Date: ${dateStr}\n` +
    `Time: ${timeStr}\n` +
    `IP Address: ${ipAddress && ipAddress !== "unknown" ? ipAddress : "Not available"}\n\n` +
    `If this was you, no action is required.\n\n` +
    `If you do not recognize this login, change your password immediately.\n\n` +
    `TuneX made by WorldX • Powered by WorldX Team`;

  return sendEmail({ to: email, subject, html, text });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
