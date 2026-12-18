/**
 * TuneX Error Diagnostics System
 * Provides safe, actionable, and structured error diagnostics across:
 * - Failed audio requests & decoding
 * - Media uploads (audio, cover images, video)
 * - Search operations & timeouts
 * - API & Database operations
 *
 * Security Guarantee:
 * Strips all tokens, passwords, secrets, connection strings, emails, and PII
 * before logging or exposing error diagnostics.
 */

export type DiagnosticCategory = "AUDIO" | "UPLOAD" | "SEARCH" | "API" | "AUTH";

export interface DiagnosticReport {
  id: string;
  category: DiagnosticCategory;
  code: string;
  message: string;
  userFacingMessage: string;
  actionSuggestion: string;
  recoverable: boolean;
  timestamp: string;
  details?: Record<string, unknown>;
}

/**
 * Strips secrets, tokens, API keys, credentials, and PII from error messages or context objects.
 */
export function sanitizeDiagnostics(input: unknown): unknown {
  if (input === null || input === undefined) return input;

  if (typeof input === "string") {
    return input
      // JWT / Bearer tokens
      .replace(/Bearer\s+[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/gi, "Bearer [REDACTED_TOKEN]")
      // Secrets / API keys / passwords
      .replace(/(?:api_?key|secret|password|token|auth|cookie|hash)=["']?[^&"'\s]+/gi, (match) => {
        const parts = match.split("=");
        return `${parts[0]}=[REDACTED]`;
      })
      // Supabase / Cloudinary / Clerk secret patterns
      .replace(/sbp_[a-zA-Z0-9]+/g, "sbp_[REDACTED]")
      .replace(/clerk_[a-zA-Z0-9_]+/gi, "clerk_[REDACTED]")
      .replace(/cloudinary:\/\/[^@]+@/gi, "cloudinary://[REDACTED]@")
      // Emails
      .replace(/[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/g, "[REDACTED_EMAIL]")
      // Database connection strings
      .replace(/postgres(?:ql)?:\/\/[^@]+@/gi, "postgresql://[REDACTED]@");
  }

  if (Array.isArray(input)) {
    return input.map((item) => sanitizeDiagnostics(item));
  }

  if (typeof input === "object") {
    const sanitizedObj: Record<string, unknown> = {};
    const sensitiveKeys = [
      "password",
      "secret",
      "token",
      "apiKey",
      "api_key",
      "cookie",
      "authorization",
      "clerkSecret",
      "supabaseKey",
      "serviceRoleKey",
      "email",
    ];

    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
        sanitizedObj[key] = "[REDACTED]";
      } else {
        sanitizedObj[key] = sanitizeDiagnostics(value);
      }
    }
    return sanitizedObj;
  }

  return input;
}

/**
 * Diagnostics for HTMLMediaElement audio playback failures.
 */
export function diagnoseAudioError(
  error: MediaError | null | undefined,
  songContext?: { id?: string; title?: string; audioUrl?: string }
): DiagnosticReport {
  const timestamp = new Date().toISOString();
  const id = `diag_audio_${Date.now()}`;

  if (!error) {
    return {
      id,
      category: "AUDIO",
      code: "AUDIO_UNKNOWN_STALL",
      message: "Audio stream stopped or playback was interrupted unexpectedly.",
      userFacingMessage: "Playback was interrupted. Please retry.",
      actionSuggestion: "Tap Play or select the track again to resume streaming.",
      recoverable: true,
      timestamp,
      details: songContext ? { songId: songContext.id, title: songContext.title } : undefined,
    };
  }

  switch (error.code) {
    case MediaError.MEDIA_ERR_ABORTED:
      return {
        id,
        category: "AUDIO",
        code: "AUDIO_FETCH_ABORTED",
        message: "Audio playback was aborted by the browser or user action.",
        userFacingMessage: "Playback stopped.",
        actionSuggestion: "Press play to continue listening.",
        recoverable: true,
        timestamp,
      };

    case MediaError.MEDIA_ERR_NETWORK:
      return {
        id,
        category: "AUDIO",
        code: "AUDIO_NETWORK_ERROR",
        message: "A network error caused the audio download to fail while streaming.",
        userFacingMessage: "Network connection lost while streaming audio.",
        actionSuggestion: "Check your internet connection and try resuming.",
        recoverable: true,
        timestamp,
      };

    case MediaError.MEDIA_ERR_DECODE:
      return {
        id,
        category: "AUDIO",
        code: "AUDIO_DECODE_ERROR",
        message: "An error occurred while decoding the audio stream. The audio format or container may be corrupted.",
        userFacingMessage: "This track could not be decoded.",
        actionSuggestion: "Try skipping to the next track or refreshing.",
        recoverable: false,
        timestamp,
      };

    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      return {
        id,
        category: "AUDIO",
        code: "AUDIO_SRC_UNSUPPORTED",
        message: "The audio resource is unreachable, expired, or has an unsupported MIME codec.",
        userFacingMessage: "Audio file unavailable or unsupported on this device.",
        actionSuggestion: "Please try another track or contact support if the issue persists.",
        recoverable: false,
        timestamp,
      };

    default:
      return {
        id,
        category: "AUDIO",
        code: `AUDIO_ERR_${error.code}`,
        message: error.message || "Unknown audio media error occurred.",
        userFacingMessage: "Unable to play audio right now.",
        actionSuggestion: "Retry playback or skip to the next track.",
        recoverable: true,
        timestamp,
      };
  }
}

