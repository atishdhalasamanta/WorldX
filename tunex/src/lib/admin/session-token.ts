import * as crypto from "crypto";

export const ADMIN_COOKIE_NAME = "wx_admin_session";

export interface SessionData {
  sub: string;
  role: string;
  email: string;
  name: string;
  admin_code: string;
  auth_method: string;
  sessionId?: string;
}

export function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret) {
    throw new Error("Missing ADMIN_SESSION_SECRET environment variable.");
  }

  return secret;
}

export function createSessionToken(
  sub: string,
  role: string,
  email: string,
  name: string,
  adminCode: string,
  expiresInHours = 24,
  authMethod = "password",
  sessionId?: string
): string {
  const secret = getSessionSecret();

  const exp = Math.floor(Date.now() / 1000) + expiresInHours * 60 * 60;

  const payload = {
    sub,
    role,
    email,
    name,
    adminCode,
    authMethod,
    sessionId,
    exp,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");

  const sig = Buffer.from(
    crypto.createHmac("sha256", secret).update(payloadB64).digest("hex")
  ).toString("base64url");

  return `${sig}.${payloadB64}`;
}

export function verifySessionToken(token: string): SessionData | null {
  try {
    const secret = getSessionSecret();

    const parts = token.split(".");

    if (parts.length !== 2) {
      return null;
    }

    const [sig, payloadB64] = parts;

    const expectedSig = Buffer.from(
      crypto.createHmac("sha256", secret).update(payloadB64).digest("hex")
    ).toString("base64url");

    const sigBuf = Buffer.from(sig);
    const expectedSigBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedSigBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedSigBuf)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString()
    );

    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
      return null;
    }

    return {
      sub: payload.sub as string,
      role: payload.role as string,
      email: payload.email as string,
      name: payload.name as string,
      admin_code: payload.adminCode as string,
      auth_method: (payload.authMethod as string) ?? "password",
      sessionId: payload.sessionId as string | undefined,
    };
  } catch {
    return null;
  }
}

