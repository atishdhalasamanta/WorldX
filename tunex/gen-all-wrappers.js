const fs = require('fs');
const path = require('path');

const actionsDir = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions';
const files = fs.readdirSync(actionsDir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

let imports = '';
let wrappers = '';

files.forEach(file => {
  const filePath = path.join(actionsDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  const fns = [...content.matchAll(/^export async function (\w+)\(/gm)].map(m => m[1]);
  
  const moduleName = file.replace('.ts', '');
  
  fns.forEach(fn => {
    imports += `import { ${fn} as ${fn}_impl } from './${moduleName}';\n`;
    wrappers += `export async function ${fn}(...args: Parameters<typeof ${fn}_impl>) {\n`;
    wrappers += `  return ${fn}_impl(...args);\n`;
    wrappers += `}\n\n`;
  });
});

const output = imports + '\n' + wrappers;
fs.writeFileSync('C:/Users/atish/Desktop/WorldX/tunex/all-wrappers.txt', output);
console.log('Generated wrappers for', files.length, 'files');
console.log('Total functions:', (output.match(/export async function/g) || []).length);
