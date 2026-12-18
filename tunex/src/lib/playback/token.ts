import * as crypto from "crypto";

const DEFAULT_TOKEN_TTL_SECONDS = 1800; // 30 minutes
const MAX_SONG_ID_LENGTH = 128;
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

interface PlaybackTokenPayload {
  uid: string;
  sid: string;
  exp: number;
}

interface ConnectStreamTokenPayload {
  uid: string;
  sid: string;
  cid: string;
  exp: number;
  scope: "connect";
}

function getPlaybackSigningSecret(): string {
  const secret =
    process.env.PLAYBACK_TOKEN_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!secret) {
    throw new Error("Missing server signing secret for playback authorization.");
  }

  return secret;
}

export function isValidSongIdFormat(songId: unknown): songId is string {
  if (typeof songId !== "string") return false;
  const trimmed = songId.trim();
  if (!trimmed || trimmed.length > MAX_SONG_ID_LENGTH) return false;
  return SAFE_ID_REGEX.test(trimmed);
}

/**
 * Creates a short-lived HMAC-SHA256 token binding playback access to a specific user and song.
 */
export function createPlaybackToken(
  userId: string,
  songId: string,
  ttlSeconds = DEFAULT_TOKEN_TTL_SECONDS
): { token: string; expiresAt: number } {
  const secret = getPlaybackSigningSecret();
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;

  const payload: PlaybackTokenPayload = {
    uid: userId,
    sid: songId,
    exp: expiresAt,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = Buffer.from(
    crypto.createHmac("sha256", secret).update(payloadB64).digest("hex")
  ).toString("base64url");

  return {
    token: `${sig}.${payloadB64}`,
    expiresAt,
  };
}

/**
 * Verifies an HMAC-SHA256 playback token against the authenticated user and requested song.
 */
export function verifyPlaybackToken(
  token: string,
  expectedUserId: string,
  expectedSongId: string
): boolean {
  if (!token || !expectedUserId || !expectedSongId) return false;

  try {
    const secret = getPlaybackSigningSecret();
    const parts = token.split(".");
    if (parts.length !== 2) return false;

    const [sig, payloadB64] = parts;
    if (!sig || !payloadB64) return false;

    const expectedSig = Buffer.from(
      crypto.createHmac("sha256", secret).update(payloadB64).digest("hex")
    ).toString("base64url");

    const sigBuf = Buffer.from(sig);
    const expectedSigBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedSigBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedSigBuf)
    ) {
      return false;
    }

    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    ) as Partial<PlaybackTokenPayload>;

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= now) {
      return false;
    }

    return payload.uid === expectedUserId && payload.sid === expectedSongId;
  } catch {
    return false;
  }
}

const CONNECT_TOKEN_TTL_SECONDS = 600; // 10 minutes short-lived stream token for TV/Cast receivers

/**
 * Creates a short-lived HMAC-SHA256 stream token bound to a user, song, and active TuneX Connect session.
 */
export function createConnectStreamToken(
  userId: string,
  songId: string,
  connectSessionId: string,
  ttlSeconds = CONNECT_TOKEN_TTL_SECONDS
): { token: string; expiresAt: number } {
  const secret = getPlaybackSigningSecret();
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;

  const payload: ConnectStreamTokenPayload = {
    uid: userId,
    sid: songId,
    cid: connectSessionId,
    exp: expiresAt,
    scope: "connect",
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = Buffer.from(
    crypto.createHmac("sha256", secret).update(payloadB64).digest("hex")
  ).toString("base64url");

  return {
    token: `${sig}.${payloadB64}`,
    expiresAt,
  };
}

/**
 * Verifies a short-lived TuneX Connect receiver stream token and returns its bound claims.
 */
export function verifyConnectStreamToken(
  token: string,
  expectedSongId: string
): { valid: true; userId: string; connectSessionId: string } | { valid: false } {
  if (!token || !expectedSongId) return { valid: false };

  try {
    const secret = getPlaybackSigningSecret();
    const parts = token.split(".");
    if (parts.length !== 2) return { valid: false };

    const [sig, payloadB64] = parts;
    if (!sig || !payloadB64) return { valid: false };

    const expectedSig = Buffer.from(
      crypto.createHmac("sha256", secret).update(payloadB64).digest("hex")
    ).toString("base64url");

    const sigBuf = Buffer.from(sig);
    const expectedSigBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedSigBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedSigBuf)
    ) {
      return { valid: false };
    }

    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    ) as Partial<ConnectStreamTokenPayload>;

    const now = Math.floor(Date.now() / 1000);
    if (
      payload.scope !== "connect" ||
      typeof payload.exp !== "number" ||
      payload.exp <= now ||
      typeof payload.uid !== "string" ||
      !payload.uid ||
      typeof payload.cid !== "string" ||
      !payload.cid ||
      payload.sid !== expectedSongId
    ) {
      return { valid: false };
    }

    return {
      valid: true,
      userId: payload.uid,
      connectSessionId: payload.cid,
    };
  } catch {
    return { valid: false };
  }
}

/**
 * Strips raw playable media URLs from song objects returned to unauthenticated guests,
 * preserving all public browsing metadata (title, artist, cover, duration, genre, etc.).
 */
export function redactSongMediaForGuest<T extends Record<string, unknown>>(song: T): T {
  const hasAudio = Boolean(
    (typeof song.audio_url === "string" && song.audio_url.trim() !== "") ||
      (typeof song.audio === "string" && song.audio.trim() !== "")
  );
  const hasVideo = Boolean(
    song.has_video || (typeof song.video_url === "string" && song.video_url.trim() !== "")
  );

  return {
    ...song,
    audio_url: null,
    audio: undefined,
    video_url: null,
    videoUrl: undefined,
    audio_public_id: null,
    video_public_id: null,
    has_audio: hasAudio,
    has_video: hasVideo,
  };
}
