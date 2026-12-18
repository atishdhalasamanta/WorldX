import "server-only";

import bcrypt from "bcryptjs";
import { randomInt } from "crypto";

const BCRYPT_ROUNDS = 12;

const SECRET_CODE_PREFIX = "WX";
const SEGMENT_LENGTH = 4;
const SEGMENTS = 3;

function randomSegment(length: number): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes)
    .map((b) => chars[b % chars.length])
    .join("");
}

/**
 * Generates a secure random Secret Admin Code in the format:
 *   WX-83KF-91PQ
 *
 * Uses Web Crypto API for CSPRNG (available in Node.js 19+).
 */
export function generateSecretCode(): string {
  const segments = Array.from({ length: SEGMENTS }, () =>
    randomSegment(SEGMENT_LENGTH)
  );
  return `${SECRET_CODE_PREFIX}-${segments.join("-")}`;
}

/** Generates the six-digit, one-time verification code used after password login. */
export function generateSixDigitSecretCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/**
 * Hashes a plaintext Secret Code with bcrypt (server-only).
 * Secret Codes are NEVER stored in plaintext.
 */
export async function hashSecretCode(plain: string): Promise<string> {
  return bcrypt.hash(plain.toUpperCase(), BCRYPT_ROUNDS);
}

/**
 * Constant-time Secret Code verification against a bcrypt hash.
 */
export async function verifySecretCode(
  plain: string,
  hash: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(plain.toUpperCase(), hash);
  } catch {
    return false;
  }
}
