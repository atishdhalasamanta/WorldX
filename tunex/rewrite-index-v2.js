const fs = require('fs');
const path = require('path');

const indexPath = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/index.ts';
const actionsDir = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions';

let content = fs.readFileSync(indexPath, 'utf8');
const lines = content.split('\n');

// Find the line with "// ==============================\n// USERS"
const usersHeaderIdx = lines.findIndex(l => l === '// ==============================' && lines[lines.indexOf(l) + 1] === '// USERS');
if (usersHeaderIdx === -1) {
  console.error('Could not find USERS header');
  process.exit(1);
}

// Keep everything up to and including the USERS header
const headerSection = lines.slice(0, usersHeaderIdx + 2).join('\n');

// Generate new imports and wrappers from all action files
const files = fs.readdirSync(actionsDir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

const seenFns = new Set();
let newImports = '\n';
let newWrappers = '';

files.forEach(file => {
  const filePath = path.join(actionsDir, file);
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const fns = [...fileContent.matchAll(/^export async function (\w+)\(/gm)].map(m => m[1]);
  
  const moduleName = file.replace('.ts', '');
  
  fns.forEach(fn => {
    if (seenFns.has(fn)) return;
    seenFns.add(fn);
    
    newImports += `import { ${fn} as ${fn}_impl } from './${moduleName}';\n`;
    newWrappers += `export async function ${fn}(...args: Parameters<typeof ${fn}_impl>) {\n`;
    newWrappers += `  return ${fn}_impl(...args);\n`;
    newWrappers += `}\n\n`;
  });
});

// Build the new content
const newContent = headerSection + newImports + '\n' + newWrappers;

fs.writeFileSync(indexPath, newContent);
console.log('Successfully rewrote index.ts');
console.log('Total wrapper functions:', (newWrappers.match(/export async function/g) || []).length);
