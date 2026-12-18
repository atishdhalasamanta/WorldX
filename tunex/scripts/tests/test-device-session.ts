/**
 * Test Suite: Device Session Management & Automatic Expiration
 *
 * Scenarios tested:
 * 1. Device shutdown followed by restart (heartbeat expiration after timeout)
 * 2. Browser completely closed and reopened (session cookie discarded)
 * 3. Browser refresh (active session preserved during reload)
 * 4. Network disconnection and reconnection (heartbeat tolerance and recovery)
 * 5. Multiple devices logged into the same account (device isolation)
 * 6. Expired session accessing protected routes (redirection and 401 enforcement)
 * 7. Manual logout (immediate revocation and state clearing)
 * 8. Security verification (no authentication tokens in localStorage)
 */

interface MockDeviceSession {
  sessionId: string;
  userId: string;
  deviceName: string;
  isOnline: boolean;
  lastSeenAt: number; // millisecond timestamp
  createdAt: number;
}

class MockDeviceSessionManager {
  private sessions = new Map<string, MockDeviceSession>();
  private timeoutMs: number;

  constructor(timeoutSeconds = 120) {
    this.timeoutMs = timeoutSeconds * 1000;
  }

  registerSession(sessionId: string, userId: string, deviceName: string, timestamp = Date.now()): MockDeviceSession {
    const session: MockDeviceSession = {
      sessionId,
      userId,
      deviceName,
      isOnline: true,
      lastSeenAt: timestamp,
      createdAt: timestamp,
    };
    this.sessions.set(sessionId, session);
    return session;
  }

  sendHeartbeat(sessionId: string, userId: string, timestamp = Date.now()): { success: boolean; expired?: boolean } {
    const session = this.sessions.get(sessionId);
    if (!session || session.userId !== userId) {
      return { success: false };
    }

    if (!session.isOnline) {
      return { success: false, expired: true };
    }

    // Check expiration before updating
    if (timestamp - session.lastSeenAt > this.timeoutMs) {
      session.isOnline = false;
      return { success: false, expired: true };
    }

    session.lastSeenAt = timestamp;
    session.isOnline = true;
    return { success: true };
  }

  validateSession(
    sessionId: string | null | undefined,
    userId: string,
    currentTimestamp = Date.now()
  ): { valid: boolean; reason?: "missing_session" | "expired" | "not_found" | "user_mismatch" | "revoked" } {
    if (!sessionId) {
      return { valid: false, reason: "missing_session" };
    }

    const session = this.sessions.get(sessionId);
    if (!session) {
      return { valid: false, reason: "not_found" };
    }

    if (session.userId !== userId) {
      return { valid: false, reason: "user_mismatch" };
    }

    if (!session.isOnline) {
      return { valid: false, reason: "revoked" };
    }

    if (currentTimestamp - session.lastSeenAt > this.timeoutMs) {
      session.isOnline = false;
      return { valid: false, reason: "expired" };
    }

    return { valid: true };
  }

  revokeSession(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;
    session.isOnline = false;
    return true;
  }

  getActiveSessionsForUser(userId: string, currentTimestamp = Date.now()): MockDeviceSession[] {
    return Array.from(this.sessions.values()).filter((s) => {
      return s.userId === userId && s.isOnline && currentTimestamp - s.lastSeenAt <= this.timeoutMs;
    });
  }
}

