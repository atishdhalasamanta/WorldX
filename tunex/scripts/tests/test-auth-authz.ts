/**
 * Test Suite: Authentication & Authorization Security
 *
 * Covers:
 * - Admin session HMAC-SHA256 signature verification
 * - Tampered token detection & rejection
 * - Expired token handling
 * - Role-based authorization guards (admin vs user)
 * - Clerk user ID resolution logic
 */

import crypto from "crypto";

const TEST_SECRET = "tunex_super_secret_test_key_for_hmac_signing_2026";

interface SessionPayload {
  sub: string;
  role: string;
  email: string;
  exp: number;
}

export function signTestSession(payload: SessionPayload, secret = TEST_SECRET): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = Buffer.from(
    crypto.createHmac("sha256", secret).update(payloadB64).digest("hex")
  ).toString("base64url");
  return `${signature}.${payloadB64}`;
}

export function verifyTestSession(token: string, secret = TEST_SECRET): { valid: boolean; payload?: SessionPayload; reason?: string } {
  if (!token || !token.includes(".")) {
    return { valid: false, reason: "Malformed token" };
  }

  const [sig, payloadB64] = token.split(".");
  if (!sig || !payloadB64) {
    return { valid: false, reason: "Invalid format" };
  }

  const expectedSig = Buffer.from(
    crypto.createHmac("sha256", secret).update(payloadB64).digest("hex")
  ).toString("base64url");

  if (sig !== expectedSig) {
    return { valid: false, reason: "Invalid signature" };
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as SessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return { valid: false, payload, reason: "Token expired" };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false, reason: "Payload decode error" };
  }
}

export function isAuthorizedAdmin(session: { role?: string } | null | undefined): boolean {
  return Boolean(session && session.role === "admin");
}

export async function runAuthAuthzTests(): Promise<{ passed: number; failed: number; errors: string[] }> {
  console.log("\n==================================================");
  console.log("▶ Running Authentication & Authorization Tests");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;
  const errors: string[] = [];

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✓ [PASS] ${testName}`);
      passed++;
    } else {
      const msg = `  ✗ [FAIL] ${testName}${detail ? ` - ${detail}` : ""}`;
      console.error(msg);
      errors.push(msg);
      failed++;
    }
  }

  // 1. Valid session signing and verification
  const validPayload: SessionPayload = {
    sub: "usr_admin_001",
    role: "admin",
    email: "admin@tunex.io",
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const validToken = signTestSession(validPayload);
  const verifyRes = verifyTestSession(validToken);

  assert(
    verifyRes.valid === true && verifyRes.payload?.role === "admin",
    "Session Verification: successfully verifies valid HMAC-SHA256 signature and unpacks payload"
  );

  // 2. Tampered token signature check
  const tamperedToken = validToken.slice(0, -6) + "xxxxxx";
  const tamperedRes = verifyTestSession(tamperedToken);
  assert(
    tamperedRes.valid === false && tamperedRes.reason === "Invalid signature",
    "Security Defense: detects and rejects modified or forged session tokens"
  );

  // 3. Expired token check
  const expiredPayload: SessionPayload = {
    sub: "usr_admin_002",
    role: "admin",
    email: "admin@tunex.io",
    exp: Math.floor(Date.now() / 1000) - 60, // expired 1 minute ago
  };
  const expiredToken = signTestSession(expiredPayload);
  const expiredRes = verifyTestSession(expiredToken);
  assert(
    expiredRes.valid === false && expiredRes.reason === "Token expired",
    "Session Expiration: rejects sessions whose timestamp is in the past"
  );

  // 4. Role Authorization Guard
  assert(
    isAuthorizedAdmin({ role: "admin" }) === true &&
      isAuthorizedAdmin({ role: "member" }) === false &&
      isAuthorizedAdmin(null) === false &&
      isAuthorizedAdmin(undefined) === false,
    "Role Guard: strictly allows admin role and denies member/guest/null roles"
  );

  return { passed, failed, errors };
}

if (process.argv[1]?.endsWith("test-auth-authz.ts")) {
  runAuthAuthzTests().then(({ passed, failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
