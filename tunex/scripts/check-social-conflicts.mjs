import fs from 'fs';

const dump = JSON.parse(fs.readFileSync('tunex/scripts/db_artists_dump.json', 'utf8'));

// Check candidate social links against existing dump
const existingLinks = new Map();
for (const a of dump) {
  for (const f of ['instagram_url', 'youtube_url', 'facebook_url', 'twitter_url', 'website_url']) {
    if (a[f]) {
      const norm = a[f].trim().toLowerCase().replace(/\/+$/, '');
      if (!existingLinks.has(norm)) {
        existingLinks.set(norm, { id: a.id, name: a.name, field: f });
      }
    }
  }
}

console.log('Indexed', existingLinks.size, 'existing links.');
