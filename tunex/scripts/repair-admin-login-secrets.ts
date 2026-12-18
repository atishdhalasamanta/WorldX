/**
 * WorldX — Admin Login Secret Repair Script
 * 
 * This script repairs admin accounts that have NULL login_secret_hash values.
 * This can happen if:
 * 1. The login flow failed to set the hash due to a database error
 * 2. The column was added after the admin was created
 * 3. A migration or data issue caused the hash to be lost
 * 
 * Usage:
 *   npx tsx scripts/repair-admin-login-secrets.ts
 * 
 * The script will:
 * 1. Find all approved admin accounts with NULL login_secret_hash
 * 2. For each admin, generate a new temporary secret code
 * 3. Hash it with bcrypt and store it in login_secret_hash
 * 4. Set the expiry to 1 year from now (permanent)
 * 5. Log the results
 * 
 * Note: This is a REPAIR script. The login_secret_hash is now set during approval
 * as a permanent secret. If an admin has NULL, this script repairs it by generating
 * a new permanent secret code.
 */

import { supabaseAdmin } from "../src/lib/supabase/admin";
import { generateSecretCode, hashSecretCode } from "../src/lib/admin-approval/secret-code";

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
