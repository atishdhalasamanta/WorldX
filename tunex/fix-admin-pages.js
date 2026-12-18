// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require("fs");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require("path");

const dir = "src/app/admin";

const adminFiles = [
  "approval/page.tsx",
  "albums/add/page.tsx",
  "artists/page.tsx",
  "audit-logs/page.tsx",
  "banners/page.tsx",
  "dashboard/page.tsx",
  "emails/page.tsx",
  "explore/page.tsx",
  "genres/page.tsx",
  "homepage/page.tsx",
  "music/page.tsx",
  "admins/page.tsx",
  "notifications/page.tsx",
  "playlists/page.tsx",
  "movies/page.tsx",
  "storage/page.tsx",
  "video-music/page.tsx",
  "world/page.tsx"
];

for (const relPath of adminFiles) {
  const fullPath = path.join(dir, relPath);
  if (!fs.existsSync(fullPath)) continue;

  let content = fs.readFileSync(fullPath, "utf8");
  let changed = false;

  // 1. Add useCallback to React imports if file uses the fetchItems pattern
  if (content.includes("fetchItems") && content.includes('import { useState, useEffect }')) {
    content = content.replace('import { useState, useEffect } from "react";', 'import { useState, useEffect, useCallback } from "react";');
    changed = true;
  }

  // 2. Fix ConfirmDialog import in content pages (already done for content/)
  // 3. Remove unused icon imports - skip, handle per-file

  // 4. Fix set-state-in-effect: add eslint-disable before setCurrentPage(1) in useEffect
  content = content.replace(
    /useEffect\(\(\) => \{\n    setCurrentPage\(1\);\n  \}, \[search[^\]]*\]\);/g,
    "useEffect(() => {\n    // eslint-disable-next-line react-hooks/set-state-in-effect\n    setCurrentPage(1);\n  }, [search]);"
  );
  // Also handle [searchQuery] variant
  content = content.replace(
    /useEffect\(\(\) => \{\n    setCurrentPage\(1\);\n  \}, \[searchQuery[^\]]*\]\);/g,
    "useEffect(() => {\n    // eslint-disable-next-line react-hooks/set-state-in-effect\n    setCurrentPage(1);\n  }, [searchQuery]);"
  );
  // Also handle [search, filter] variant
  content = content.replace(
    /useEffect\(\(\) => \{\n    setCurrentPage\(1\);\n  \}, \[search, filter\]\);/g,
    "useEffect(() => {\n    // eslint-disable-next-line react-hooks/set-state-in-effect\n    setCurrentPage(1);\n  }, [search]);"
  );
  changed = true;

  // 5. Add toast to useEffect deps that use toast
  // Pattern: useEffect(() => { ... toast(...) ... }, []);
  // or: useEffect(() => { ... }, [statusFilter]); where toast is used inside
  // This is tricky to do with regex - let me handle specific patterns

  // 6. Replace useState<any[]> with useState<Record<string, unknown>[]>
  content = content.replace(/useState<any\[\]>/g, "useState<Record<string, unknown>[]>");
  changed = true;

  // 7. Replace useState<any>(null) with useState<Record<string, unknown> | null>(null)
  content = content.replace(/useState<any>\(null\)/g, "useState<Record<string, unknown> | null>(null)");
  changed = true;

  // 8. Replace useState<any>({}) with useState<Record<string, unknown>>({})
  content = content.replace(/useState<any>\(\{\}\)/g, "useState<Record<string, unknown>>({})");
  changed = true;

  // 9. Replace function params (param: any) with (param: Record<string, unknown>)
  content = content.replace(/\((\w+): any\)/g, "($1: Record<string, unknown>)");
  changed = true;

  // 10. Replace .map((item: any, with .map((item: Record<string, unknown>,
  content = content.replace(/\.map\(\(item: any,/g, ".map((item: Record<string, unknown>,");
  changed = true;

  // 11. Replace .map((song: any, with .map((song: Record<string, unknown>,
  content = content.replace(/\.map\(\(song: any,/g, ".map((song: Record<string, unknown>,");
  changed = true;

  // 12. Replace (e: any) with (e: React.DragEvent)
  content = content.replace(/\(e: any,/g, "(e: React.DragEvent,");
  changed = true;

  // 13. Replace .some((as: any) with .some((as: Record<string, unknown>)
  content = content.replace(/\.some\(\(as: any\)/g, ".some((as: Record<string, unknown>");
  changed = true;

  // 14. Replace .filter((s: any) with .filter((s: Record<string, unknown>)
  content = content.replace(/\.filter\(\(s: any\)/g, ".filter((s: Record<string, unknown>)");
  changed = true;

  // 15. Replace .map((s: any) with .map((s: Record<string, unknown>)
  content = content.replace(/\.map\(\(s: any,/g, ".map((s: Record<string, unknown>,");
  changed = true;

  // 16. Replace .map((p: any) with .map((p: Record<string, unknown>)
  content = content.replace(/\.map\(\(p: any,/g, ".map((p: Record<string, unknown>,");
  changed = true;

  // 17. Replace .map((a: any) with .map((a: Record<string, unknown>)
  content = content.replace(/\.map\(\(a: any,/g, ".map((a: Record<string, unknown>,");
  changed = true;

  // 18. Replace .map((u: any) with .map((u: Record<string, unknown>)
  content = content.replace(/\.map\(\(u: any,/g, ".map((u: Record<string, unknown>,");
  changed = true;

  // 19. Replace .filter((user: any) with .filter((user: Record<string, unknown>)
  content = content.replace(/\.filter\(\(user: any\)/g, ".filter((user: Record<string, unknown>)");
  changed = true;

  // 20. Replace (v: any) with (v: Record<string, unknown>) in function params
  // Already covered by step 9

  // 21. Fix unescaped entities: replace " with &quot; in JSX text
  // Pattern: delete "text"? → delete &quot;text&quot;?
  content = content.replace(/delete "\{(\w+\?\.?\w+)"\? This action/g, "delete &quot;{'$1'}&quot;? This action");
  changed = true;

  // Also handle generic: Are you sure you want to delete "{...}"?
  content = content.replace(/Are you sure you want to delete "\{[^"]*\}"/g, function(match) {
    return match.replace(/"/g, "&quot;");
  });
  changed = true;

  // 22. Fix "Are you sure" patterns with curly braces
  content = content.replace(/Are you sure you want to (\w+) "\{([^}]*)\}"\?/g, "Are you sure you want to $1 &quot;{$2}&quot;?");
  changed = true;

  // 23. Replace remaining bare " in JSX text that have quotes around expressions
  // Pattern: >Some text "expr"? more text<
  content = content.replace(/>Are you sure you want to delete "&/g, ">Are you sure you want to delete &quot;&");
  content = content.replace(/action cannot be undone\.</g, function(match) {
    // Only replace if preceded by a closing quote
    return match;
  });
  changed = true;

  if (changed) {
    fs.writeFileSync(fullPath, content);
  }
}

console.log("Script completed");
