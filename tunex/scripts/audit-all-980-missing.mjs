import fs from 'fs';

const allArtists = JSON.parse(fs.readFileSync('tunex/scripts/all_980_artists.json', 'utf8'));

console.log(`Analyzing all ${allArtists.length} artists...`);

const socialFields = ['instagram_url', 'facebook_url', 'twitter_url', 'youtube_url', 'website_url', 'threads_url'];

const fieldMissingCounts = {
  instagram_url: 0,
  facebook_url: 0,
  twitter_url: 0,
  youtube_url: 0,
  website_url: 0,
  threads_url: 0
};

const artistsWithMissing = [];

for (const a of allArtists) {
  const missing = [];
  for (const f of socialFields) {
    const val = a[f];
    if (val === null || val === undefined || val === '') {
      missing.push(f.replace('_url', ''));
      fieldMissingCounts[f]++;
    }
  }
  if (missing.length > 0) {
    artistsWithMissing.push({
      id: a.id,
      name: a.name,
      slug: a.slug,
      missing
    });
  }
}

console.log('=== OVERALL MISSING FIELD COUNTS ACROSS ALL 980 ARTISTS ===');
console.table(fieldMissingCounts);

console.log(`Total artists with at least one missing social field: ${artistsWithMissing.length}`);
console.log('Artists:');
for (const a of artistsWithMissing) {
  console.log(`- ${a.name.padEnd(25)}: [${a.missing.join(', ')}]`);
}
