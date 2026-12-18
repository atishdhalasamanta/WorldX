/**
 * Bulk color replacement script for TuneX Cosmic Nebula theme.
 * Replaces all golden/rose/red/pink/fuchsia color references with
 * modern violet/cyan/indigo/purple/orange palette.
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

const INCLUDE_EXTS = [".ts", ".tsx", ".css", ".js", ".jsx"];

// ── Tailwind color-family replacements ─────────────────────────
const REPLACEMENTS = [
  // Rose family → Violet
  { re: /\brose-(\d+)/g, to: "violet-$1" },
  // Red family → Cyan
  { re: /\bred-(\d+)/g, to: "cyan-$1" },
  // Pink family → Indigo
  { re: /\bpink-(\d+)/g, to: "indigo-$1" },
  // Fuchsia family → Purple
  { re: /\bfuchsia-(\d+)/g, to: "purple-$1" },
  // Amber family (golden) → Orange
  { re: /\bamber-(\d+)/g, to: "orange-$1" },
  // Gold family → Sky
  { re: /\bgold-(\d+)/g, to: "sky-$1" },
  // Yellow family → Lime
  { re: /\byellow-(\d+)/g, to: "lime-$1" },

  // ── Hex color values ──────────────────────────────────────────
  { re: /#ec4899/g, to: "#7c3aed" },
  { re: /#f43f5e/g, to: "#7c3aed" },
  { re: /#fb7185/g, to: "#a78bfa" },
  { re: /#fecaca/g, to: "#ddd6fe" },
  { re: /#fbcfe8/g, to: "#e0e0ff" },
  { re: /#f871ab/g, to: "#a78bfa" },
  { re: /#db2777/g, to: "#7c3aed" },
  { re: /#be185d/g, to: "#7c3aed" },
  { re: /#9d1842/g, to: "#7c3aed" },
  { re: /#831843/g, to: "#6d28d9" },

  { re: /#dc2626/g, to: "#0ea5e9" },
  { re: /#ef4444/g, to: "#0ea5e9" },
  { re: /#e11d48/g, to: "#0ea5e9" },
  { re: /#fca5a5/g, to: "#7dd3fc" },
  { re: /#fec7ce/g, to: "#bfdbfe" },
  { re: /#f87174/g, to: "#38bdf8" },
  { re: /#991b1b/g, to: "#0e7490" },
  { re: /#7f1d1d/g, to: "#0c4a5c" },
  { re: /#450a0a/g, to: "#082f49" },

  { re: /#f59e0b/g, to: "#f97316" },
  { re: /#d97706/g, to: "#ea580c" },
  { re: /#fbbf24/g, to: "#fb9206" },
  { re: /#fcd34d/g, to: "#fdba74" },
  { re: /#fef08a/g, to: "#ffecb3" },
  { re: /#fed7aa/g, to: "#ffccbc" },

  { re: /#eab308/g, to: "#d97706" },
  { re: /#facc15/g, to: "#fb9206" },

  { re: /#ca8a04/g, to: "#d97706" },

  // Rose-tinted rgba values
  { re: /rgba\(225,\s*29,\s*72/g, to: "rgba(124, 56, 237" },
  { re: /rgba\(190,\s*24,\s*93/g, to: "rgba(124, 56, 237" },
  { re: /rgba\(244,\s*63,\s*94/g, to: "rgba(124, 56, 237" },
  { re: /rgba\(236,\s*72,\s*153/g, to: "rgba(124, 56, 237" },
  { re: /rgba\(239,\s*68,\s*68/g, to: "rgba(14, 165, 233" },
  { re: /rgba\(232,\s*94,\s*112/g, to: "rgba(124, 56, 237" },

  // Dark rose/red background hexes
  { re: /#100208/g, to: "#0a0214" },
  { re: /#16050c/g, to: "#0f021a" },
  { re: /#1a0610/g, to: "#0f021a" },
  { re: /#050305/g, to: "#02030a" },
  { re: /#1f0c0f/g, to: "#140a20" },
  { re: /#131318/g, to: "#0d1117" },
  { re: /#1a0a1e/g, to: "#0a021a" },
  { re: /#0c020a/g, to: "#02010a" },
];

const SKIP_DIRS = ["node_modules", ".next", "dist", ".git", "public", "scripts"];

function walk(dir) {
  let results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (SKIP_DIRS.includes(entry.name)) continue;
    try {
      if (entry.isDirectory()) {
        results = results.concat(walk(full));
      } else if (INCLUDE_EXTS.includes(path.extname(entry.name))) {
        results.push(full);
      }
    } catch { /* ignore permission errors */ }
  }
  return results;
}

let changedFiles = 0;
let totalMatches = 0;

const files = walk(ROOT);

for (const file of files) {
  let content = fs.readFileSync(file, "utf8");
  let matches = 0;

  for (const { re, to } of REPLACEMENTS) {
    let m;
    while ((m = re.exec(content)) !== null) {
      matches++;
    }
    content = content.replace(re, to);
  }

  if (matches > 0) {
    fs.writeFileSync(file, content, "utf8");
    changedFiles++;
    totalMatches += matches;
    console.log(`  ${file.replace(ROOT + path.sep, "")} — ${matches} replacements`);
  }
}

console.log(`\nDone. ${changedFiles} files modified, ${totalMatches} total replacements.`);
