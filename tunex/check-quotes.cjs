const fs = require('fs');
const code = fs.readFileSync('src/app/admin/artists/add/page.tsx', 'utf8');
let inStr = false;
let strChar = '';
let line = 1;
for (let i = 0; i < code.length; i++) {
  const ch = code[i];
  if (inStr) {
    if (ch === strChar && code[i-1] !== '\\') {
      inStr = false;
    }
  } else {
    if (ch === '"' || ch === "'") {
      inStr = true;
      strChar = ch;
    } else if (ch === '`') {
      const end = code.indexOf('`', i+1);
      if (end === -1) {
        console.log('Unclosed template literal at line', line);
        process.exit(1);
      }
      i = end;
    }
  }
  if (ch === '\n') line++;
}
if (!inStr) console.log('All quotes closed');
else console.log('Unclosed quote starting at line', line);
