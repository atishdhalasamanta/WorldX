import "server-only";

import crypto from "crypto";
import { randomUUID } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type {
  AdminAccount,
  AdminRequest,
  AdminStatus,
  AdminRole,
  NewAdminInput,
  AdminRequestInput,
  AccountStatus,
} from "./types";

const ACCOUNTS_TABLE = "admin_accounts";
const REQUESTS_TABLE = "admin_requests";
const ADMIN_TABLE = "admin";



let schemaValidationPromise: Promise<void> | null = null;

export async function validateAdminSchema(): Promise<void> {
  if (schemaValidationPromise) return schemaValidationPromise;

  schemaValidationPromise = (async () => {
    try {
      const [
        { error: accountError },
        { error: requestError },
      ] = await Promise.all([
        supabaseAdmin
          .from(ACCOUNTS_TABLE)
          .select("id", { head: true, count: "exact" }),

        supabaseAdmin
          .from(REQUESTS_TABLE)
          .select("id", { head: true, count: "exact" }),
      ]);

      if (accountError) {
        console.error(
          "[admin-approval] Cannot access admin_accounts:",
          accountError.message
        );
      }

      if (requestError) {
        console.error(
          "[admin-approval] Cannot access admin_requests:",
          requestError.message
        );
      }

      if (!accountError && !requestError) {
        console.log("[admin-approval] Schema validation passed.");
      }
    } catch (err) {
      console.error("[admin-approval] Schema validation failed:", err);
    }
  })();

  return schemaValidationPromise;
}

export async function ensureSchemaValidated(): Promise<void> {
  await validateAdminSchema();
}





export async function findAdminByEmail(
  email: string
): Promise<AdminAccount | null> {
  const { data, error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .select("*")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();

  if (error) {
    console.error("[admin-approval] findAdminByEmail error:", error);
    return null;
  }
  return (data as AdminAccount | null) ?? null;
}

/**
 * Find admin account ID (UUID) by email.
 * Returns null if admin not found.
 * Used to fetch approver UUID for approved_by fields.
 */
export async function findAdminIdByEmail(
  email: string
): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .select("id")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();

  if (error) {
    console.error("[admin-approval] findAdminIdByEmail error:", error);
    return null;
  }
  return (data as { id: string } | null)?.id ?? null;
}

export async function findAuthUserByEmail(
  email: string
): Promise<{ id: string; email: string } | null> {
  const normalizedEmail = email.trim().toLowerCase();
  let page = 1;

  while (true) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page,
      perPage: 1000,
    });

    if (error) {
      console.error("[admin-approval] findAuthUserByEmail error:", error);
      return null;
    }

    if (!data) {
      return null;
    }

    const user = data.users.find(
      (u) => u.email?.toLowerCase() === normalizedEmail
    );

    if (user) {
      return { id: user.id, email: user.email ?? normalizedEmail };
    }

    if (!data.has_next_page) {
      break;
    }

    page++;
  }

  return null;
}

export async function findAdminById(id: string): Promise<AdminAccount | null> {
  const { data, error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[admin-approval] findAdminById error:", error);
    return null;
  }
  return (data as AdminAccount | null) ?? null;
}

