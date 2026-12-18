import type { PostgrestError } from "@supabase/supabase-js";

export interface SupabaseErrorLog {
  table: string;
  operation: string;
  query: string;
  error: PostgrestError | Error | unknown;
  missingColumn?: string;
  context?: Record<string, unknown>;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }

  return String(error);
}

function getErrorCode(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "code" in error
  ) {
    const code = (error as { code?: unknown }).code;

    if (typeof code === "string" && code.length > 0) {
      return code;
    }
  }

  return "UNKNOWN";
}

function getErrorDetails(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "details" in error
  ) {
    const details = (error as { details?: unknown }).details;

    if (typeof details === "string") {
      return details;
    }
  }

  return "";
}

function getErrorHint(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "hint" in error
  ) {
    const hint = (error as { hint?: unknown }).hint;

    if (typeof hint === "string") {
      return hint;
    }
  }

  return "";
}

export function logSupabaseError(
  log: SupabaseErrorLog
): void {
  const message = getErrorMessage(log.error);
  const errorCode = getErrorCode(log.error);

  const missingColumn =
    log.missingColumn ??
    (errorCode === "42703"
      ? extractMissingColumn(message)
      : undefined);

  const contextStr = log.context
    ? ` | Context: ${safeJson(log.context)}`
    : "";

  const missingColumnStr = missingColumn
    ? ` | Missing Column: "${missingColumn}"`
    : "";

  const details = getErrorDetails(log.error);
  const hint = getErrorHint(log.error);

  const extra =
    details || hint
      ? ` | Details: ${details || "N/A"}${
          hint ? ` | Hint: ${hint}` : ""
        }`
      : "";

  console.error(
    `[Supabase Error] Table: "${log.table}" | ` +
      `Operation: ${log.operation} | ` +
      `Query: ${log.query}` +
      contextStr +
      missingColumnStr +
      ` | Code: ${errorCode} | ` +
      `Message: ${message}` +
      extra
  );
}

function safeJson(
  value: Record<string, unknown>
): string {
  try {
    return JSON.stringify(value);
  } catch {
    return "[unserializable context]";
  }
}

function extractMissingColumn(
  message: string
): string | undefined {
  if (!message) {
    return undefined;
  }

  const patterns = [
    /column\s+"?([a-zA-Z_][a-zA-Z0-9_]*)"?\s+does not exist/i,
    /column\s+"?([a-zA-Z_][a-zA-Z0-9_]*)"?\s+is\s+not/i,
    /"?([a-zA-Z_][a-zA-Z0-9_]*)"?\s+is\s+not\s+defined/i,
    /"?([a-zA-Z_][a-zA-Z0-9_]*)"?\s+does\s+not\s+exist/i,
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);

    if (match?.[1]) {
      return match[1];
    }
  }

  return undefined;
}

export function isMissingColumnError(
  error: unknown
): boolean {
  return getErrorCode(error) === "42703";
}