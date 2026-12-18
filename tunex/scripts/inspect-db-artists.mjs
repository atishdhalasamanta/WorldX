import fs from 'fs';
import path from 'path';

const envPath = path.resolve('tunex/.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const url = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const key = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim();

async function checkArtists() {
  let all = [];
  let page = 0;
  const limit = 1000;
  while (true) {
    const res = await fetch(`${url}/rest/v1/artists?select=id,name,is_active,instagram_url,youtube_url,facebook_url,twitter_url,website_url,social_links&offset=${page * limit}&limit=${limit}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }
    });
    const data = await res.json();
    if (!data || data.length === 0) break;
    all = all.concat(data);
    if (data.length < limit) break;
    page++;
  }
  console.log('Total artists in DB:', all.length);
  const active = all.filter(a => a.is_active !== false);
  console.log('Active artists:', active.length);
  const excluded = ['King', 'Tony Kakkar', 'MC Stan', 'DIVINE', 'Emiway Bantai'];
  const excludedInDb = all.filter(a => excluded.map(e => e.toLowerCase()).includes(a.name?.trim().toLowerCase()));
  console.log('Excluded artists found:', excludedInDb.map(a => `${a.name} (${a.id})`));
  
  // Count filled vs missing
  const fields = ['instagram_url', 'youtube_url', 'facebook_url', 'twitter_url', 'website_url'];
  const missingCounts = { instagram_url: 0, youtube_url: 0, facebook_url: 0, twitter_url: 0, website_url: 0 };
  const scopeArtists = active.filter(a => !excluded.map(e => e.toLowerCase()).includes(a.name?.trim().toLowerCase()));
  console.log('Active artists in scope (excluding 5):', scopeArtists.length);

  for (const a of scopeArtists) {
    for (const f of fields) {
      if (!a[f] || a[f].trim() === '') missingCounts[f]++;
    }
  }
  console.log('Missing counts across in-scope active artists:', missingCounts);
  fs.writeFileSync('tunex/scripts/db_artists_dump.json', JSON.stringify(all, null, 2));
  console.log('Wrote db_artists_dump.json');
}

checkArtists().catch(console.error);
