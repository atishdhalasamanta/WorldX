// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require("fs");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require("path");

const dir = "src/app";

// Get all TypeScript/TSX files in the admin directory
const adminDir = path.join(dir, "admin");
const libActionsDir = path.join(dir, "actions");

function walkDir(dirPath, extensions = [".ts", ".tsx"]) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  const items = fs.readdirSync(dirPath);
  for (const item of items) {
    const fullPath = path.join(dirPath, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...walkDir(fullPath, extensions));
    } else if (extensions.some(ext => item.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

// Get all .ts and .tsx files
const files = [
  ...walkDir(adminDir),
  ...walkDir(libActionsDir),
  ...walkDir(path.join(dir, "app", "admin", "profile"))
];

for (const fullPath of files) {
  let content = fs.readFileSync(fullPath, "utf8");
  let originalContent = content;

  // Replace useState<any[]>
  content = content.replace(/useState<any\[\]>/g, "useState<Record<string, unknown>[]>");
  // Replace useState<any>
  content = content.replace(/useState<any\(null\)>/g, "useState<Record<string, unknown> | null>");
  content = content.replace(/useState<any\(>/g, "useState<Record<string, unknown>(");
  // Replace useState<any>({}) 
  content = content.replace(/useState<any>\(\{[^}]*\}\)/g, function(match) {
    return match.replace("any", "Record<string, unknown>");
  });
  // Replace useState<any>(false) -> useState<boolean>(false)
  content = content.replace(/useState<any>\(false\)/g, "useState<boolean>(false)");
  content = content.replace(/useState<any>\(true\)/g, "useState<boolean>(true)");
  content = content.replace(/useState<any>\([0-9]+\)/g, function(match) {
    return match.replace("any", "number");
  });
  content = content.replace(/useState<any>\(""/g, 'useState<string>("') ;

  // Replace function params: (param: any) -> (param: Record<string, unknown>)
  // But NOT (e: any) which should be (e: unknown) for events
  // Actually, let's use Record<string, unknown> for all params
  content = content.replace(/: any\)/g, ": Record<string, unknown>)");

  // Replace .map((item: any) -> .map((item: Record<string, unknown>)
  content = content.replace(/\.map\(\(item: any/g, '.map((item: Record<string, unknown>');
  content = content.replace(/\.map\(\(song: any/g, '.map((song: Record<string, unknown>');
  content = content.replace(/\.map\(\(s: any/g, '.map((s: Record<string, unknown>');
  content = content.replace(/\.map\(\(p: any/g, '.map((p: Record<string, unknown>');
  content = content.replace(/\.map\(\(a: any/g, '.map((a: Record<string, unknown>');
  content = content.replace(/\.map\(\(u: any/g, '.map((u: Record<string, unknown>');
  content = content.replace(/\.map\(\(stat: any/g, '.map((stat: Record<string, unknown>');

  // Replace .filter((s: any) etc
  content = content.replace(/\.filter\(\(s: any/g, '.filter((s: Record<string, unknown>');
  content = content.replace(/\.filter\(\(user: any/g, '.filter((user: Record<string, unknown>');
  content = content.replace(/\.filter\(\(a: any/g, '.filter((a: Record<string, unknown>');
  content = content.replace(/\.filter\(\(p: any/g, '.filter((p: Record<string, unknown>');

  // Replace .some((as: any)
  content = content.replace(/\.some\(\(as: any/g, '.some((as: Record<string, unknown>');
  content = content.replace(/\.some\(\(s: any/g, '.some((s: Record<string, unknown>');

  // Replace as any
  content = content.replace(/as any\)/g, "as unknown)");
  content = content.replace(/as any/g, "as unknown");

  // Replace (e: any, e: any) in drag handlers
  content = content.replace(/\(e: any,/g, "(e: React.DragEvent,");

  // Replace .map((item: any, index:) - remove any
  content = content.replace(/\.map\(\(item: unknown,/g, ".map((item: Record<string, unknown>,");

  // Replace (val: any) etc
  content = content.replace(/: any\[/g, ": Record<string, unknown>[]");

  // Replace array type annotations in .map params like (stat: any
  content = content.replace(/\(stat: any,/g, "(stat: Record<string, unknown>,");

  if (content !== originalContent) {
    fs.writeFileSync(fullPath, content);
    // Count remaining any
    const remainingAny = (content.match(/: any\b/g) || []).length + (content.match(/<any>/g) || []).length + (content.match(/as any\b/g) || []).length;
    if (remainingAny > 0) {
      console.log(`Still has ${remainingAny} any in: ${fullPath.replace(process.cwd() + "/", "")}`);
    } else {
      console.log("Cleaned:", fullPath.replace(process.cwd() + "/", ""));
    }
  }
}
