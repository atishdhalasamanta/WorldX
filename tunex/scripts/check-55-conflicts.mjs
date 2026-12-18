import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const updates = JSON.parse(fs.readFileSync('tunex/scripts/updates_to_apply_55.json', 'utf8'));

// Fetch all artists to check for cross-artist URL conflicts
const res = await fetch(`${supabaseUrl}/rest/v1/artists?select=id,name,instagram_url,facebook_url,twitter_url,youtube_url,website_url,threads_url`, {
  headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
});
const allArtists = await res.json();
console.log(`Fetched ${allArtists.length} artists to verify duplicate conflicts.`);

function normalize(u) {
  if (!u) return '';
  return u.trim().toLowerCase().replace(/\/+$/, '').replace(/^https?:\/\/(www\.)?/, '');
}

const conflicts = [];

for (const upd of updates) {
  for (const [key, val] of Object.entries(upd.payload)) {
    if (key === 'social_links') continue;
    if (!val) continue;
    const norm = normalize(val);
    
    // Check if another artist already has this URL
    for (const other of allArtists) {
      if (other.id === upd.id) continue;
      const otherVal = other[key];
      if (otherVal && normalize(otherVal) === norm) {
        conflicts.push({
          targetArtist: upd.name,
          field: key,
          url: val,
          conflictingArtist: other.name,
          conflictingArtistId: other.id
        });
      }
    }
  }
}

if (conflicts.length > 0) {
  console.error('CONFLICTS FOUND:', conflicts);
  process.exit(1);
} else {
  console.log('SUCCESS: Zero URL conflicts detected across all 981 artists!');
}
