/**
 * WorldX — Admin Login Secret Repair Script (Standalone)
 * 
 * This script repairs admin accounts that have NULL login_secret_hash values.
 * This is a standalone version that doesn't rely on Next.js server-only modules.
 * 
 * Usage:
 *   npx tsx scripts/repair-admin-login-secrets-standalone.ts
 * 
 * The script will:
 * 1. Find all approved admin accounts with NULL login_secret_hash
 * 2. For each admin, generate a new permanent secret code
 * 3. Hash it with bcrypt and store it in login_secret_hash
 * 4. Set the expiry to 1 year from now (permanent)
 * 5. Log the results
 */

import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

// Load environment variables
dotenv.config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
  console.error("[REPAIR] Missing NEXT_PUBLIC_SUPABASE_URL environment variable");
  process.exit(1);
}

if (!serviceRoleKey) {
  console.error("[REPAIR] Missing SUPABASE_SERVICE_ROLE_KEY environment variable");
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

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

function generateSecretCode(): string {
  const segments = Array.from({ length: SEGMENTS }, () =>
    randomSegment(SEGMENT_LENGTH)
  );
  return `${SECRET_CODE_PREFIX}-${segments.join("-")}`;
}

async function hashSecretCode(plain: string): Promise<string> {
  return bcrypt.hash(plain.toUpperCase(), BCRYPT_ROUNDS);
}

async function repairAdminLoginSecrets() {
  console.log("[REPAIR] Starting admin login secret repair script...");
  console.log("[REPAIR] Finding approved admins with NULL login_secret_hash...");

  const { data: admins, error: fetchError } = await supabaseAdmin
    .from("admin_accounts")
    .select("id, email, full_name, status")
    .eq("status", "approved")
    .is("login_secret_hash", null);

  if (fetchError) {
    console.error("[REPAIR] Failed to fetch admins:", fetchError);
    process.exit(1);
  }

  if (!admins || admins.length === 0) {
    console.log("[REPAIR] No approved admins with NULL login_secret_hash found.");
    console.log("[REPAIR] All approved admins have login_secret_hash set correctly.");
    process.exit(0);
  }

  console.log(`[REPAIR] Found ${admins.length} approved admins with NULL login_secret_hash:`);
  admins.forEach((admin) => {
    console.log(`  - ${admin.email} (${admin.full_name}) - ID: ${admin.id}`);
  });

  console.log("\n[REPAIR] Repairing each admin...");
  let repaired = 0;
  let failed = 0;

  for (const admin of admins) {
    console.log(`\n[REPAIR] Processing admin: ${admin.email} (${admin.id})`);

    const plainCode = generateSecretCode();
    console.log(`[REPAIR] Generated code: ${plainCode.substring(0, 8)}***`);

    const codeHash = await hashSecretCode(plainCode);
    console.log(`[REPAIR] Hashed code (first 20 chars): ${codeHash.substring(0, 20)}...`);

    const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
    console.log(`[REPAIR] Code expires at: ${expiresAt}`);

    const { error: updateError } = await supabaseAdmin
      .from("admin_accounts")
      .update({
        login_secret_hash: codeHash,
        login_secret_expires_at: expiresAt,
        login_secret_attempts: 0,
        login_secret_locked_until: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", admin.id);

    if (updateError) {
      console.error(`[REPAIR] FAILED to update admin ${admin.email}:`, updateError);
      failed++;
    } else {
      console.log(`[REPAIR] SUCCESS: Admin ${admin.email} repaired.`);
      console.log(`[REPAIR] Permanent secret code for testing: ${plainCode} (expires in 1 year)`);
      repaired++;
    }
  }

  console.log("\n[REPAIR] Repair complete.");
  console.log(`[REPAIR] Repaired: ${repaired} admins`);
  console.log(`[REPAIR] Failed: ${failed} admins`);

  if (failed > 0) {
    process.exit(1);
  }
}

repairAdminLoginSecrets().catch((error) => {
  console.error("[REPAIR] Unexpected error:", error);
  process.exit(1);
});
