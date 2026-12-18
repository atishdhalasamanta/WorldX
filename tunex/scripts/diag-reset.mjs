import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

const raw = readFileSync(".env.local", "utf8");
const env = Object.create(null);
for (const line of raw.split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i <= 0) continue;
  const k = line.slice(0, i).trim();
  const v = line.slice(i + 1).trim().replace(/^"+|"+$/g, "").replace(/\r+$/g, "");
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) env[k] = v;
}
console.log("[diag] parsed keys:", Object.keys(env).length);
console.log("[diag] NEXT_PUBLIC_APP_URL:", env.NEXT_PUBLIC_APP_URL);
console.log("[diag] NEXT_PUBLIC_SUPABASE_URL present:", Boolean(env.NEXT_PUBLIC_SUPABASE_URL));
console.log("[diag] NEXT_PUBLIC_SUPABASE_ANON_KEY present:", Boolean(env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
console.log("[diag] SUPABASE_SERVICE_ROLE_KEY present:", Boolean(env.SUPABASE_SERVICE_ROLE_KEY));

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

const base = env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const redirectTo = `${base}/admin/reset-password`;
console.log("[diag] redirectTo:", redirectTo);

// Anon-key client (mirrors the route's getServerSupabaseClient)
const anonClient = createClient(url, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

// Cookie-bound @supabase/ssr server client (EXACT replica of getServerSupabaseClient with empty cookies)
import { createServerClient } from "@supabase/ssr";
const ssrClient = createServerClient(url, anonKey, {
  cookies: {
    getAll() { return []; },
    setAll() {},
  },
});

async function probeReset(label, client, email) {
  console.log("\n[diag] === " + label + " (email=" + email + ") ===");
  const start = Date.now();
  try {
    const res = await client.auth.resetPasswordForEmail(email, { redirectTo });
    console.log("[diag] OK (no error/throw). took", Date.now() - start, "ms");
    console.log("[diag] res.data:", JSON.stringify(res.data));
  } catch (e) {
    const ms = Date.now() - start;
    const err = e;
    console.log("[diag] THREW after", ms, "ms");
    console.log("[diag]   name:", err && err.name);
    console.log("[diag]   message:", err && err.message);
    console.log("[diag]   code:", err && err.code);
    console.log("[diag]   status:", err && err.status);
    console.log("[diag]   __isAuthError:", err && err.__isAuthError);
    console.log("[diag]   data:", err && JSON.stringify(err.data));
    console.log("[diag]   details:", err && err.details);
    console.log("[diag]   hint:", err && err.hint);
  }
}

// 1. nonexistent email via anon key
await probeReset("ANON plain nonexistent", anonClient, "definitely-not-a-user-12345@example.com");

// 1b. real email via ANON key - run 3x to check intermittency
await probeReset("ANON real user #1", anonClient, "atishdhalsamanta@gmail.com");
await probeReset("ANON real user #2", anonClient, "atishdhalsamanta@gmail.com");

// 1c. real email via @supabase/ssr COOKIE-BOUND client (exact replica of the route)
await probeReset("SSR(cookie-bound) real user #1", ssrClient, "atishdhalsamanta@gmail.com");
await probeReset("SSR(cookie-bound) real user #2", ssrClient, "atishdhalsamanta@gmail.com");

// 2. Service-role client: list users to find a real admin email, and check config
const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

try {
  console.log("\n[diag] === Listing auth users (service role) ===");
  const { data: listData, error: listErr } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) {
    console.log("[diag] listUsers error:", listErr.message, "code:", listErr.code, "status:", listErr.status);
  } else {
    const users = listData ? listData.users : [];
    console.log("[diag] total users:", users.length);
    users.forEach((u) => {
      const app = u.app_metadata;
      console.log("[diag]  user:", u.email, "id:", u.id, "role:", app?.role ?? "n/a",
        "admin_candidate:", app?.admin_candidate, "email_confirmed:", u.email_confirmed);
    });
  }
} catch (e) {
  console.log("[diag] listUsers threw:", e && (e.message || e));
}

// 3. If there's at least one user, probe resetPasswordForEmail via service role on a real email
try {
  const { data: listData2 } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const users = listData2 ? listData2.users : [];
  const confirmed = users.find((u) => u.email_confirmed_at);
  const any = users[0];
  if (confirmed) {
    await probeReset("SERVICE-ROLE real confirmed user", admin, confirmed.email);
  } else if (any) {
    await probeReset("SERVICE-ROLE real user (unconfirmed?)", admin, any.email);
  } else {
    console.log("[diag] No auth users found at all to test.");
  }
} catch (e) {
  console.log("[diag] second listUsers threw:", e && (e.message || e));
}

process.exit(0);
