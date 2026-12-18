export type AdminStatus = "pending" | "approved" | "rejected";

export type AdminRole = "admin";

export type AccountStatus = "active" | "suspended" | "locked";

export interface AdminAccount {
  id: string;
  supabase_user_id: string | null;
  admin_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  password_hash: string | null;
  password_encrypted: string | null;
  role: AdminRole;
  admin_code: string;
  secret_code_hash: string | null;
  secret_code_encrypted: string | null;
  secret_code_expiry: string | null;
  secret_code_expires_at?: string | null;
  secret_code_generated: boolean;
  secret_code_sent: boolean;
  secret_code_generated_at: string | null;
  secret_code_verified_at: string | null;
  secret_code_attempts?: number;
  failed_secret_attempts: number;
  last_secret_attempt_at: string | null;
  last_secret_code_sent_at?: string | null;
  secret_verification_locked_until?: string | null;
  secret_verified: boolean;
  verified_at?: string | null;
  failed_attempts: number;
  first_login_completed: boolean;
  login_count: number;
  account_status: AccountStatus;
  status: AdminStatus;
  login_secret_hash: string | null;
  login_secret_expires_at: string | null;
  login_secret_attempts: number;
  login_secret_locked_until: string | null;
  approved?: boolean;
  rejected?: boolean;
  approval_token: string | null;
  token_expiry: string | null;
  approved_at: string | null;
  rejected_at: string | null;
  approved_by: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
  organization?: string | null;
}

export interface AdminRequest {
  id: string;
  supabase_user_id: string | null;
  full_name: string;
  email: string;
  role_requested: string;
  request_number: string;
  status: AdminStatus;
  password_hash: string | null;
  password_encrypted: string | null;
  approval_token: string;
  approval_token_expires_at: string;
  country: string | null;
  phone: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  ip_address?: string | null;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  country?: string;
  phone?: string;
  role?: AdminRole;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface VerifySecretPayload {
  email: string;
  secretCode: string;
}

export interface LoginResult {
  success: boolean;
  message: string;
  error?: string;
  reason?: string;
  status?: AdminStatus;
  needsSecretVerification?: boolean;
  admin?: {
    id: string;
    full_name: string;
    email: string;
    admin_code: string;
    role: AdminRole;
    last_login_at: string | null;
  };
  session?: {
    access_token: string;
    refresh_token: string;
  };
}

export interface VerifySecretResult {
  success: boolean;
  message: string;
  error?: string;
  reason?: string;
  attemptsRemaining?: number;
  expired?: boolean;
  locked?: boolean;
  lockedUntil?: string;
  codeSent?: boolean;
  possibleCauses?: string[];
  admin?: {
    id: string;
    full_name: string;
    email: string;
    admin_code: string;
    role: AdminRole;
    last_login_at: string | null;
  };
  session?: {
    access_token: string;
    refresh_token: string;
  };
  sessionId?: string;
}

export interface NewAdminInput {
  full_name: string;
  email: string;
  password_hash: string;
  password_encrypted: string;
  role: AdminAccount["role"];
  admin_code: string;
  approval_token: string;
  token_expiry: string;
  phone?: string;
}

export interface AdminRequestInput {
  full_name: string;
  email: string;
  password_hash: string | null;
  password_encrypted: string | null;
  role_requested: string;
  approval_token: string;
  token_expiry: string;
  supabase_user_id?: string | null;
  request_number: string;
  country?: string | null;
  phone?: string | null;
}

export function isAdminRole(value: string): value is AdminRole {
  return value === "admin";
}

export interface ResetPasswordToken {
  id: string;
  admin_id: string;
  email: string;
  token: string;
  hashed_token: string;
  expires_at: string;
  used: boolean;
  used_at: string | null;
  created_at: string;
  ip_address: string | null;
  user_agent: string | null;
}

export interface ForgotPasswordResult {
  success: boolean;
  message: string;
  error?: string;
}

export interface ResetPasswordResult {
  success: boolean;
  message: string;
  error?: string;
}
