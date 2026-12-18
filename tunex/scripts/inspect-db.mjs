import fs from "fs";

const content = fs.readFileSync("supabase/20260819113349_remote_schema.sql", "utf8");
const matches = content.match(/create table [^\n]+/gi) || [];
console.log("Found table definitions:", matches.length);
for (const line of matches.slice(0, 50)) {
  console.log("  ", line);
}
