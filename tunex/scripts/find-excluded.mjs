import fs from 'fs';

const artists = JSON.parse(fs.readFileSync('tunex/scripts/db_artists_dump.json', 'utf8'));

// Check for any artists containing excluded names
const checkNames = ['king', 'tony', 'stan', 'divine', 'emiway'];
console.log('Search matches for excluded keywords:');
artists.forEach(a => {
  const n = a.name.toLowerCase();
  for (const c of checkNames) {
    if (n.includes(c)) {
      console.log(`- "${a.name}" (ID: ${a.id}) matches keyword "${c}"`);
    }
  }
});
