import fs from 'fs';
const report = JSON.parse(fs.readFileSync('tunex/scripts/db_artists_dump.json', 'utf8'));
const excluded = ['King', 'Tony Kakkar', 'MC Stan', 'DIVINE', 'Emiway Bantai'].map(s => s.toLowerCase());
const inScope = report.filter(a => !excluded.includes(a.name?.trim().toLowerCase()));
const fields = ['instagram_url', 'youtube_url', 'facebook_url', 'twitter_url', 'website_url'];
const missing = inScope.filter(a => fields.some(f => !a[f] || a[f].trim() === ''));
console.log('Total in-scope artists missing at least one field:', missing.length);
missing.forEach((a, i) => {
  const mf = fields.filter(f => !a[f] || a[f].trim() === '');
  console.log(`${i+1}. ${a.name} (ID: ${a.id}) -> Missing: ${mf.join(', ')}`);
});