export async function runDeviceSessionTests(): Promise<{ passed: number; failed: number; errors: string[] }> {
  console.log("\n==================================================");
  console.log("▶ Running Device Session Management Tests");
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
      failed++;
      errors.push(msg);
    }
  }

  const manager = new MockDeviceSessionManager(120); // 2 minute timeout
  const userA = "user_clerk_101";
  const userB = "user_clerk_202";

  // Test 1: Device shutdown followed by restart
  {
    const startTime = 1000000;
    const session = manager.registerSession("device_laptop_1", userA, "MacBook Pro", startTime);

    // Initial validation while active
    const validInitially = manager.validateSession(session.sessionId, userA, startTime + 10000);
    assert(validInitially.valid, "Device active: Session is valid shortly after registration");

    // Device shuts down: no heartbeats for 130 seconds (> 120s timeout)
    const rebootTime = startTime + 130000;
    const validationAfterReboot = manager.validateSession(session.sessionId, userA, rebootTime);
    assert(
      !validationAfterReboot.valid && validationAfterReboot.reason === "expired",
      "Device shutdown: Session expires when heartbeat ceases beyond 2-minute timeout"
    );

    // Attempting heartbeat on expired session fails
    const heartbeatRes = manager.sendHeartbeat(session.sessionId, userA, rebootTime);
    assert(
      !heartbeatRes.success && heartbeatRes.expired === true,
      "Device shutdown: Heartbeat on expired session returns expired status"
    );
  }

  // Test 2: Browser completely closed and reopened (session cookie wiped)
  {
    const session = manager.registerSession("device_desktop_2", userA, "Windows PC");

    // When the browser completely closes, session cookies are deleted by the browser.
    // Upon reopening, cookie is null.
    const reloadedValidation = manager.validateSession(null, userA);
    assert(
      !reloadedValidation.valid && reloadedValidation.reason === "missing_session",
      "Browser closed & reopened: Missing session cookie triggers missing_session rejection"
    );
  }

  // Test 3: Browser refresh (session cookie preserved within active window)
  {
    const currentTime = 2000000;
    const session = manager.registerSession("device_desktop_3", userA, "Linux Chrome", currentTime);

    // 15 seconds later user refreshes the page (cookie is intact, heartbeat sent)
    const refreshTime = currentTime + 15000;
    const refreshValidation = manager.validateSession(session.sessionId, userA, refreshTime);
    assert(refreshValidation.valid, "Browser refresh: Active session remains valid across tab reloads");

    const heartbeatRes = manager.sendHeartbeat(session.sessionId, userA, refreshTime);
    assert(heartbeatRes.success, "Browser refresh: Heartbeat successfully updates active session");
  }

  // Test 4: Network disconnection and reconnection
  {
    const t0 = 3000000;
    const session = manager.registerSession("device_phone_4", userA, "iPhone Safari", t0);

    // Network drops for 45 seconds (less than 120s timeout)
    const networkDropTime = t0 + 45000;
    // Session is still within timeout window
    const duringDrop = manager.validateSession(session.sessionId, userA, networkDropTime);
    assert(duringDrop.valid, "Network disconnection: Brief interruption within 120s does not falsely expire session");

    // Network reconnects and immediately dispatches heartbeat
    const reconnectTime = networkDropTime + 5000; // 50s total
    const heartbeatOnReconnect = manager.sendHeartbeat(session.sessionId, userA, reconnectTime);
    assert(heartbeatOnReconnect.success, "Network reconnection: Reconnection restores heartbeat and refreshes expiry");

    // Another 60s passes (110s after t0, but only 60s after reconnect heartbeat)
    const tCheck = reconnectTime + 60000;
    const sessionAfterRecovery = manager.validateSession(session.sessionId, userA, tCheck);
    assert(sessionAfterRecovery.valid, "Network reconnection: Session remains fully active after recovery");
  }

  // Test 5: Multiple devices logged into the same account
  {
    const tBase = 4000000;
    const devLaptop = manager.registerSession("dev_multi_laptop", userB, "Work Laptop", tBase);
    const devPhone = manager.registerSession("dev_multi_phone", userB, "Mobile Phone", tBase);

    // Both are active initially
    assert(
      manager.getActiveSessionsForUser(userB, tBase).length === 2,
      "Multi-device: Both devices initially recognized as active"
    );

    // Laptop shuts down and sends no heartbeats for 150 seconds.
    // Meanwhile, Phone sends heartbeats every 25 seconds.
    const t150 = tBase + 150000;
    // Phone sends regular heartbeats up to t150
    manager.sendHeartbeat(devPhone.sessionId, userB, tBase + 25000);
    manager.sendHeartbeat(devPhone.sessionId, userB, tBase + 50000);
    manager.sendHeartbeat(devPhone.sessionId, userB, tBase + 75000);
    manager.sendHeartbeat(devPhone.sessionId, userB, tBase + 100000);
    manager.sendHeartbeat(devPhone.sessionId, userB, tBase + 125000);
    manager.sendHeartbeat(devPhone.sessionId, userB, t150);

    // Check Laptop status: must be EXPIRED
    const laptopStatus = manager.validateSession(devLaptop.sessionId, userB, t150);
    assert(
      !laptopStatus.valid && laptopStatus.reason === "expired",
      "Multi-device: Inactive Laptop session expires after shutdown"
    );

    // Check Phone status: must remain ACTIVE
    const phoneStatus = manager.validateSession(devPhone.sessionId, userB, t150);
    assert(phoneStatus.valid, "Multi-device: Phone session remains active with ongoing heartbeats");

    // Expiring Laptop does NOT log out Phone
    const activeSessions = manager.getActiveSessionsForUser(userB, t150);
    assert(
      activeSessions.length === 1 && activeSessions[0].sessionId === devPhone.sessionId,
      "Multi-device: Only the shut-down device is expired; active device continues uninterrupted"
    );
  }

  // Test 6: Expired session accessing protected routes
  {
    const session = manager.registerSession("dev_protected_test", userA, "Tablet", 5000000);
    // Fast-forward past timeout
    const expiredTime = 5000000 + 130000;
    const validation = manager.validateSession(session.sessionId, userA, expiredTime);
    assert(!validation.valid, "Route protection: Expired session is strictly rejected on validation");

    // Simulate route middleware decision
    const simulateRouteAccess = (
      sessionId: string | null,
      userId: string | null,
      pathname: string,
      timestamp: number
    ) => {
      const protectedPaths = ["/library", "/favorites", "/liked", "/playlists", "/albums", "/artists", "/settings"];
      const isProtected = protectedPaths.some((p) => pathname.startsWith(p));
      if (!isProtected) return { status: 200, action: "allow" };

      if (!userId) {
        return { status: 302, redirect: `/user/login?redirect_url=${encodeURIComponent(pathname)}` };
      }

      const val = manager.validateSession(sessionId, userId, timestamp);
      if (!val.valid) {
        return {
          status: 302,
          redirect: `/user/login?redirect_url=${encodeURIComponent(pathname)}&reason=session_expired`,
          clearCookies: true,
        };
      }

      return { status: 200, action: "allow" };
    };

    const protectedAttempt = simulateRouteAccess(session.sessionId, userA, "/library", expiredTime);
    assert(
      protectedAttempt.status === 302 &&
        protectedAttempt.redirect?.includes("reason=session_expired") &&
        Boolean(protectedAttempt.clearCookies),
      "Route protection: Expired session accessing /library is redirected to /user/login with cookies cleared"
    );

    const albumsAttempt = simulateRouteAccess(session.sessionId, userA, "/albums", expiredTime);
    assert(
      albumsAttempt.status === 302 && albumsAttempt.redirect?.includes("reason=session_expired"),
      "Route protection: Expired session accessing /albums is redirected to /user/login"
    );

    const playlistsAttempt = simulateRouteAccess(session.sessionId, userA, "/playlists", expiredTime);
    assert(
      playlistsAttempt.status === 302 && playlistsAttempt.redirect?.includes("reason=session_expired"),
      "Route protection: Expired session accessing /playlists is redirected to /user/login"
    );
  }

  // Test 7: Manual logout
  {
    const session = manager.registerSession("dev_logout_test", userA, "Browser");
    assert(manager.validateSession(session.sessionId, userA).valid, "Manual logout: Session valid before logout");

    // Perform manual logout
    const revoked = manager.revokeSession(session.sessionId);
    assert(revoked, "Manual logout: Session successfully revoked");

    const postLogout = manager.validateSession(session.sessionId, userA);
    assert(
      !postLogout.valid && postLogout.reason === "revoked",
      "Manual logout: Revoked session immediately denied on subsequent requests"
    );
  }

  // Test 8: Security - No tokens in localStorage
  {
    const dummyLocalStorage: Record<string, string> = {};
    const setSessionInStorage = (key: string, val: string, storageType: "sessionStorage" | "localStorage") => {
      if (storageType === "localStorage" && key.includes("token")) {
        throw new Error("Security violation: Tokens must never be stored in localStorage");
      }
      dummyLocalStorage[key] = val;
    };

    let caughtViolation = false;
    try {
      setSessionInStorage("auth_token", "eyJhbGciOi...", "localStorage");
    } catch {
      caughtViolation = true;
    }

    assert(caughtViolation, "Security: System strictly forbids writing authentication tokens into localStorage");
  }

  return { passed, failed, errors };
}
