import "server-only";

import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;

/**
 * Hashes a plaintext password with bcrypt (server-only).
 * Passwords are NEVER stored in plaintext.
 */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

/**
 * Constant-time password verification against a bcrypt hash.
 */
export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}
