const fs = require('fs');
const path = require('path');

const srcDir = 'C:/Users/atish/Desktop/WorldX/tunex/src';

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

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');
  for (const line of lines) {
    const match = line.match(/import\s+\{([^}]+)\}\s+from\s+['"]((?:\.{1,2}\/)+actions(?:\.\.)?)['"]/);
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
