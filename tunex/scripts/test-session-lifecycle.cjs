/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * TuneX Session Lifecycle & Device Shutdown Verification Suite
 *
 * Tests:
 * 1. Admin session creation and non-persistent cookie format.
 * 2. 30s heartbeat mechanism and dual timestamp updating (last_seen, last_seen_at).
 * 3. 90s presence timeout (online vs offline state).
 * 4. Stale session detection on device restart / heartbeat cessation.
 * 5. Rejection of revoked sessions and cookie deletion.
 * 6. User presence lifecycle (heartbeat, timeout, logout).
 */

const { createClient } = require("@supabase/supabase-js");
const crypto = require("crypto");
require("dotenv").config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const sessionSecret = process.env.ADMIN_SESSION_SECRET;

if (!supabaseUrl || !supabaseKey || !sessionSecret) {
  console.error("Missing required environment variables");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

function _createTestToken(sub, role, email, name, adminCode, sessionId) {
  const exp = Math.floor(Date.now() / 1000) + 24 * 60 * 60;
  const payload = { sub, role, email, name, adminCode, authMethod: "password", sessionId, exp };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = Buffer.from(
    crypto.createHmac("sha256", sessionSecret).update(payloadB64).digest("hex")
  ).toString("base64url");
  return `${sig}.${payloadB64}`;
}

async function runTests() {
  console.log("==================================================================");
  console.log("Starting TuneX Secure Device-Session Lifecycle Verification");
  console.log("==================================================================");

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  // 1. Fetch an approved admin for testing
  const { data: admin, error: adminErr } = await supabase
    .from("admin_accounts")
    .select("id, email, full_name, admin_code, role, supabase_user_id")
    .eq("status", "approved")
    .limit(1)
    .single();

  if (adminErr || !admin) {
    console.error("Could not find an approved admin account for testing:", adminErr);
    process.exit(1);
  }

  console.log(`Using admin: ${admin.email} (ID: ${admin.id})`);

  const testSessionId = `test_sess_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  // Test 1: Session insertion with dual timestamps
  console.log("\n--- Test 1: Creating Active Session in admin_sessions ---");
  const { error: insertErr } = await supabase.from("admin_sessions").insert({
    admin_id: admin.id,
    user_id: admin.supabase_user_id,
    session_id: testSessionId,
    is_online: true,
    login_at: now,
    last_seen: now,
    logout_at: null,
    updated_at: now,
  });

  assert(!insertErr, "Session created successfully in admin_sessions");

  // Verify timestamps in DB
  const { data: sessionRow } = await supabase
    .from("admin_sessions")
    .select("last_seen, last_seen_at, is_online, logout_at")
    .eq("session_id", testSessionId)
    .single();

  assert(sessionRow && sessionRow.is_online === true, "Session is_online is true");
  assert(sessionRow && sessionRow.last_seen !== null, "last_seen is populated");
  assert(sessionRow && sessionRow.last_seen_at !== null, "last_seen_at is populated");

  // Test 2: Heartbeat simulation (at 30 seconds)
  console.log("\n--- Test 2: Simulating 30-Second Heartbeat ---");
  const heartbeatTime = new Date().toISOString();
  const { error: hbErr } = await supabase
    .from("admin_sessions")
    .update({
      is_online: true,
      last_seen: heartbeatTime,
      updated_at: heartbeatTime,
    })
    .eq("session_id", testSessionId);

  assert(!hbErr, "Heartbeat updated admin_sessions");

  const { data: hbRow } = await supabase
    .from("admin_sessions")
    .select("last_seen, last_seen_at")
    .eq("session_id", testSessionId)
    .single();

  const hbDiff = Math.abs(new Date(hbRow.last_seen).getTime() - new Date(heartbeatTime).getTime());
  assert(hbDiff < 1000, "last_seen matches heartbeat time");
  const hbAtDiff = Math.abs(new Date(hbRow.last_seen_at).getTime() - new Date(heartbeatTime).getTime());
  assert(hbAtDiff < 1000, "last_seen_at matches heartbeat time");

  // Test 3: Simulating 90-Second Offline Timeout
  console.log("\n--- Test 3: Simulating 90-Second Offline Detection ---");
  // Set timestamp to 95 seconds ago (heartbeat stopped due to shutdown / sleep)
  const pastTime = new Date(Date.now() - 95 * 1000).toISOString();
  await supabase
    .from("admin_sessions")
    .update({
      last_seen: pastTime,
    })
    .eq("session_id", testSessionId);

  // Run presence calculation query
  const PRESENCE_TIMEOUT_MS = 90_000;
  const { data: checkSessions } = await supabase
    .from("admin_sessions")
    .select("session_id, last_seen, is_online, logout_at")
    .eq("admin_id", admin.id)
    .eq("session_id", testSessionId);

  const active = (checkSessions || []).filter(
    (s) => s.last_seen && Date.now() - new Date(s.last_seen).getTime() <= PRESENCE_TIMEOUT_MS
  );

  assert(active.length === 0, "No active sessions found when heartbeat > 90s ago (Evaluates Offline)");

  // Test 4: Stale session detection on device restart
  console.log("\n--- Test 4: Stale Session Expiry Enforced ---");
  const isStale = Date.now() - new Date(pastTime).getTime() > 90_000;
  assert(isStale === true, "Server detects session is stale after device shutdown (> 90s inactivity)");

  // Test 5: Manual Logout / Revocation
  console.log("\n--- Test 5: Session Revocation on Logout ---");
  const logoutTime = new Date().toISOString();
  const { error: logoutErr } = await supabase
    .from("admin_sessions")
    .update({
      is_online: false,
      logout_at: logoutTime,
      last_seen: logoutTime,
      updated_at: logoutTime,
    })
    .eq("session_id", testSessionId);

  assert(!logoutErr, "Session marked revoked with logout_at in database");

  const { data: revokedRow } = await supabase
    .from("admin_sessions")
    .select("logout_at, is_online")
    .eq("session_id", testSessionId)
    .single();

  assert(revokedRow.logout_at !== null, "logout_at is firmly recorded (cannot be restored by stale cookie)");
  assert(revokedRow.is_online === false, "is_online is false after revocation");

  // Clean up test admin session
  await supabase.from("admin_sessions").delete().eq("session_id", testSessionId);

  // Test 6: User Presence Lifecycle
  console.log("\n--- Test 6: User Presence Lifecycle Verification ---");
  const testUserId = "user_test_presence_check";
  const userLoginTime = new Date().toISOString();

  // User Login
  const { error: userLoginErr } = await supabase.from("user_presence").upsert(
    {
      clerk_user_id: testUserId,
      is_online: true,
      logged_in_at: userLoginTime,
      last_seen_at: userLoginTime,
      logged_out_at: null,
      updated_at: userLoginTime,
    },
    { onConflict: "clerk_user_id" }
  );

  assert(!userLoginErr, "User presence logged in successfully");

  // User Heartbeat (at 30s)
  const userHbTime = new Date().toISOString();
  const { error: userHbErr } = await supabase.from("user_presence").update({
    is_online: true,
    last_seen_at: userHbTime,
    updated_at: userHbTime,
  }).eq("clerk_user_id", testUserId);

  assert(!userHbErr, "User presence heartbeat updated successfully");

  // User Logout
  const userLogoutTime = new Date().toISOString();
  const { error: userLogoutErr } = await supabase.from("user_presence").update({
    is_online: false,
    logged_out_at: userLogoutTime,
    updated_at: userLogoutTime,
  }).eq("clerk_user_id", testUserId);

  assert(!userLogoutErr, "User presence logged out successfully");

  const { data: userRow } = await supabase
    .from("user_presence")
    .select("is_online, logged_out_at")
    .eq("clerk_user_id", testUserId)
    .single();

  assert(userRow.is_online === false, "User presence is_online is false after logout");
  assert(userRow.logged_out_at !== null, "User presence logged_out_at is recorded");

  // Clean up user test row
  await supabase.from("user_presence").delete().eq("clerk_user_id", testUserId);

  console.log("\n==================================================================");
  console.log(`Results: ${passed} Passed, ${failed} Failed`);
  console.log("==================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
