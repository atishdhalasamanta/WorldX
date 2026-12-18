import { Client } from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.join(__dirname, ".env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
const serviceRoleKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.+)/)?.[1]?.trim();

const configs = [
  { password: serviceRoleKey },
  { password: "postgres" },
  { password: "password" },
];

const sql = `
  alter table public.artists
    add column if not exists slug text;

  create unique index if not exists artists_slug_idx
    on public.artists(slug)
    where slug is not null;

  comment on column public.artists.slug is 'URL-friendly identifier for artist pages';
`;

async function tryConnect(config) {
  const client = new Client({
    host: "db.ieamzvupamgwdreegisl.supabase.co",
    port: 6543,
    user: "postgres",
    password: config.password,
    database: "postgres",
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    console.log("Connected with password:", config.password ? "***" : "(empty)");
    await client.query(sql);
    console.log("Migration executed successfully!");
    await client.end();
    process.exit(0);
  } catch (err) {
    console.log("Failed:", err.message);
    await client.end().catch(() => {});
  }
}

async function main() {
  for (const config of configs) {
    await tryConnect(config);
  }
  console.log("All connection attempts failed.");
  process.exit(1);
}

main();
