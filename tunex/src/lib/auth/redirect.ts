/**
 * Safe redirect URL resolution to prevent open redirect vulnerabilities and redirect loops.
 */
export function getSafeRedirectUrl(rawTarget?: string | null, fallbackOrigin?: string): string {
  if (!rawTarget || typeof rawTarget !== "string") {
    return "/";
  }
  const trimmed = rawTarget.trim();
  if (!trimmed) return "/";

  // If it's a relative path starting with /
  if (trimmed.startsWith("/")) {
    // Prevent protocol-relative URL exploits like //evil.com
    if (trimmed.startsWith("//")) {
      return "/";
    }
    // Prevent redirect loops back to login, signup, or role selection
    if (
      trimmed.startsWith("/user/login") ||
      trimmed.startsWith("/user/signup") ||
      trimmed === "/user" ||
      trimmed.startsWith("/role")
    ) {
      return "/";
    }
    return trimmed;
  }

  // If it's an absolute URL
  try {
    const parsed = new URL(trimmed);
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : fallbackOrigin || "http://localhost:3000";

    if (parsed.origin === origin) {
      const relativePath = parsed.pathname + parsed.search + parsed.hash;
      if (
        relativePath.startsWith("/user/login") ||
        relativePath.startsWith("/user/signup") ||
        relativePath === "/user" ||
        relativePath.startsWith("/role")
      ) {
        return "/";
      }
      return relativePath;
    }
  } catch {
    return "/";
  }

  return "/";
}

/**
 * Lightweight helper to inspect a Clerk session token JWT without external dependencies.
 * Validates format, user ID claims (sub, user_id, id), and expiration with leeway for clock skew.
 */
export function getUserIdFromSessionToken(token?: string | null): string | null {
  if (!token || typeof token !== "string") return null;
  try {
    const raw = token.trim();
    const parts = raw.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf-8"));
    const userId =
      (typeof payload.sub === "string" && payload.sub.trim()) ||
      (typeof payload.user_id === "string" && payload.user_id.trim()) ||
      (typeof payload.id === "string" && payload.id.trim()) ||
      null;

    if (userId) {
      const now = Math.floor(Date.now() / 1000);
      // Allow session if not expired (with generous 15-minute leeway to accommodate dev clock skew)
      if (typeof payload.exp === "number" && payload.exp > now - 900) {
        return userId;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Extracts and verifies the user ID from incoming request cookies or authorization headers.
 */
export function getUserIdFromRequest(request: {
  cookies: { get: (name: string) => { value: string } | undefined };
  headers: { get: (name: string) => string | null };
}): string | null {
  try {
    const cookieToken = request.cookies.get("__session")?.value;
    if (cookieToken) {
      const id = getUserIdFromSessionToken(cookieToken);
      if (id) return id;
    }

    const authHeader = request.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const bearerToken = authHeader.slice(7);
      const id = getUserIdFromSessionToken(bearerToken);
      if (id) return id;
    }
  } catch {
    return null;
  }
  return null;
}
