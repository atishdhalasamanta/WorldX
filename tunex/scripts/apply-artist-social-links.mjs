import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, '../.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');

const url = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const key = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim();

if (!url || !key) {
  console.error('Supabase URL or Service Role Key missing in .env.local');
  process.exit(1);
}

const dataPath = 'C:/Users/atish/.gemini/antigravity/scratch/all_563_resolved.json';
const artists = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

console.log(`Ready to update ${artists.length} artists in live Supabase...`);

const fieldColMap = {
  instagram_url: 'instagram',
  threads_url: 'threads',
  facebook_url: 'facebook',
  twitter_url: 'x',
  youtube_url: 'youtube',
  website_url: 'website'
};

async function updateArtist(artist) {
  const patchBody = { ...artist.updates, updated_at: new Date().toISOString() };
  
  // Merge social_links
  const newSocials = {};
  for (const [col, val] of Object.entries(artist.updates)) {
    if (val) {
      const jsonKey = fieldColMap[col] || col;
      newSocials[jsonKey] = val;
    }
  }

  const existingSocials = artist.existing?.social_links || {};
  patchBody.social_links = { ...existingSocials, ...newSocials };

  const res = await fetch(`${url}/rest/v1/artists?id=eq.${artist.id}`, {
    method: 'PATCH',
    headers: {
      'apikey': key,
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal'
    },
    body: JSON.stringify(patchBody)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to update ${artist.name} (${artist.id}): ${errText}`);
  }
}

async function run() {
  const batchSize = 10;
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < artists.length; i += batchSize) {
    const batch = artists.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (a) => {
        try {
          await updateArtist(a);
          successCount++;
        } catch (err) {
          console.error(err.message);
          failCount++;
        }
      })
    );
    process.stdout.write(`\rProgress: ${Math.min(i + batchSize, artists.length)}/${artists.length} (Success: ${successCount}, Fail: ${failCount})`);
  }

  console.log(`\nDone! Successfully updated ${successCount} artists. (Failed: ${failCount})`);
}

run();
