import fs from 'fs';

const dataset = JSON.parse(fs.readFileSync('tunex/scripts/validated_33_dataset.json', 'utf8'));
const dump = JSON.parse(fs.readFileSync('tunex/scripts/db_artists_dump.json', 'utf8'));

// 1. Check excluded artists
const excluded = ['King', 'Tony Kakkar', 'MC Stan', 'DIVINE', 'Emiway Bantai'];
for (const ex of excluded) {
  if (dataset.some(d => d.name.toLowerCase() === ex.toLowerCase())) {
    throw new Error(`CRITICAL: Excluded artist ${ex} is present in dataset!`);
  }
}
console.log('Passed check: No excluded artists in dataset.');

// 2. Check image uniqueness within and across artists
const allImageUrls = new Set();
let duplicatesFound = 0;

for (const a of dataset) {
  if (a.name === 'Tanya Kakkar') continue;
  const imgs = [a.source_images.photo, a.source_images.banner, a.source_images.cover];
  if (new Set(imgs).size !== 3) {
    console.error(`ERROR: ${a.name} does not have 3 distinct images:`, imgs);
    duplicatesFound++;
  }
  for (const img of imgs) {
    if (allImageUrls.has(img)) {
      console.error(`ERROR: Duplicate image across artists: ${img} in ${a.name}`);
      duplicatesFound++;
    }
    allImageUrls.add(img);
  }
}
console.log(`Image uniqueness check: Total unique images = ${allImageUrls.size}, Duplicates = ${duplicatesFound}`);

// 3. Check social link uniqueness against existing database
const existingLinks = new Map();
for (const a of dump) {
  // If artist is one of the 33, skip checking against itself
  if (dataset.some(d => d.id === a.id)) continue;
  for (const f of ['instagram_url', 'youtube_url', 'facebook_url', 'twitter_url', 'website_url']) {
    if (a[f]) {
      const norm = a[f].trim().toLowerCase().replace(/\/+$/, '');
      if (!existingLinks.has(norm)) {
        existingLinks.set(norm, { id: a.id, name: a.name, field: f });
      }
    }
  }
}

let socialConflicts = 0;
for (const a of dataset) {
  for (const f of ['instagram_url', 'youtube_url', 'facebook_url', 'twitter_url', 'website_url']) {
    if (a[f]) {
      const norm = a[f].trim().toLowerCase().replace(/\/+$/, '');
      if (existingLinks.has(norm)) {
        const conflict = existingLinks.get(norm);
        console.error(`CONFLICT: ${a.name}.${f} (${norm}) is already used by existing artist ${conflict.name} (${conflict.id})`);
        socialConflicts++;
      }
    }
  }
}
console.log(`Social URL conflict check against DB: Conflicts = ${socialConflicts}`);

// 4. Test fetch on all 96 image URLs
console.log('Testing HTTP reachability for all 96 candidate images...');
const failedImages = [];
for (const a of dataset) {
  if (a.name === 'Tanya Kakkar') continue;
  for (const [type, url] of Object.entries(a.source_images)) {
    try {
      const res = await fetch(url, {
        method: 'HEAD',
        headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
      });
      if (!res.ok) {
        // Retry with GET if HEAD is not supported
        const getRes = await fetch(url, {
          headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
        });
        if (!getRes.ok) {
          failedImages.push({ artist: a.name, type, url, status: getRes.status });
        }
      }
    } catch (e) {
      failedImages.push({ artist: a.name, type, url, error: e.message });
    }
  }
}

if (failedImages.length > 0) {
  console.error('Failed image URLs:', failedImages);
} else {
  console.log('All 96 candidate image URLs are 100% reachable with HTTP 200/OK!');
}