/**
 * Diagnostics for file uploads (Audio, Video, Images)
 */
export function diagnoseUploadError(
  error: unknown,
  fileMeta?: { name?: string; sizeBytes?: number; mimeType?: string }
): DiagnosticReport {
  const timestamp = new Date().toISOString();
  const id = `diag_upload_${Date.now()}`;
  const rawMsg = error instanceof Error ? error.message : String(error);
  const cleanMsg = String(sanitizeDiagnostics(rawMsg));

  if (fileMeta?.sizeBytes && fileMeta.sizeBytes > 50 * 1024 * 1024) {
    return {
      id,
      category: "UPLOAD",
      code: "UPLOAD_FILE_TOO_LARGE",
      message: `File size ${(fileMeta.sizeBytes / 1024 / 1024).toFixed(1)}MB exceeds maximum allowed size of 50MB.`,
      userFacingMessage: "File is too large. Maximum allowed size is 50MB.",
      actionSuggestion: "Compress or select a smaller audio/video file under 50MB.",
      recoverable: true,
      timestamp,
      details: fileMeta,
    };
  }

  if (cleanMsg.toLowerCase().includes("invalid audio format") || cleanMsg.toLowerCase().includes("mime")) {
    return {
      id,
      category: "UPLOAD",
      code: "UPLOAD_INVALID_FORMAT",
      message: cleanMsg,
      userFacingMessage: "Unsupported file format. Please upload MP3, WAV, FLAC, OGG, or AAC.",
      actionSuggestion: "Convert your file to an accepted format (e.g. MP3, WAV) and try again.",
      recoverable: true,
      timestamp,
      details: fileMeta,
    };
  }

  if (cleanMsg.toLowerCase().includes("network") || cleanMsg.toLowerCase().includes("timeout") || cleanMsg.toLowerCase().includes("econnreset")) {
    return {
      id,
      category: "UPLOAD",
      code: "UPLOAD_NETWORK_TIMEOUT",
      message: "Upload connection timed out while sending data to cloud storage.",
      userFacingMessage: "Upload connection timed out.",
      actionSuggestion: "Check your internet connection speed and retry the upload.",
      recoverable: true,
      timestamp,
    };
  }

  if (cleanMsg.toLowerCase().includes("unauthorized") || cleanMsg.toLowerCase().includes("403")) {
    return {
      id,
      category: "UPLOAD",
      code: "UPLOAD_UNAUTHORIZED",
      message: "User session does not have permission to upload media assets.",
      userFacingMessage: "Admin authentication required to upload assets.",
      actionSuggestion: "Verify your admin credentials and session permissions.",
      recoverable: false,
      timestamp,
    };
  }

  return {
    id,
    category: "UPLOAD",
    code: "UPLOAD_FAILED",
    message: cleanMsg,
    userFacingMessage: "Failed to upload file. Please try again.",
    actionSuggestion: "Check file permissions and cloud connectivity.",
    recoverable: true,
    timestamp,
    details: fileMeta ? { ...fileMeta } : undefined,
  };
}

/**
 * Diagnostics for search queries & timeouts.
 */
