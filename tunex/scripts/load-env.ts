import { readFileSync } from "fs";
import { resolve } from "path";

const envPath = resolve(process.cwd(), ".env.local");
const rawEnv = readFileSync(envPath, "utf8");
for (const line of rawEnv.split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i <= 0) continue;
  const k = line.slice(0, i).trim();
  const v = line.slice(i + 1).trim().replace(/^"+|"+$/g, "").replace(/\r+$/g, "");
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) && !process.env[k]) {
    process.env[k] = v;
  }
}
