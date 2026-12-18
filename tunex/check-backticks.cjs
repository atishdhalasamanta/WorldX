const fs = require('fs');
const content = fs.readFileSync('src/app/admin/artists/add/page.tsx', 'utf8');
const backticks = (content.match(/`/g) || []).length;
console.log('Backticks: ' + backticks);
const templateStart = (content.match(/\$\{/g) || []).length;
const templateEnd = (content.match(/\}/g) || []).length;
console.log('Template expressions start: ' + templateStart);
console.log('Template expressions end: ' + templateEnd);