export async function findAdminBySupabaseUserId(
  supabaseUserId: string
): Promise<AdminAccount | null> {
  const { data, error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .select("*")
    .eq("supabase_user_id", supabaseUserId)
    .maybeSingle();

  if (error) {
    console.error("[admin-approval] findAdminBySupabaseUserId error:", error);
    return null;
  }
  return (data as AdminAccount | null) ?? null;
}

export async function findAdminByAdminId(
  adminId: string
): Promise<AdminAccount | null> {
  const { data, error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .select("*")
    .eq("admin_id", adminId)
    .maybeSingle();

  if (error) {
    console.error("[admin-approval] findAdminByAdminId error:", error);
    return null;
  }
  return (data as AdminAccount | null) ?? null;
}

export async function findRequestByToken(
  token: string
): Promise<AdminRequest | null> {
  const { data, error } = await supabaseAdmin
    .from(REQUESTS_TABLE)
    .select("*")
    .eq("approval_token", token)
    .eq("status", "pending")
    .maybeSingle();

  if (error) {
    console.error("[admin-approval] findRequestByToken error:", error);
    return null;
  }
  return (data as AdminRequest | null) ?? null;
}

export async function findPendingRequestByEmail(
  email: string
): Promise<AdminRequest | null> {
  const { data, error } = await supabaseAdmin
    .from(REQUESTS_TABLE)
    .select("*")
    .eq("email", email.trim().toLowerCase())
    .eq("status", "pending")
    .maybeSingle();

  if (error) {
    console.error("[admin-approval] findPendingRequestByEmail error:", error);
    return null;
  }
  return (data as AdminRequest | null) ?? null;
}

export async function findRequestByRequestNumber(
  requestNumber: string
): Promise<AdminRequest | null> {
  const { data, error } = await supabaseAdmin
    .from(REQUESTS_TABLE)
    .select("*")
    .eq("request_number", requestNumber)
    .maybeSingle();

  if (error) {
    console.error("[admin-approval] findRequestByRequestNumber error:", error);
    return null;
  }
  return (data as AdminRequest | null) ?? null;
}

export async function findRequestById(id: string): Promise<AdminRequest | null> {
  const { data, error } = await supabaseAdmin
    .from(REQUESTS_TABLE)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[admin-approval] findRequestById error:", error);
    return null;
  }
  return (data as AdminRequest | null) ?? null;
}

export async function insertAdminRequest(
  input: AdminRequestInput
): Promise<{ request: AdminRequest | null; error: string | null }> {
  const insertPayload: Record<string, unknown> = {
    full_name: input.full_name,
    email: input.email,
    role_requested: input.role_requested,
    request_number: input.request_number,
    status: "pending",
    password_hash: input.password_hash,
    password_encrypted: input.password_encrypted,
    approval_token: input.approval_token,
    approval_token_expires_at: input.token_expiry,
  };

  if (input.country) {
    insertPayload.country = input.country;
  }
  if (input.phone) {
    insertPayload.phone = input.phone;
  }
  if (input.supabase_user_id) {
    insertPayload.supabase_user_id = input.supabase_user_id;
  }

  const { data, error } = await supabaseAdmin
    .from(REQUESTS_TABLE)
    .insert(insertPayload)
    .select("*")
    .single();

  if (error) {
    console.error('[admin-approval] insertAdminRequest failed:', {
      table: REQUESTS_TABLE,
      operation: 'insert',
      payload: insertPayload,
      error: error.message,
      code: error.code,
    });
    return { request: null, error: error.message };
  }
  return { request: data as AdminRequest, error: null };
}

export async function updateRequestApproved(
  id: string,
  approvedBy: string | null
): Promise<{ error: string | null }> {
  const now = new Date().toISOString();

  const { error } = await supabaseAdmin
    .from(REQUESTS_TABLE)
    .update({
      status: "approved",
      approved_by: approvedBy,
      approved_at: now,
      updated_at: now,
      password_encrypted: null,
      password_hash: null,
    })
    .eq("id", id);

  if (error) {
    console.error("[admin-approval] updateRequestApproved error:", {
      requestId: id,
      approvedBy,
      error: error.message,
      code: error.code,
    });
  }

  return { error: error?.message ?? null };
}

export async function updateRequestRejected(
  id: string,
  rejectedBy: string | null
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(REQUESTS_TABLE)
    .update({
      status: "rejected",
      rejected_by: rejectedBy,
      rejected_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function updateAdminAccountApproved(
  id: string,
  approvedBy: string | null
): Promise<{ error: string | null }> {
  const now = new Date().toISOString();

  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      status: "approved",
      approved_at: now,
      approved_by: approvedBy,
      updated_at: now,
    })
    .eq("id", id);

  if (error) {
    console.error("[admin-approval] updateAdminAccountApproved error:", {
      accountId: id,
      approvedBy,
      error: error.message,
      code: error.code,
    });
  }

  return { error: error?.message ?? null };
}

export async function insertAdminAccount(
  input: NewAdminInput & {
    secret_code_hash: string;
    secret_code_expiry: string;
    secret_code_encrypted: string;
    status: AdminStatus;
    account_status?: AccountStatus;
    admin_id: string;
    supabase_user_id?: string | null;
  }
): Promise<{ admin: AdminAccount | null; error: string | null }> {
  const insertPayload: Record<string, unknown> = {
    admin_id: input.admin_id,
    full_name: input.full_name,
    email: input.email,
    password_hash: input.password_hash,
    password_encrypted: input.password_encrypted,
    role: input.role,
    admin_code: input.admin_code,
    secret_code_hash: input.secret_code_hash,
    secret_code_encrypted: input.secret_code_encrypted,
    secret_code_expiry: input.secret_code_expiry,
    secret_code_generated: true,
    secret_code_sent: true,
    secret_code_generated_at: new Date().toISOString(),
    secret_verified: false,
    failed_attempts: 0,
    failed_secret_attempts: 0,
    first_login_completed: false,
    login_count: 0,
    account_status: input.account_status ?? "active",
    status: input.status,
    approval_token: input.approval_token,
    token_expiry: input.token_expiry,
  };

  if (input.phone) {
    insertPayload.phone = input.phone;
  }
  if (input.supabase_user_id) {
    insertPayload.supabase_user_id = input.supabase_user_id;
  }

  const { data, error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .insert(insertPayload)
    .select("*")
    .single();

  if (error) {
    console.error('[admin-approval] insertAdminAccount failed:', {
      table: ACCOUNTS_TABLE,
      operation: 'insert',
      payload: insertPayload,
      error: error.message,
      code: error.code,
    });
    return { admin: null, error: error.message };
  }
  return { admin: data as AdminAccount, error: null };
}

export async function updateAdminLastLogin(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function updateAdminLoginCount(
  id: string
): Promise<{ error: string | null }> {
  const { data: current, error: fetchError } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .select("login_count")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError.message };
  }

  const currentCount = (current as { login_count?: number } | null)?.login_count ?? 0;

  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      last_login_at: new Date().toISOString(),
      login_count: currentCount + 1,
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function setLoginSecret(
  id: string,
  hash: string,
  expiresAt: string
): Promise<{ error: string | null }> {
  console.log("[setLoginSecret] Setting login secret for admin:", id);
  console.log("[setLoginSecret] Hash length:", hash.length, "first 20 chars:", hash.substring(0, 20) + "...");
  console.log("[setLoginSecret] Expires at:", expiresAt);
  
  const { error, data } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      login_secret_hash: hash,
      login_secret_expires_at: expiresAt,
      login_secret_attempts: 0,
      login_secret_locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("login_secret_hash, login_secret_expires_at")
    .maybeSingle();

  if (error) {
    console.error("[setLoginSecret] Database update FAILED:", {
      adminId: id,
      error: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
    });
    return { error: error.message };
  }

  console.log("[setLoginSecret] Database update succeeded for admin:", id);
  console.log("[setLoginSecret] Returned data:", {
    hasHash: !!data?.login_secret_hash,
    hashLength: data?.login_secret_hash?.length,
    expiresAt: data?.login_secret_expires_at,
  });

  if (!data?.login_secret_hash) {
    console.error("[setLoginSecret] CRITICAL: Update succeeded but login_secret_hash is NULL in returned data!");
    return { error: "Hash was not stored despite successful update" };
  }

  return { error: null };
}

export async function clearLoginSecret(id: string): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      login_secret_hash: null,
      login_secret_expires_at: null,
      login_secret_attempts: 0,
      login_secret_locked_until: null,
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function incrementLoginSecretAttempts(
  id: string
): Promise<{ error: string | null }> {
  const { data: current, error: fetchError } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .select("login_secret_attempts")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError.message };
  }

  const currentCount = (current as { login_secret_attempts?: number } | null)?.login_secret_attempts ?? 0;
  const attempts = currentCount + 1;
  const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;

  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      login_secret_attempts: attempts,
      login_secret_locked_until: lockedUntil,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function resetLoginSecretAttempts(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      login_secret_attempts: 0,
      login_secret_locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function updateAdminSecretVerified(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      secret_verified: true,
      first_login_completed: true,
      verified_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function incrementAdminFailedAttempts(
  id: string
): Promise<{ error: string | null }> {
  const { data: current, error: fetchError } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .select("failed_attempts")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError.message };
  }

  const currentCount = (current as { failed_attempts?: number } | null)?.failed_attempts ?? 0;

  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      failed_attempts: currentCount + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function resetAdminFailedAttempts(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      failed_attempts: 0,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function updateAdminSecretCodeExpiry(
  id: string,
  newExpiry: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      secret_code_expiry: newExpiry,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function updateSecretCodeGenerated(
  id: string,
  hash: string,
  encryptedCode: string,
  expiry: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      secret_code_hash: hash,
      secret_code_encrypted: encryptedCode,
      secret_code_expiry: expiry,
      secret_code_expires_at: expiry,
      secret_code_generated: true,
      secret_code_sent: true,
      secret_code_generated_at: new Date().toISOString(),
      secret_code_verified: false,
      failed_secret_attempts: 0,
      last_secret_attempt_at: null,
      secret_verification_locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function incrementFailedSecretAttempts(
  id: string
): Promise<{ error: string | null }> {
  const { data: current, error: fetchError } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .select("failed_secret_attempts")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError.message };
  }

  const currentCount = (current as { failed_secret_attempts?: number } | null)?.failed_secret_attempts ?? 0;

  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      failed_secret_attempts: currentCount + 1,
      last_secret_attempt_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function resetFailedSecretAttempts(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      failed_secret_attempts: 0,
      last_secret_attempt_at: null,
      secret_verification_locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function updateSecretCodeVerified(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      secret_code_verified_at: new Date().toISOString(),
      secret_verified: true,
      first_login_completed: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function forgotSecretCode(
  id: string,
  newHash: string,
  newEncryptedCode: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      secret_code_hash: newHash,
      secret_code_encrypted: newEncryptedCode,
      secret_code_generated: true,
      secret_code_sent: true,
      secret_code_generated_at: new Date().toISOString(),
      secret_code_verified_at: null,
      secret_verified: false,
      first_login_completed: false,
      failed_secret_attempts: 0,
      last_secret_attempt_at: null,
      secret_verification_locked_until: null,
      secret_code_expiry: null,
      secret_code_expires_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function incrementFailedLogin(
  ip_address: string
): Promise<{ error: string | null }> {
  const { data: existing, error: fetchError } = await supabaseAdmin
    .from("failed_logins")
    .select("*")
    .eq("ip_address", ip_address)
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError.message };
  }

  const now = new Date().toISOString();
  const attempts = (existing?.attempts ?? 0) + 1;

  if (existing) {
    const { error } = await supabaseAdmin
      .from("failed_logins")
      .update({ attempts, last_attempt_at: now })
      .eq("ip_address", ip_address);

    return { error: error?.message ?? null };
  }

  const { error } = await supabaseAdmin
    .from("failed_logins")
    .insert({ ip_address, attempts, last_attempt_at: now });

  return { error: error?.message ?? null };
}

export async function insertLoginHistory(input: {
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

/** Resolve a pending admin_accounts row strictly by its approval token. */
export async function findPendingByToken(
  token: string
): Promise<AdminAccount | null> {
  const { data, error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .select("*")
    .eq("approval_token", token)
    .eq("status", "pending")
    .maybeSingle();

  if (error) {
    console.error("[admin-approval] findPendingByToken error:", error);
    return null;
  }
  return (data as AdminAccount | null) ?? null;
}

/* -------------------------------------------------------------------------- */
/* Password reset token helpers                                               */
/* -------------------------------------------------------------------------- */

const PASSWORD_RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

export function generatePasswordResetToken(): {
  token: string;
  hashedToken: string;
  expiresAt: string;
} {
  const token = randomUUID();
  const hashedToken = hashToken(token);
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS).toISOString();
  return { token, hashedToken, expiresAt };
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function findAdminByResetToken(
  token: string
): Promise<{ admin: AdminAccount; tokenRecord: { id: string; email: string } | null } | null> {
  const hashedToken = hashToken(token);
  const { data, error } = await supabaseAdmin
    .from("password_reset_tokens")
    .select("id, admin_id, email, used, expires_at")
    .eq("hashed_token", hashedToken)
    .eq("used", false)
    .gte("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error) {
    console.error("[password-reset] find token error:", error);
    return null;
  }
  if (!data) return null;

  const admin = await findAdminByEmail(data.email);
  if (!admin) return null;

  return { admin, tokenRecord: { id: data.id, email: data.email } };
}

export async function insertPasswordResetToken(
  adminId: string,
  email: string,
  token: string,
  hashedToken: string,
  expiresAt: string,
  ipAddress?: string | null,
  userAgent?: string | null
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from("password_reset_tokens")
    .insert({
      admin_id: adminId,
      email,
      token,
      hashed_token: hashedToken,
      expires_at: expiresAt,
      used: false,
      ip_address: ipAddress ?? null,
      user_agent: userAgent ?? null,
    });

  return { error: error?.message ?? null };
}

export async function markPasswordResetTokenUsed(tokenId: string): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from("password_reset_tokens")
    .update({ used: true, used_at: new Date().toISOString() })
    .eq("id", tokenId);

  return { error: error?.message ?? null };
}

export async function invalidateAllPasswordResetTokens(email: string): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from("password_reset_tokens")
    .update({ used: true, used_at: new Date().toISOString() })
    .eq("email", email)
    .eq("used", false);

  return { error: error?.message ?? null };
}

export async function approveAdmin(
  id: string,
  clearEncryptedPassword = false
): Promise<{ error: string | null }> {
  const updateData: Record<string, unknown> = {
    status: "approved",
    approved_at: new Date().toISOString(),
    approval_token: null,
    token_expiry: null,
    updated_at: new Date().toISOString(),
  };

  if (clearEncryptedPassword) {
    updateData.password_encrypted = null;
  }

  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update(updateData)
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function rejectAdmin(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(ACCOUNTS_TABLE)
    .update({
      status: "rejected",
      rejected_at: new Date().toISOString(),
      approval_token: null,
      token_expiry: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { error: error?.message ?? null };
}

export function isExpired(expiry: string | null): boolean {
  if (!expiry) return true;
  return new Date(expiry).getTime() < Date.now();
}

export function mapAdminAccountRoleToPublicRole(): "admin" {
  return "admin";
}

export function statusLabel(status: AdminStatus): string {
  switch (status) {
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
    default:
      return "Pending";
  }
}

/* -------------------------------------------------------------------------- */
/* Public.admin sync helpers                                                   */
/* -------------------------------------------------------------------------- */

export interface PublicAdminRow {
  id: string;
  supabase_user_id: string;
  email: string;
  full_name: string;
  role: string;
  approval_status: string;
  approved_at: string | null;
  approved_by: string | null;
  rejected_at: string | null;
  rejected_by: string | null;
  created_at: string;
  updated_at: string;
}

export async function upsertPublicAdminBySupabaseUserId(input: {
  supabase_user_id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  approval_status: AdminStatus;
}): Promise<{ data: PublicAdminRow | null; error: string | null }> {
  const mappedRole = mapAdminAccountRoleToPublicRole();
  const { data, error } = await supabaseAdmin
    .from(ADMIN_TABLE)
    .upsert(
      {
        supabase_user_id: input.supabase_user_id,
        email: input.email.toLowerCase(),
        full_name: input.full_name,
        role: mappedRole,
        approval_status: input.approval_status,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "supabase_user_id" }
    )
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }
  return { data: data as PublicAdminRow, error: null };
}

export async function approvePublicAdmin(input: {
  supabase_user_id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  approved_by: string | null;
}): Promise<{ data: PublicAdminRow | null; error: string | null }> {
  const mappedRole = mapAdminAccountRoleToPublicRole();
  const { data, error } = await supabaseAdmin
    .from(ADMIN_TABLE)
    .upsert(
      {
        supabase_user_id: input.supabase_user_id,
        email: input.email.toLowerCase(),
        full_name: input.full_name,
        role: mappedRole,
        approval_status: "approved",
        approved_at: new Date().toISOString(),
        approved_by: input.approved_by,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "supabase_user_id" }
    )
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }
  return { data: data as PublicAdminRow, error: null };
}

export async function rejectPublicAdmin(input: {
  supabase_user_id: string;
  rejected_by: string | null;
}): Promise<{ data: PublicAdminRow | null; error: string | null }> {
  const { data, error } = await supabaseAdmin
    .from(ADMIN_TABLE)
    .upsert(
      {
        supabase_user_id: input.supabase_user_id,
        approval_status: "rejected",
        rejected_at: new Date().toISOString(),
        rejected_by: input.rejected_by,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "supabase_user_id" }
    )
    .select("*")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }
  return { data: data as PublicAdminRow, error: null };
}

export async function invalidateRequestToken(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(REQUESTS_TABLE)
    .update({
      approval_token: null,
      approval_token_expires_at: null,
      password_encrypted: null,
      password_hash: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("[admin-approval] invalidateRequestToken error:", {
      requestId: id,
      error: error.message,
    });
  } else {
    console.log("[admin-approval] Token invalidated for request:", { id });
  }

  return { error: error?.message ?? null };
}

export async function updateRequestFailed(
  id: string,
  failedBy: string | null
): Promise<{ error: string | null }> {
  const now = new Date().toISOString();

  const { error } = await supabaseAdmin
    .from(REQUESTS_TABLE)
    .update({
      status: "rejected",
      approved_at: now,
      approved_by: failedBy,
      updated_at: now,
      approval_token: null,
      approval_token_expires_at: null,
      password_encrypted: null,
      password_hash: null,
    })
    .eq("id", id);

  if (error) {
    console.error("[admin-approval] updateRequestFailed error:", {
      requestId: id,
      failedBy,
      error: error.message,
    });
  } else {
    console.log("[admin-approval] Request marked as failed:", {
      id,
      failedBy,
    });
  }

  return { error: error?.message ?? null };
}
