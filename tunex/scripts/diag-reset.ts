import "server-only";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log("[diag] NEXT_PUBLIC_APP_URL:", process.env.NEXT_PUBLIC_APP_URL);
console.log("[diag] url present:", Boolean(url));
console.log("[diag] anon key present:", Boolean(key));
console.log("[diag] publishable key present:", Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY));
console.log("[diag] service role present:", Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY));

const client = createClient(url!, key!, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const redirectTo = `${base}/admin/reset-password`;
console.log("[diag] redirectTo:", redirectTo);

const email = process.env.DIAG_EMAIL ?? "nonexistent@example.com";
console.log("[diag] testing resetPasswordForEmail for:", email);

const start = Date.now();
try {
  const res = await client.auth.resetPasswordForEmail(email, { redirectTo });
  const ms = Date.now() - start;
  console.log("[diag] OK (no error). took:", ms, "ms");
  console.log("[diag] result data:", JSON.stringify(res.data));
} catch (e: unknown) {
  const err = e as Error & Record<string, unknown>;
  const ms = Date.now() - start;
  console.log("[diag] THREW after", ms, "ms");
  console.log("[diag] name:", err?.name);
  console.log("[diag] message:", err?.message);
  console.log("[diag] code:", err?.code);
  console.log("[diag] status:", err?.status);
  console.log("[diag] __isAuthError:", err?.["__isAuthError"]);
  console.log("[diag] data:", JSON.stringify(err?.data));
  console.log("[diag] details:", JSON.stringify(err?.details));
  console.log("[diag] hint:", err?.hint);
}
process.exit(0);
