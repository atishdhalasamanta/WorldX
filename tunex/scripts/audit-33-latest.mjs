import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const target33 = JSON.parse(fs.readFileSync('tunex/scripts/target_33_current.json', 'utf8'));
const idsQuery = target33.map(t => `id.eq.${t.id}`).join(',');

const res = await fetch(`${supabaseUrl}/rest/v1/artists?or=(${idsQuery})&select=id,name,slug,photo_url,banner_url,cover_image_url,bio,country,genres,instagram_url,facebook_url,twitter_url,youtube_url,website_url,threads_url,social_links`, {
  headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
});

const rows = await res.json();
console.log(`Fetched ${rows.length} artists from Supabase.`);
fs.writeFileSync('tunex/scripts/current_33_state_turn3.json', JSON.stringify(rows, null, 2));

const missingSummary = {};
const fields = ['photo_url', 'banner_url', 'cover_image_url', 'bio', 'country', 'genres', 'instagram_url', 'facebook_url', 'twitter_url', 'youtube_url', 'website_url', 'threads_url'];

for (const a of rows) {
  const missing = [];
  for (const f of fields) {
    const val = a[f];
    if (val === null || val === undefined || val === '' || (Array.isArray(val) && val.length === 0)) {
      missing.push(f);
    }
  }
  missingSummary[a.name] = missing;
}

console.log('--- MISSING SUMMARY ---');
for (const [name, missing] of Object.entries(missingSummary)) {
  console.log(`${name.padEnd(25)}: ${missing.length} missing -> [${missing.join(', ')}]`);
}
