const fs = require('fs');
const content = fs.readFileSync('src/app/admin/artists/add/page.tsx', 'utf8');
const lines = content.split('\n');
let openTags = 0;
let selfClosing = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  for (let j = 0; j < line.length; j++) {
    const char = line[j];
    if (char === '<' && line[j+1] && line[j+1] !== '!' && line[j+1] !== '?' && line[j+1] !== '/') {
      if (line.substring(j, j+4) === '<br ' || line.substring(j, j+4) === '<br>') continue;
      if (line.substring(j, j+3) === '<hr') continue;
      if (line.substring(j, j+3) === '<img') {
        selfClosing++;
        continue;
      }
      if (line.substring(j, j+3) === '<input') {
        selfClosing++;
        continue;
      }
      openTags++;
    }
    if (char === '/' && line[j+1] === '>') {
      selfClosing++;
      openTags--;
      j++;
    }
    if (char === '>') {
      if (line.substring(j-1, j+1) === '/>') continue;
      if (line.substring(j-3, j) === '</') continue;
      openTags--;
    }
  }
}
console.log('Open tags: ' + openTags + ', Self-closing: ' + selfClosing);
