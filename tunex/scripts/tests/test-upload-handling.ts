/**
 * Test Suite: Upload Handling & Security
 *
 * Covers:
 * - Audio MIME type allowlist enforcement (MP3, WAV, FLAC, OGG, AAC)
 * - File size boundary checks (max 50MB)
 * - Dangerous/executable file rejection
 * - Error diagnostic formatting without exposing Cloudinary secrets or tokens
 */

import { diagnoseUploadError, sanitizeDiagnostics } from "../../src/lib/diagnostics";

const ALLOWED_AUDIO_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/flac",
  "audio/ogg",
  "audio/aac",
  "audio/mp4",
  "audio/x-m4a",
];

const MAX_AUDIO_BYTES = 50 * 1024 * 1024; // 50MB

export function validateUploadFile(file: { name: string; size: number; type: string }): {
  valid: boolean;
  error?: string;
} {
  if (!file || file.size === 0) {
    return { valid: false, error: "No file provided or file is empty." };
  }

  if (!ALLOWED_AUDIO_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `Invalid audio format: ${file.type}. Allowed: MP3, WAV, FLAC, OGG, AAC`,
    };
  }

  if (file.size > MAX_AUDIO_BYTES) {
    return {
      valid: false,
      error: `Audio too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: 50MB`,
    };
  }

  return { valid: true };
}

export async function runUploadHandlingTests(): Promise<{ passed: number; failed: number; errors: string[] }> {
  console.log("\n==================================================");
  console.log("▶ Running Upload Handling & Security Tests");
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
      errors.push(msg);
      failed++;
    }
  }

  // 1. Valid MP3 and WAV
  const mp3Res = validateUploadFile({ name: "track.mp3", size: 10 * 1024 * 1024, type: "audio/mpeg" });
  assert(mp3Res.valid, "Allowed Format: accepts audio/mpeg under 50MB");

  const flacRes = validateUploadFile({ name: "lossless.flac", size: 35 * 1024 * 1024, type: "audio/flac" });
  assert(flacRes.valid, "Allowed Format: accepts audio/flac under 50MB");

  // 2. Reject disallowed / dangerous MIME types
  const exeRes = validateUploadFile({ name: "virus.exe", size: 1024, type: "application/x-msdownload" });
  assert(!exeRes.valid, "Security Rejection: rejects executable files");

  const htmlRes = validateUploadFile({ name: "hack.html", size: 500, type: "text/html" });
  assert(!htmlRes.valid, "Security Rejection: rejects HTML files");

  // 3. Oversized file (>50MB)
  const hugeRes = validateUploadFile({ name: "huge.wav", size: 55 * 1024 * 1024, type: "audio/wav" });
  assert(
    !hugeRes.valid && hugeRes.error?.includes("too large"),
    "Size Enforcement: rejects audio files exceeding 50MB limit"
  );

  // 4. Zero byte empty file
  const emptyRes = validateUploadFile({ name: "empty.mp3", size: 0, type: "audio/mp3" });
  assert(!emptyRes.valid, "Integrity Check: rejects empty zero-byte files");

  // 5. Diagnostics: ensures secrets are stripped
  const simulatedErrorWithSecret = new Error(
    "Cloudinary API Error: api_key=9876543210 secret=super_secret_xyz123 failed upload to cloudinary://key:secret@api.cloudinary.com"
  );
  const diag = diagnoseUploadError(simulatedErrorWithSecret);

  assert(
    !diag.message.includes("super_secret_xyz123") &&
      !diag.message.includes("cloudinary://key:secret") &&
      diag.message.includes("[REDACTED]"),
    "Diagnostics Security: completely redacts API secrets and connection strings from error logs",
    `Message: ${diag.message}`
  );

  return { passed, failed, errors };
}

if (process.argv[1]?.endsWith("test-upload-handling.ts")) {
  runUploadHandlingTests().then(({ passed, failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
