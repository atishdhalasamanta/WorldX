import fs from 'fs';

const dump = JSON.parse(fs.readFileSync('tunex/scripts/db_artists_dump.json', 'utf8'));
const target33 = JSON.parse(fs.readFileSync('tunex/scripts/target_33_current.json', 'utf8'));
const targetIds = new Set(target33.map(t => t.id));

// Index all existing links from non-target artists
const existingLinks = new Map();
for (const a of dump) {
  if (targetIds.has(a.id)) continue;
  for (const f of ['instagram_url', 'youtube_url', 'facebook_url', 'twitter_url', 'website_url']) {
    if (a[f]) {
      const norm = a[f].trim().toLowerCase().replace(/\/+$/, '');
      existingLinks.set(norm, { id: a.id, name: a.name, field: f });
    }
  }
}

// Candidates to add
const additions = [
  { name: 'Dave', field: 'facebook_url', url: 'https://www.facebook.com/santandave1' },
  { name: 'Ronkini Gupta', field: 'twitter_url', url: 'https://twitter.com/ronkinigupta' },
  { name: 'Sujatha Mohan', field: 'twitter_url', url: 'https://twitter.com/sujathamohan' },
  { name: 'Noor Chahal', field: 'website_url', url: 'https://linktr.ee/noorchahal_' },
  { name: 'Faheem Abdullah', field: 'website_url', url: 'https://id-id.app/faheem-abdullah' }
];

let conflicts = 0;
for (const item of additions) {
  const norm = item.url.trim().toLowerCase().replace(/\/+$/, '');
  if (existingLinks.has(norm)) {
    const c = existingLinks.get(norm);
    console.error(`CONFLICT: ${item.name} (${item.field}: ${item.url}) matches existing ${c.name} (${c.id})`);
    conflicts++;
  }
}

console.log(`Additions checked: ${additions.length}, Conflicts found: ${conflicts}`);
