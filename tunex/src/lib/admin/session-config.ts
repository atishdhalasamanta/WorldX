/**
 * TuneX Admin Session & Presence Configuration
 *
 * Provides centralized settings for:
 * 1. HttpOnly signed admin session cookie (`wx_admin_session`) with configurable idle expiry.
 * 2. 30-second client-to-server presence heartbeats.
 * 3. 90-second offline presence detection threshold (UI indicator only).
 * 4. 12-hour default session idle timeout so normal refreshes/sleep don't disconnect admins.
 */

export const ADMIN_SESSION_CONFIG = {
  // Interval at which client sends heartbeat (30 seconds)
  HEARTBEAT_INTERVAL_MS: 30_000,

  // Threshold after which a session or profile is considered offline (90 seconds)
  PRESENCE_OFFLINE_TIMEOUT_MS: 90_000,

  // Idle timeout after which an inactive session expires and requires fresh authentication.
  // Defaults to 12 hours (43,200 seconds) so normal browser refreshes, network hiccups,
  // or brief sleep do not force repeated logins.
  IDLE_TIMEOUT_MS: process.env.ADMIN_SESSION_IDLE_TIMEOUT_SECONDS
    ? Math.max(60, parseInt(process.env.ADMIN_SESSION_IDLE_TIMEOUT_SECONDS, 10)) * 1000
    : 12 * 60 * 60 * 1000,

  // Name of the session cookie for admin authentication
  COOKIE_NAME: "wx_admin_session",
} as const;

/**
 * Checks whether a given timestamp is older than the presence offline timeout (90 seconds).
 */
export function isTimestampOffline(timestamp: string | number | Date | null | undefined): boolean {
  if (!timestamp) return true;
  const timeMs = new Date(timestamp).getTime();
  if (isNaN(timeMs)) return true;
  return Date.now() - timeMs > ADMIN_SESSION_CONFIG.PRESENCE_OFFLINE_TIMEOUT_MS;
}

/**
 * Checks whether a session's last seen timestamp has exceeded the idle timeout.
 */
export function isSessionIdleExpired(lastSeen: string | number | Date | null | undefined): boolean {
  if (!lastSeen) return true;
  const timeMs = new Date(lastSeen).getTime();
  if (isNaN(timeMs)) return true;
  return Date.now() - timeMs > ADMIN_SESSION_CONFIG.IDLE_TIMEOUT_MS;
}
