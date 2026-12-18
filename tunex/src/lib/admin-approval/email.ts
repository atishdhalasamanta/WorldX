import "server-only";

import { sendEmail as sendSmtpEmail } from "@/lib/smtp/transporter";

/**
 * Company approval email for the Admin Registration System.
 *
 * SECURITY:
 * - server-only module; no NEXT_PUBLIC secrets used.
 * - Never includes the plaintext password.
 * - Buttons point at backend APIs that validate the single-use token.
 */

const EMAIL_FROM =
  process.env.EMAIL_FROM ??
  process.env.EMAIL_USER ??
  process.env.SMTP_USER ??
  "noreply@tunex.com";

const APP_NAME = "TuneX";

export interface CompanyApprovalEmailInput {
  to: string;
  adminName: string;
  adminEmail: string;
  phone?: string | null;
  role: string;
  adminCode: string;
  registrationDateTime: string;
  registrationId: string;
  approvalToken: string;
  country?: string | null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface PasswordResetEmailInput {
  to: string;
  adminName: string;
  resetUrl: string;
  expiresIn: string;
  supportEmail: string;
}

export async function sendPasswordResetEmail(
  input: PasswordResetEmailInput
): Promise<boolean> {
  const subject = `TuneX — Reset Your Admin Password`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
  <style>
    .approval-action-cell { display: block; padding: 8px 0; text-align: center; }
    .approval-action { display: block; width: 100%; max-width: 280px; box-sizing: border-box; margin: 0 auto; }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#080B16;-webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#080B16;">
    <tr>
      <td align="center" style="padding:36px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#111A32;border:1px solid #263451;border-radius:24px;color:#F8FAFC;font-family:Inter,Segoe UI,Arial,sans-serif;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,0.65);">
          <tr>
            <td align="center" style="padding:36px 36px 8px;">
              <p style="margin:0;font-size:11px;letter-spacing:0.3em;text-transform:uppercase;color:#06B6D4;font-weight:700;">
                TuneX Security
              </p>
              <h1 style="margin:10px 0 0;font-size:24px;color:#F8FAFC;font-weight:700;">
                Reset Your Password
              </h1>
              <p style="margin:8px 0 0;font-size:14px;color:#B8C4D9;line-height:1.6;">
                Click the button below to set a new password. This link will expire in ${escapeHtml(input.expiresIn)}.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:28px 36px;">
              <a href="${escapeHtml(input.resetUrl)}" target="_blank" style="display:inline-block;background:linear-gradient(135deg, #6366F1, #06B6D4);color:#FFFFFF;text-decoration:none;font-weight:700;font-size:15px;padding:15px 36px;border-radius:14px;box-shadow:0 4px 20px rgba(99,102,241,0.35);font-family:Inter,Segoe UI,Arial,sans-serif;">
                Reset Password
              </a>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:0 36px 36px;">
              <p style="margin:0 0 8px;color:#8291AA;font-size:12px;line-height:1.5;">
                If you didn't request a password reset, you can safely ignore this email.
              </p>
              <p style="margin:0 0 16px;color:#8291AA;font-size:12px;">
                Need help? Contact <a href="mailto:${escapeHtml(input.supportEmail)}" style="color:#06B6D4;text-decoration:none;">${escapeHtml(input.supportEmail)}</a>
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

  const text =
    `Hello ${input.adminName},\n\n` +
    `Use the link below to reset your TuneX admin password.\n\n` +
    `${input.resetUrl}\n\n` +
    `This link expires in ${input.expiresIn}.\n\n` +
    `If you didn't request this, you can ignore this email.\n\n` +
    `Need help? Contact ${input.supportEmail}\n\n` +
    `TuneX – Powered by WorldX Team`;

  const result = await sendSmtpEmail({
    from: `"${APP_NAME}" <${EMAIL_FROM}>`,
    to: input.to,
    subject,
    text,
    html,
  });

  if (result) {
    console.log(`[password-reset-email] Email sent successfully to ${input.to}`);
  } else {
    console.error(`[password-reset-email] Email send failed for ${input.to}`);
  }

  return result;
}

export async function sendCompanyApprovalEmail(
  input: CompanyApprovalEmailInput
): Promise<boolean> {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const approveUrl = `${base}/api/admin/approve?token=${encodeURIComponent(
    input.approvalToken
  )}`;
  const rejectUrl = `${base}/api/admin/reject?token=${encodeURIComponent(
    input.approvalToken
  )}`;

  const subject = `TuneX — New Admin Registration Requires Approval`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#080B16;-webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#080B16;">
    <tr>
      <td align="center" style="padding:36px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#111A32;border:1px solid #263451;border-radius:24px;color:#F8FAFC;font-family:Inter,Segoe UI,Arial,sans-serif;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,0.65);">
          <!-- TuneX Header -->
          <tr>
            <td align="center" style="padding:36px 36px 8px;">
              <p style="margin:0;font-size:11px;letter-spacing:0.3em;text-transform:uppercase;color:#06B6D4;font-weight:700;">
                TuneX Admin Portal
              </p>
              <h1 style="margin:10px 0 0;font-size:24px;color:#F8FAFC;font-weight:700;">
                New Admin Registration
              </h1>
              <p style="margin:8px 0 0;font-size:14px;color:#B8C4D9;line-height:1.6;">
                A new administrator requested access. Please review and approve or reject below.
              </p>
            </td>
          </tr>

          <!-- Admin Details Card -->
          <tr>
            <td style="padding:22px 36px 0;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #263451;border-radius:18px;background-color:#17213B;">
                <tr>
                   <td style="padding:20px;color:#B8C4D9;font-size:14px;line-height:2;">
                      <p style="margin:0 0 10px;color:#06B6D4;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;font-weight:700;">Admin Details</p>
                       <strong style="color:#F8FAFC;">Admin Name:</strong> ${escapeHtml(input.adminName)}<br/>
                       <strong style="color:#F8FAFC;">Admin Email:</strong> ${escapeHtml(input.adminEmail)}<br/>
                       <strong style="color:#F8FAFC;">Role:</strong> ${escapeHtml(input.role)}<br/>
                      <strong style="color:#F8FAFC;">Registration Date &amp; Time:</strong> ${escapeHtml(input.registrationDateTime)}<br/>
                      <strong style="color:#F8FAFC;">Registration ID:</strong> ${escapeHtml(input.registrationId)}<br/>
                      <strong style="color:#F8FAFC;">Country:</strong> ${escapeHtml(input.country ?? "—")}<br/>
                       ${input.phone ? `<strong style="color:#F8FAFC;">Phone:</strong> ${escapeHtml(input.phone)}<br/>` : ""}
                     </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Approve / Reject buttons -->
          <tr>
            <td align="center" style="padding:28px 36px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td class="approval-action-cell">
                    <a class="approval-action" href="${approveUrl}" target="_blank" style="background-color:#22C55E;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:15px;padding:15px 28px;border-radius:14px;border:1px solid #16A34A;font-family:Inter,Segoe UI,Arial,sans-serif;display:inline-block;">
                      &#x2714; APPROVE ADMIN
                    </a>
                  </td>
                  <td class="approval-action-cell">
                    <a class="approval-action" href="${rejectUrl}" target="_blank" style="background-color:#EF4444;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:15px;padding:15px 28px;border-radius:14px;border:1px solid #DC2626;font-family:Inter,Segoe UI,Arial,sans-serif;display:inline-block;">
                      &#x2716; REJECT ADMIN
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:0 36px 36px;">
              <p style="margin:0 0 10px;color:#8291AA;font-size:12px;line-height:1.5;">
                This approval link is secure, single-use, and expires in 24 hours. It becomes invalid immediately after being used.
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

  const text =
    `New TuneX admin registration from ${input.adminName} (${input.adminEmail}).\n` +
    `${input.phone ? `Phone: ${input.phone}\n` : ""}` +
    `Role: ${input.role}\nAdmin Code: ${input.adminCode}\n` +
    `Registration: ${input.registrationDateTime}\nID: ${input.registrationId}\n\n` +
    `Approve: ${approveUrl}\nReject: ${rejectUrl}\n\n` +
    `TuneX – Powered by WorldX Team`;

  const result = await sendSmtpEmail({
    from: `"${APP_NAME}" <${EMAIL_FROM}>`,
    to: input.to,
    subject,
    text,
    html,
  });

  if (result) {
    console.log(`[company-approval-email] Email sent successfully to ${input.to}`);
  } else {
    console.error(`[company-approval-email] Email send failed for ${input.to}`);
  }

  return result;
}
