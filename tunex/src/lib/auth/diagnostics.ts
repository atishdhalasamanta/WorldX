/**
 * Structured Authentication & Session Diagnostics
 *
 * Logs lifecycle events consistently without EVER exposing passwords,
 * access tokens, refresh tokens, JWTs, or raw cookie values.
 */

export type AuthDiagnosticEvent =
  | "session_initialized"
  | "session_refreshed"
  | "session_expired"
  | "cookie_sync_failure"
  | "auth_state_mismatch"
  | "unexpected_redirect"
  | "explicit_logout"
  | "network_error_retry";

export interface AuthDiagnosticPayload {
  event: AuthDiagnosticEvent;
  layer: "proxy" | "server" | "client" | "supabase" | "admin";
  route?: string;
  userId?: string | null;
  reason?: string;
  statusCode?: number;
  metadata?: Record<string, string | number | boolean | null | undefined>;
}

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|cookie|authorization|jwt|session_key|__session|__client_uat|wx_admin_session|device_session|service_role|anon_key|api_key|bearer|^sb-/i;

const SENSITIVE_VALUE_PATTERN =
  /(eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]+)?|Bearer\s+[^\s]+|sk_live_[^\s]+|sk_test_[^\s]+|whsec_[^\s]+|sb_secret_[^\s]+)/gi;

export function redactUserId(userId?: string | null): string {
  if (!userId || typeof userId !== "string") return "anonymous";
  const trimmed = userId.trim();
  if (trimmed.length <= 10) return `${trimmed.slice(0, 3)}***`;
  return `${trimmed.slice(0, 8)}...${trimmed.slice(-4)}`;
}

export function sanitizeDiagnosticValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.replace(SENSITIVE_VALUE_PATTERN, "[REDACTED]");
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDiagnosticValue(item));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = sanitizeDiagnosticValue(v);
      }
    }
    return out;
  }
  return String(value);
}

export function formatAuthDiagnostic(payload: AuthDiagnosticPayload): {
  timestamp: string;
  event: AuthDiagnosticEvent;
  layer: AuthDiagnosticPayload["layer"];
  route?: string;
  user: string;
  reason?: string;
  statusCode?: number;
  metadata?: Record<string, unknown>;
} {
  return {
    timestamp: new Date().toISOString(),
    event: payload.event,
    layer: payload.layer,
    ...(payload.route ? { route: payload.route } : {}),
    user: redactUserId(payload.userId),
    ...(payload.reason ? { reason: String(sanitizeDiagnosticValue(payload.reason)) } : {}),
    ...(typeof payload.statusCode === "number" ? { statusCode: payload.statusCode } : {}),
    ...(payload.metadata
      ? { metadata: sanitizeDiagnosticValue(payload.metadata) as Record<string, unknown> }
      : {}),
  };
}

export function logAuthDiagnostic(payload: AuthDiagnosticPayload): void {
  const entry = formatAuthDiagnostic(payload);
  const tag = `[AUTH:${entry.layer.toUpperCase()}] ${entry.event}`;

  if (
    payload.event === "session_expired" ||
    payload.event === "cookie_sync_failure" ||
    payload.event === "auth_state_mismatch" ||
    payload.event === "unexpected_redirect"
  ) {
    console.warn(tag, entry);
    return;
  }

  console.info(tag, entry);
}
