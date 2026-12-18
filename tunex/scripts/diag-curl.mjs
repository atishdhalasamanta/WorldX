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
const port = Number(env.PORT) || 3000;

for (let n = 1; n <= 2; n++) {
  const body = JSON.stringify({ email: "atishdhalsamanta@gmail.com" });
  console.log(`\n=== fetch #${n} -> http://localhost:${port}/api/admin/forgot-password ===`);
  const start = Date.now();
  try {
    const res = await fetch(`http://localhost:${port}/api/admin/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    const text = await res.text();
    console.log("status:", res.status);
    console.log("time:", Date.now() - start, "ms");
    console.log("body:", text);
  } catch (e) {
    console.log("threw:", e && e.message);
    console.log("time:", Date.now() - start, "ms");
  }
}
