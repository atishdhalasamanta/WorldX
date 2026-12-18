import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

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

const supabase = createClient(url, key);

async function run() {
  console.log('Fetching all artists from Supabase...');
  
  let allArtists = [];
  let page = 0;
  const pageSize = 1000;
  
  while (true) {
    const { data, error } = await supabase
      .from('artists')
      .select('id, name, slug, is_active, photo_url, photo_public_id, banner_url, banner_public_id, cover_image_url, cover_image_public_id')
      .range(page * pageSize, (page + 1) * pageSize - 1);
      
    if (error) {
      console.error('Query error:', error);
      process.exit(1);
    }
    
    if (!data || data.length === 0) break;
    allArtists.push(...data);
    if (data.length < pageSize) break;
    page++;
  }

  console.log(`Total artists fetched: ${allArtists.length}`);

  const activeArtists = allArtists.filter(a => a.is_active === true);
  console.log(`Active artists: ${activeArtists.length}`);
  
  // Audit function
  function isMissing(val) {
    if (val === null || val === undefined) return true;
    if (typeof val !== 'string') return true;
    const trimmed = val.trim();
    return trimmed === '' || trimmed === 'null' || trimmed === 'undefined' || trimmed === 'none' || trimmed === 'n/a';
  }

  const missingPhotoId = activeArtists.filter(a => isMissing(a.photo_public_id));
  const missingBannerId = activeArtists.filter(a => isMissing(a.banner_public_id));
  const missingCoverId = activeArtists.filter(a => isMissing(a.cover_image_public_id));

  const missingPhotoUrl = activeArtists.filter(a => isMissing(a.photo_url));
  const missingBannerUrl = activeArtists.filter(a => isMissing(a.banner_url));
  const missingCoverUrl = activeArtists.filter(a => isMissing(a.cover_image_url));

  console.log('\n--- ACTIVE ARTISTS AUDIT SUMMARY ---');
  console.log(`Total active artists: ${activeArtists.length}`);
  console.log(`Missing photo_public_id: ${missingPhotoId.length}`);
  console.log(`Missing banner_public_id: ${missingBannerId.length}`);
  console.log(`Missing cover_image_public_id: ${missingCoverId.length}`);
  console.log(`Missing photo_url: ${missingPhotoUrl.length}`);
  console.log(`Missing banner_url: ${missingBannerUrl.length}`);
  console.log(`Missing cover_image_url: ${missingCoverUrl.length}`);

  // Save audit details to a json file for further inspection
  const report = {
    total: allArtists.length,
    active: activeArtists.length,
    missingPhotoId: missingPhotoId.map(a => ({ id: a.id, name: a.name, slug: a.slug, photo_url: a.photo_url, photo_public_id: a.photo_public_id })),
    missingBannerId: missingBannerId.map(a => ({ id: a.id, name: a.name, slug: a.slug, banner_url: a.banner_url, banner_public_id: a.banner_public_id })),
    missingCoverId: missingCoverId.map(a => ({ id: a.id, name: a.name, slug: a.slug, cover_image_url: a.cover_image_url, cover_image_public_id: a.cover_image_public_id })),
    missingPhotoUrl: missingPhotoUrl.map(a => ({ id: a.id, name: a.name, slug: a.slug })),
    missingBannerUrl: missingBannerUrl.map(a => ({ id: a.id, name: a.name, slug: a.slug })),
    missingCoverUrl: missingCoverUrl.map(a => ({ id: a.id, name: a.name, slug: a.slug })),
  };

  const outputPath = path.resolve(__dirname, 'artist-audit-current.json');
  fs.writeFileSync(outputPath, JSON.stringify(report, null, 2));
  console.log(`Saved detailed audit to: ${outputPath}`);
}

run();
