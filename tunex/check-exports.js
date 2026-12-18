const fs = require('fs');
const path = require('path');

const indexPath = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/index.ts';
const srcDir = 'C:/Users/atish/Desktop/WorldX/tunex/src';

// Get all exports from index.ts
const indexContent = fs.readFileSync(indexPath, 'utf8');
const indexExports = [...indexContent.matchAll(/^export async function (\w+)\(/gm)].map(m => m[1]);

console.log('index.ts exports:', indexExports.length);
console.log('');

// Find all imports from admin/actions
const files = [];
function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
      walk(full);
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      files.push(full);
    }
  }
}
walk(srcDir);

const neededExports = new Set();
const importPattern = /from\s+['"]\.{1,3}\/actions['"]/g;

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const relative = path.relative(srcDir, file);
  
  // Match imports from actions
  const lines = content.split('\n');
  for (const line of lines) {
    const match = line.match(/import\s+\{([^}]+)\}\s+from\s+['"](\.{1,3}\/actions)['"]/);
    if (match) {
      const imports = match[1].split(',').map(s => {
        const parts = s.trim().split(/\s+as\s+/);
        return parts[0].trim();
      }).filter(s => s && !s.startsWith('type '));
      
      imports.forEach(imp => {
        if (!imp.includes('type')) {
          neededExports.add(imp.replace('type ', '').trim());
        }
      });
    }
  }
}

console.log('Needed exports from index.ts:', [...neededExports].sort());
console.log('');

const missing = [...neededExports].filter(e => !indexExports.includes(e));
console.log('MISSING exports:', missing.length);
console.log(missing.sort());
