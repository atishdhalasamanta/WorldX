import "server-only";

import nodemailer from "nodemailer";

/**
 * Reusable SMTP transporter module for Gmail SMTP.
 *
 * SECURITY:
 * - server-only module; no NEXT_PUBLIC secrets used.
 * - Supports both EMAIL_USER/EMAIL_APP_PASSWORD and SMTP_USER/SMTP_PASSWORD formats.
 * - Verifies transporter before returning.
 * - Retries once on failure.
 */

const EMAIL_USER = process.env.EMAIL_USER ?? process.env.SMTP_USER;
const EMAIL_APP_PASSWORD = process.env.EMAIL_APP_PASSWORD ?? process.env.SMTP_PASSWORD;
const EMAIL_HOST = process.env.EMAIL_HOST ?? "smtp.gmail.com";
const EMAIL_PORT = Number(process.env.EMAIL_PORT ?? 465);
const EMAIL_SECURE = process.env.EMAIL_SECURE !== "false";
const EMAIL_FROM = process.env.EMAIL_FROM ?? EMAIL_USER ?? "noreply@tunex.com";

let smtpTransport: nodemailer.Transporter | null = null;

function getSmtpTransport(): nodemailer.Transporter | null {
  if (!EMAIL_USER || !EMAIL_APP_PASSWORD) {
    console.error("[smtp] EMAIL_USER/SMTP_USER or EMAIL_APP_PASSWORD/SMTP_PASSWORD not configured");
    return null;
  }

  const user = EMAIL_USER.trim();
  const pass = EMAIL_APP_PASSWORD.replace(/\s+/g, "").trim();

  return nodemailer.createTransport({
    host: EMAIL_HOST,
    port: EMAIL_PORT,
    secure: EMAIL_SECURE,
    auth: { user, pass },
  });
}

/**
 * Get a verified SMTP transporter. Caches the transporter after first successful verification.
 */
export async function getVerifiedTransport(): Promise<nodemailer.Transporter | null> {
  if (smtpTransport) {
    return smtpTransport;
  }

  const transport = getSmtpTransport();
  if (!transport) {
    return null;
  }

  try {
    await transport.verify();
    console.log("[smtp] SMTP transporter verified successfully");
    smtpTransport = transport;
    return transport;
  } catch (err) {
    console.error("[smtp] SMTP transporter verification failed:", err);
    return null;
  }
}

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
}

/**
 * Send an email via Nodemailer/SMTP with retry logic.
 *
 * Returns `true` if the provider accepted the message, `false` if email is
 * not configured or the send failed. Callers should treat a `false` result as
 * non-fatal — the database transaction must NOT be rolled back because email
 * failed.
 */
export async function sendEmail(input: SendEmailInput): Promise<boolean> {
  const text = input.text ?? input.html.replace(/<[^>]+>/g, "");
  const from = input.from ?? EMAIL_FROM;

  const transport = await getVerifiedTransport();
  if (!transport) {
    console.error("[smtp] SMTP transporter not available. Email send failed.");
    return false;
  }

  const maxRetries = 1;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      await transport.sendMail({
        from,
        to: input.to,
        subject: input.subject,
        text,
        html: input.html,
      });
      console.log(`[smtp] Email sent successfully to ${input.to}`);
      return true;
    } catch (err) {
      lastError = err as Error;
      console.error(`[smtp] SMTP send attempt ${attempt + 1} failed for ${input.to}:`, err);
      
      if (attempt < maxRetries) {
        console.log(`[smtp] Retrying email send to ${input.to}...`);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }

  console.error(`[smtp] SMTP failed to send email to ${input.to} after ${maxRetries + 1} attempts:`, lastError);
  return false;
}

export function isSmtpConfigured(): boolean {
  return !!(EMAIL_USER && EMAIL_APP_PASSWORD);
}
