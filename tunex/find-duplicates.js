const fs = require('fs');
const path = require('path');

const actionsDir = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions';
const files = fs.readdirSync(actionsDir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

const fnMap = {};

files.forEach(file => {
  const filePath = path.join(actionsDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  const fns = [...content.matchAll(/^export async function (\w+)\(/gm)].map(m => m[1]);
  
  const moduleName = file.replace('.ts', '');
  
  fns.forEach(fn => {
    if (!fnMap[fn]) {
      fnMap[fn] = [];
    }
    fnMap[fn].push(moduleName);
  });
});

const duplicates = Object.entries(fnMap).filter(([fn, modules]) => modules.length > 1);
console.log('Duplicate function names:', duplicates.length);
duplicates.forEach(([fn, modules]) => {
  console.log(`  ${fn}: ${modules.join(', ')}`);
});
