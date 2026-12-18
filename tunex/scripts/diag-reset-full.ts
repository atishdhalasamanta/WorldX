import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import https from "node:https";
import net from "node:net";

dotenv.config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

console.log("========================================");
console.log("ENVIRONMENT VARIABLES");
console.log("========================================");
console.log("NEXT_PUBLIC_SUPABASE_URL configured:", Boolean(supabaseUrl));
console.log("Project URL:", supabaseUrl || "MISSING");
console.log("NEXT_PUBLIC_SUPABASE_ANON_KEY configured:", Boolean(anonKey));
console.log("SUPABASE_SERVICE_ROLE_KEY configured:", Boolean(serviceRoleKey));
console.log("NEXT_PUBLIC_APP_URL configured:", Boolean(appUrl));
console.log("App URL:", appUrl || "MISSING (will default to http://localhost:3000)");

console.log("\n========================================");
console.log("PROXY / NETWORK ENVIRONMENT");
console.log("========================================");
console.log("HTTP_PROXY:", process.env.HTTP_PROXY || "not set");
console.log("HTTPS_PROXY:", process.env.HTTPS_PROXY || "not set");
console.log("NO_PROXY:", process.env.NO_PROXY || "not set");
console.log("http_proxy:", process.env.http_proxy || "not set");
console.log("https_proxy:", process.env.https_proxy || "not set");
console.log("no_proxy:", process.env.no_proxy || "not set");

console.log("\n========================================");
console.log("DNS RESOLUTION");
console.log("========================================");

function resolveDns(hostname: string): Promise<string | null> {
  return new Promise((resolve) => {
    const port = 443;
    const socket = new net.Socket();
    const timeout = 5000;

    socket.setTimeout(timeout);
    socket.connect(port, hostname, () => {
      console.log(`DNS + TCP OK: ${hostname}:${port}`);
      socket.destroy();
      resolve(hostname);
    });
    socket.on("error", (err: Error) => {
      console.log(`DNS + TCP FAILED: ${hostname}:${port} - ${err.message}`);
      socket.destroy();
      resolve(null);
    });
    socket.on("timeout", () => {
      console.log(`DNS + TCP TIMEOUT: ${hostname}:${port} after ${timeout}ms`);
      socket.destroy();
      resolve(null);
    });
  });
}

async function checkDns() {
  if (!supabaseUrl) {
    console.log("Skipping DNS check: Supabase URL not configured");
    return;
  }
  const hostname = new URL(supabaseUrl).hostname;
  await resolveDns(hostname);
}

await checkDns();

console.log("\n========================================");
console.log("HTTPS ENDPOINT CONNECTIVITY");
console.log("========================================");

function checkHttps(url: string): Promise<{ ok: boolean; status?: number; latencyMs?: number }> {
  return new Promise((resolve) => {
    const start = Date.now();
    const req = https.get(url, { method: "GET", timeout: 10000 }, (res) => {
      const ms = Date.now() - start;
      console.log(`HTTPS ${res.statusCode} ${url} (${ms}ms)`);
      res.resume();
      resolve({ ok: (res.statusCode ?? 0) < 500, status: res.statusCode, latencyMs: ms });
    });
    req.on("error", (err: Error) => {
      const ms = Date.now() - start;
      console.log(`HTTPS FAILED ${url} - ${err.message} (${ms}ms)`);
      resolve({ ok: false, latencyMs: ms });
    });
    req.on("timeout", () => {
      const ms = Date.now() - start;
      console.log(`HTTPS TIMEOUT ${url} after ${ms}ms`);
      req.destroy();
      resolve({ ok: false, latencyMs: ms });
    });
  });
}

async function checkEndpoints() {
  if (!supabaseUrl) return;
  const base = supabaseUrl.replace(/\/$/, "");
  await checkHttps(`${base}/auth/v1/health`);
  await checkHttps(`${base}/auth/v1/settings`);
}

await checkEndpoints();

console.log("\n========================================");
console.log("resetPasswordForEmail TESTS");
console.log("========================================");

async function testReset(label: string, key: string | undefined, email: string) {
  if (!key || !supabaseUrl) {
    console.log(`Skipping ${label}: missing key or URL`);
    return;
  }

  const client = createClient(supabaseUrl, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  const base = appUrl || "http://localhost:3000";
  const redirectTo = `${base}/admin/reset-password`;
  console.log(`\n[${label}] email=${email} redirectTo=${redirectTo}`);

  const start = Date.now();
  try {
    const res = await client.auth.resetPasswordForEmail(email, { redirectTo });
    const ms = Date.now() - start;
    console.log(`[${label}] SUCCESS (${ms}ms) data=`, JSON.stringify(res.data));
  } catch (e: unknown) {
    const err = e as Error & Record<string, unknown>;
    const ms = Date.now() - start;
    console.log(`[${label}] FAILED (${ms}ms)`);
    console.log(`[${label}] name:`, err?.name);
    console.log(`[${label}] message:`, err?.message);
    console.log(`[${label}] status:`, err?.status);
    console.log(`[${label}] code:`, err?.code);
    console.log(`[${label}] data:`, JSON.stringify(err?.data));
    console.log(`[${label}] details:`, JSON.stringify(err?.details));
    console.log(`[${label}] hint:`, err?.hint);
    console.log(`[${label}] cause:`, JSON.stringify(err?.cause));
  }
}

const nonexistentEmail = "nonexistent-diag-" + Date.now() + "@example.com";
await testReset("ANON_KEY-non-existent", anonKey, nonexistentEmail);
await testReset("SERVICE_ROLE-non-existent", serviceRoleKey, nonexistentEmail);

// Use the configured SMTP_USER as the "existing" test email
const existingEmail = process.env.SMTP_USER || "wx002368@gmail.com";
await testReset("ANON_KEY-existing", anonKey, existingEmail);
await testReset("SERVICE_ROLE-existing", serviceRoleKey, existingEmail);

console.log("\n========================================");
console.log("DIAGNOSTIC COMPLETE");
console.log("========================================");
process.exit(0);
