const fs = require('fs');
const content = fs.readFileSync('src/app/admin/artists/add/page.tsx', 'utf8');
const lines = content.split('\n');
let openComments = 0;
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const startIdx = line.indexOf('{/*');
  const endIdx = line.indexOf('*/}');
  if (startIdx >= 0) openComments++;
  if (endIdx >= 0) openComments--;
  if (openComments < 0) {
    console.log('Extra close comment at line ' + (i + 1));
  }
}
console.log('Final open comments: ' + openComments);
