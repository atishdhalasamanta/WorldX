/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * HTTP Endpoints Verification Script
 *
 * Tests the live Next.js endpoints on http://localhost:3000
 */

const crypto = require("crypto");
require("dotenv").config({ path: ".env.local" });

const sessionSecret = process.env.ADMIN_SESSION_SECRET;
const BASE_URL = "http://localhost:3000";

function createTestToken(sub, role, email, name, adminCode, sessionId, expSeconds = 3600) {
  const exp = Math.floor(Date.now() / 1000) + expSeconds;
  const payload = { sub, role, email, name, adminCode, authMethod: "password", sessionId, exp };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = Buffer.from(
    crypto.createHmac("sha256", sessionSecret).update(payloadB64).digest("hex")
  ).toString("base64url");
  return `${sig}.${payloadB64}`;
}

async function runHttpTests() {
  console.log("==================================================================");
  console.log("Testing Live HTTP Endpoints on", BASE_URL);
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

  try {
    // Test 1: Unauthenticated GET /api/admin/session
    console.log("\n--- Test 1: Unauthenticated GET /api/admin/session ---");
    const res1 = await fetch(`${BASE_URL}/api/admin/session`);
    assert(res1.status === 401, `Returned 401 Unauthorized (got ${res1.status})`);

    // Test 2: Unauthenticated POST /api/admin/presence/heartbeat
    console.log("\n--- Test 2: Unauthenticated POST /api/admin/presence/heartbeat ---");
    const res2 = await fetch(`${BASE_URL}/api/admin/presence/heartbeat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: "some_session" }),
    });
    assert(res2.status === 401, `Returned 401 Unauthorized (got ${res2.status})`);

    // Test 3: Unauthenticated POST /api/heartbeat
    console.log("\n--- Test 3: Unauthenticated POST /api/heartbeat ---");
    const res3 = await fetch(`${BASE_URL}/api/heartbeat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: "some_session" }),
    });
    assert(res3.status === 401, `Returned 401 Unauthorized (got ${res3.status})`);

    // Test 4: Unauthenticated GET /api/user/presence
    console.log("\n--- Test 4: Unauthenticated GET /api/user/presence ---");
    const res4 = await fetch(`${BASE_URL}/api/user/presence`);
    assert(res4.status === 401, `Returned 401 Unauthorized (got ${res4.status})`);

    // Test 5: Bogus/Tampered session token against /api/admin/session
    console.log("\n--- Test 5: Bogus/Tampered Cookie against /api/admin/session ---");
    const res5 = await fetch(`${BASE_URL}/api/admin/session`, {
      headers: {
        Cookie: "wx_admin_session=invalid.tampered.token;",
      },
    });
    assert(res5.status === 401, `Returned 401 Unauthorized on forged cookie (got ${res5.status})`);
    const setCookie5 = res5.headers.get("set-cookie") || "";
    assert(
      setCookie5.includes("wx_admin_session=;") || setCookie5.includes("Max-Age=0"),
      "Response instructs browser to delete invalid wx_admin_session cookie"
    );

    // Test 6: Valid HMAC token but non-existent sessionId in DB
    console.log("\n--- Test 6: Valid HMAC Token with Non-existent DB Session ---");
    const nonExistentSessionId = crypto.randomUUID();
    const token = createTestToken(
      "aac3efda-a23c-4941-86ac-d1bdc93b5e12",
      "admin",
      "atishdhalsamanta@gmail.com",
      "Atish Dhal Samanta",
      "ADM-809836",
      nonExistentSessionId
    );

    const res6 = await fetch(`${BASE_URL}/api/admin/session`, {
      headers: {
        Cookie: `wx_admin_session=${token};`,
      },
    });
    assert(res6.status === 401, `Returned 401 for non-existent session record (got ${res6.status})`);
    const data6 = await res6.json();
    assert(data6.expired === true, "Returned expired: true flag prompting client reauthentication");

    console.log("\n==================================================================");
    console.log(`HTTP Tests Results: ${passed} Passed, ${failed} Failed`);
    console.log("==================================================================");

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error("HTTP test error:", err);
    process.exit(1);
  }
}

runHttpTests();
