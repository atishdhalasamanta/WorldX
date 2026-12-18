import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const target55 = JSON.parse(fs.readFileSync('tunex/scripts/target_55_current.json', 'utf8'));
const idsQuery = target55.map(t => `id.eq.${t.id}`).join(',');

const res = await fetch(`${supabaseUrl}/rest/v1/artists?or=(${idsQuery})&select=id,name,slug,photo_url,banner_url,cover_image_url,bio,country,genres,instagram_url,facebook_url,twitter_url,youtube_url,website_url,threads_url,social_links`, {
  headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
});

const rows = await res.json();
console.log(`Successfully re-fetched ${rows.length} artists from Supabase.\n`);

fs.writeFileSync('tunex/scripts/post_update_55_state.json', JSON.stringify(rows, null, 2));

const fields = ['photo_url', 'banner_url', 'cover_image_url', 'bio', 'country', 'genres', 'instagram_url', 'facebook_url', 'twitter_url', 'youtube_url', 'website_url', 'threads_url'];

const fieldMissingCounts = {};
for (const f of fields) fieldMissingCounts[f] = 0;

const summary = [];

for (const a of rows) {
  const missing = [];
  for (const f of fields) {
    const val = a[f];
    if (val === null || val === undefined || val === '' || (Array.isArray(val) && val.length === 0)) {
      missing.push(f);
      fieldMissingCounts[f]++;
    }
  }
  summary.push({
    name: a.name,
    id: a.id,
    missingCount: missing.length,
    missingFields: missing
  });
}

console.log('=== FIELD-WISE MISSING TOTALS AFTER VERIFIED UPDATES ===');
console.table(fieldMissingCounts);

console.log('\n=== ARTIST SUMMARY ===');
for (const s of summary) {
  if (s.missingCount === 0) {
    console.log(`[COMPLETE] ${s.name.padEnd(25)}: All 12 fields populated!`);
  } else {
    console.log(`[VERIFIED] ${s.name.padEnd(25)}: ${s.missingCount} blank -> [${s.missingFields.join(', ')}]`);
  }
}

// Check for cross-artist duplicates among all returned artists
const allUrls = new Map();
const duplicates = [];

for (const a of rows) {
  for (const f of fields) {
    if (!f.includes('url')) continue;
    const url = a[f];
    if (url) {
      const norm = url.trim().toLowerCase().replace(/\/+$/, '');
      if (allUrls.has(norm)) {
        duplicates.push({ url, artist1: allUrls.get(norm), artist2: `${a.name} (${f})` });
      } else {
        allUrls.set(norm, `${a.name} (${f})`);
      }
    }
  }
}

console.log('\n=== DUPLICATE URL CHECK ===');
if (duplicates.length === 0) {
  console.log('Zero duplicate URLs found among target artists!');
} else {
  console.error('Duplicates detected:', duplicates);
}
