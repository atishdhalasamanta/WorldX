import "server-only";

import { randomUUID, randomBytes, timingSafeEqual } from "crypto";

/**
 * Secure, single-use approval token helpers (server-only).
 *
 * - The token is a version-4 UUID (cryptographically strong, via node:crypto).
 * - Tokens expire after TOKEN_TTL_MS (default 24h).
 * - Equality is checked with timingSafeEqual to avoid token-timing leaks.
 */

export const TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function generateApprovalToken(): {
  token: string;
  expiresAt: string;
} {
  const token = randomUUID();
  const tokenStrong = `${token}-${randomBytes(8).toString("hex")}`;
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString();
  return { token: tokenStrong, expiresAt };
}

export function generateRequestNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = randomBytes(4).toString("hex").toUpperCase();
  return `WX-REQ-${timestamp}-${random}`;
}

/**
 * Constant-time compare of two token strings. Returns false for mismatched
 * lengths or non-equal values. Never throws on differing lengths.
 */
export function safeTokenEqual(a: string | null, b: string | null): boolean {
  if (!a || !b) return false;
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}