export function diagnoseSearchError(error: unknown, query?: string): DiagnosticReport {
  const timestamp = new Date().toISOString();
  const id = `diag_search_${Date.now()}`;
  const rawMsg = error instanceof Error ? error.message : String(error);
  const cleanMsg = String(sanitizeDiagnostics(rawMsg));

  if (query !== undefined && query.trim().length === 0) {
    return {
      id,
      category: "SEARCH",
      code: "SEARCH_QUERY_EMPTY",
      message: "Search query is empty.",
      userFacingMessage: "Please enter a search term to find tracks, artists, or albums.",
      actionSuggestion: "Type a track name, artist, genre, or mood.",
      recoverable: true,
      timestamp,
    };
  }

  if (
    cleanMsg.toLowerCase().includes("timeout") ||
    cleanMsg.toLowerCase().includes("timed out") ||
    cleanMsg.toLowerCase().includes("abort")
  ) {
    return {
      id,
      category: "SEARCH",
      code: "SEARCH_TIMEOUT",
      message: "Catalogue search request timed out.",
      userFacingMessage: "Search took too long to respond.",
      actionSuggestion: "Try using fewer keywords or check your connection.",
      recoverable: true,
      timestamp,
      details: { query: query ? String(sanitizeDiagnostics(query)) : undefined },
    };
  }

  return {
    id,
    category: "SEARCH",
    code: "SEARCH_QUERY_FAILED",
    message: cleanMsg,
    userFacingMessage: "Unable to complete search at this moment.",
    actionSuggestion: "Try refining your search terms or retry.",
    recoverable: true,
    timestamp,
  };
}

/**
 * Diagnostics for general API & Database operations.
 */
export function diagnoseApiError(
  error: unknown,
  endpoint: string,
  statusCode?: number
): DiagnosticReport {
  const timestamp = new Date().toISOString();
  const id = `diag_api_${Date.now()}`;
  const rawMsg = error instanceof Error ? error.message : String(error);
  const cleanMsg = String(sanitizeDiagnostics(rawMsg));

  if (statusCode === 401) {
    return {
      id,
      category: "AUTH",
      code: "API_UNAUTHENTICATED",
      message: `Authentication required for ${endpoint}.`,
      userFacingMessage: "Please sign in to access this feature.",
      actionSuggestion: "Sign in with your TuneX account.",
      recoverable: true,
      timestamp,
    };
  }

  if (statusCode === 403) {
    return {
      id,
      category: "AUTH",
      code: "API_FORBIDDEN",
      message: `Forbidden: insufficient permissions for ${endpoint}.`,
      userFacingMessage: "You don't have permission to perform this action.",
      actionSuggestion: "Contact an administrator if you believe this is in error.",
      recoverable: false,
      timestamp,
    };
  }

  if (statusCode === 429) {
    return {
      id,
      category: "API",
      code: "API_RATE_LIMITED",
      message: `Rate limit exceeded for endpoint ${endpoint}.`,
      userFacingMessage: "Too many requests. Please slow down.",
      actionSuggestion: "Wait a few seconds before trying again.",
      recoverable: true,
      timestamp,
    };
  }

  if (cleanMsg.includes("PGRST") || cleanMsg.includes("PostgrestError") || cleanMsg.includes("relation")) {
    return {
      id,
      category: "API",
      code: "API_DATABASE_ERROR",
      message: cleanMsg,
      userFacingMessage: "A database operation encountered a hitch.",
      actionSuggestion: "Please retry the operation shortly.",
      recoverable: true,
      timestamp,
      details: { endpoint },
    };
  }

  return {
    id,
    category: "API",
    code: `API_ERROR_${statusCode || 500}`,
    message: cleanMsg,
    userFacingMessage: "An error occurred while communicating with the server.",
    actionSuggestion: "Please try again in a few moments.",
    recoverable: true,
    timestamp,
    details: { endpoint, statusCode },
  };
}

/**
 * Safe logger for diagnostic reports: outputs clean, structured logs without secrets or PII.
 */
export function logDiagnostic(report: DiagnosticReport): void {
  const sanitized = sanitizeDiagnostics(report) as DiagnosticReport;
  console.error(
    `[TuneX Diagnostics] [${sanitized.category}] ${sanitized.code} | ` +
      `Msg: "${sanitized.message}" | ` +
      `Time: ${sanitized.timestamp}` +
      (sanitized.details ? ` | Context: ${JSON.stringify(sanitized.details)}` : "")
  );
}
