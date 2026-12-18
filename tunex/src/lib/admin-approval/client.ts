"use client";

/**
 * Client-side API helpers for the Company Approval Admin Registration System.
 *
 * These call the backend routes only. NO passwords, tokens, or privileged data
 * are ever trusted from the client — every decision (login allowed, approval
 * status) is made server-side and returned in the response.
 */

import type {
  AdminRole,
  AdminStatus,
  LoginResult,
  RegisterPayload,
  VerifySecretResult,
} from "@/lib/admin-approval/types";

export interface RegisterResponse {
  success: boolean;
  message?: string;
  error?: string;
  emailWarning?: boolean;
  data?: {
    id: string;
    request_number: string;
    email: string;
  };
}

export async function registerAdmin(
  payload: RegisterPayload & { role?: AdminRole }
): Promise<RegisterResponse> {
  const res = await fetch("/api/admin/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as RegisterResponse;
  return data;
}

export async function loginAdmin(
  email: string,
  password: string,
  locationData?: {
    latitude: number | null;
    longitude: number | null;
    country: string | null;
    state: string | null;
    city: string | null;
    timezone: string | null;
    source: 'browser' | 'ip' | 'unknown';
  }
): Promise<LoginResult> {
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ 
      email, 
      password,
      locationData
    }),
  });
  const data = (await res.json()) as LoginResult;
  return data;
}

export async function verifySecretCode(
  email: string,
  secretCode: string
): Promise<VerifySecretResult> {
  const res = await fetch("/api/admin/verify-secret", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, secretCode }),
  });
  const data = (await res.json()) as VerifySecretResult;
  return data;
}

export async function resendSecretCode(email: string): Promise<{ success: boolean; message?: string; error?: string }> {
  const res = await fetch("/api/admin/resend-secret", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email }),
  });
  const data = (await res.json()) as { success: boolean; message?: string; error?: string };
  return data;
}

export async function forgotSecretCode(email: string, password: string): Promise<{ success: boolean; message?: string; error?: string }> {
  const res = await fetch("/api/admin/forgot-secret-code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json()) as { success: boolean; message?: string; error?: string };
  return data;
}

export interface AdminStatusResponse {
  success: boolean;
  found?: boolean;
  status?: AdminStatus;
  full_name?: string;
  admin_code?: string;
  request_number?: string;
  created_at?: string;
  rejection_reason?: string | null;
  error?: string;
}

export async function fetchAdminRequestStatus(
  requestId: string
): Promise<AdminStatusResponse> {
  const res = await fetch(
    `/api/admin/request-status?id=${encodeURIComponent(requestId)}`,
    { method: "GET" }
  );
  const data = (await res.json()) as AdminStatusResponse;
  return data;
}

/** @deprecated Use fetchAdminRequestStatus with the opaque request id. */
export const fetchAdminStatus = fetchAdminRequestStatus;
