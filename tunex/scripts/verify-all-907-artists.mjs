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

const supabase = createClient(url, key);

function isMissing(val) {
  if (val === null || val === undefined) return true;
  if (typeof val !== 'string') return true;
  const trimmed = val.trim();
  return trimmed === '' || trimmed === 'null' || trimmed === 'undefined' || trimmed === 'none' || trimmed === 'n/a';
}

async function verifyHttp(urlStr) {
  if (!urlStr) return { ok: false, status: 0 };
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(urlStr, {
      method: 'HEAD',
      signal: controller.signal,
      headers: {
        'User-Agent': 'TuneXMusicPlatform/1.0 (admin@tunex.com)',
      }
    });
    clearTimeout(timeout);
    return { ok: res.ok, status: res.status, contentType: res.headers.get('content-type') };
  } catch (err) {
    return { ok: false, status: 0, error: err.message };
  }
}

async function run() {
  console.log('=== FULL POST-REPAIR AUDIT OF ALL ACTIVE ARTISTS ===');
  
  let allArtists = [];
  let page = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await supabase
      .from('artists')
      .select('id, name, slug, photo_url, photo_public_id, banner_url, banner_public_id, cover_image_url, cover_image_public_id')
      .eq('is_active', true)
      .range(page * pageSize, (page + 1) * pageSize - 1);

    if (error) {
      console.error('Fetch error:', error);
      process.exit(1);
    }
    if (!data || data.length === 0) break;
    allArtists.push(...data);
    if (data.length < pageSize) break;
    page++;
  }

  console.log(`Auditing ${allArtists.length} active artists...`);

  const missingPhotoId = allArtists.filter(a => isMissing(a.photo_public_id));
  const missingBannerId = allArtists.filter(a => isMissing(a.banner_public_id));
  const missingCoverId = allArtists.filter(a => isMissing(a.cover_image_public_id));

  const missingPhotoUrl = allArtists.filter(a => isMissing(a.photo_url));
  const missingBannerUrl = allArtists.filter(a => isMissing(a.banner_url));
  const missingCoverUrl = allArtists.filter(a => isMissing(a.cover_image_url));

  console.log('\n--- AUDIT RESULTS SUMMARY ---');
  console.log(`Total Active Artists: ${allArtists.length}`);
  console.log(`Missing photo_public_id: ${missingPhotoId.length}`);
  console.log(`Missing banner_public_id: ${missingBannerId.length}`);
  console.log(`Missing cover_image_public_id: ${missingCoverId.length}`);
  console.log(`Missing photo_url: ${missingPhotoUrl.length}`);
  console.log(`Missing banner_url: ${missingBannerUrl.length}`);
  console.log(`Missing cover_image_url: ${missingCoverUrl.length}`);

  // Check key artists
  const keySlugs = ['jasmine-sandlas', 'shashwat-sachdev', 'arijit-singh', 'shreya-ghoshal', 'a-r-rahman'];
  console.log('\n--- VERIFYING KEY ARTISTS ---');
  const keyArtists = allArtists.filter(a => keySlugs.includes(a.slug));
  const keyArtistResults = [];

  for (const a of keyArtists) {
    console.log(`\nVerifying ${a.name} (${a.slug}):`);
    const [pHttp, bHttp, cHttp] = await Promise.all([
      verifyHttp(a.photo_url),
      verifyHttp(a.banner_url),
      verifyHttp(a.cover_image_url),
    ]);

    console.log(`  Photo : [HTTP ${pHttp.status}] id=${a.photo_public_id} url=${a.photo_url}`);
    console.log(`  Banner: [HTTP ${bHttp.status}] id=${a.banner_public_id} url=${a.banner_url}`);
    console.log(`  Cover : [HTTP ${cHttp.status}] id=${a.cover_image_public_id} url=${a.cover_image_url}`);

    keyArtistResults.push({
      artist: a.name,
      slug: a.slug,
      photo: { ok: pHttp.ok, status: pHttp.status, id: a.photo_public_id, url: a.photo_url },
      banner: { ok: bHttp.ok, status: bHttp.status, id: a.banner_public_id, url: a.banner_url },
      cover: { ok: cHttp.ok, status: cHttp.status, id: a.cover_image_public_id, url: a.cover_image_url },
    });
  }

  // Check the 63 repaired artists HTTP availability
  const repairLog = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'repair-execution-results.json'), 'utf8'));
  const repairedIds = new Set(repairLog.map(r => r.id));
  const repairedArtists = allArtists.filter(a => repairedIds.has(a.id));

  console.log(`\nVerifying HTTP loading for all ${repairedArtists.length} repaired artists...`);
  let repairedHttpOk = 0;
  let repairedHttpFail = 0;
  const failureDetails = [];

  for (const a of repairedArtists) {
    const [pHttp, bHttp, cHttp] = await Promise.all([
      verifyHttp(a.photo_url),
      verifyHttp(a.banner_url),
      verifyHttp(a.cover_image_url),
    ]);

    if (pHttp.ok && bHttp.ok && cHttp.ok) {
      repairedHttpOk++;
    } else {
      repairedHttpFail++;
      failureDetails.push({
        artist: a.name,
        slug: a.slug,
        photoHttp: pHttp,
        bannerHttp: bHttp,
        coverHttp: cHttp,
      });
    }
  }

  console.log(`Repaired artists fully accessible (Photo + Banner + Cover all 200 OK): ${repairedHttpOk}/${repairedArtists.length}`);
  if (failureDetails.length > 0) {
    console.log('HTTP failure details:', failureDetails);
  }

  // Cross-artist public ID collision audit
  console.log('\n--- CROSS-ARTIST ASSET INTEGRITY AUDIT ---');
  const publicIdOwnerMap = new Map();
  const crossArtistCollisions = [];

  for (const a of allArtists) {
    const pids = [
      { field: 'photo', pid: a.photo_public_id },
      { field: 'banner', pid: a.banner_public_id },
      { field: 'cover', pid: a.cover_image_public_id }
    ];

    for (const { field, pid } of pids) {
      if (!pid) continue;
      // Normal shared assets across fields of the SAME artist are allowed (e.g. tunex/artists/coldplay/source)
      // But if a pid belongs to artist A and is assigned to artist B, that is a collision!
      if (publicIdOwnerMap.has(pid)) {
        const owner = publicIdOwnerMap.get(pid);
        if (owner.id !== a.id) {
          crossArtistCollisions.push({
            publicId: pid,
            artist1: owner.name + ` (${owner.slug})`,
            artist2: a.name + ` (${a.slug})`,
            field1: owner.field,
            field2: field
          });
        }
      } else {
        publicIdOwnerMap.set(pid, { id: a.id, name: a.name, slug: a.slug, field });
      }
    }
  }

  console.log(`Cross-artist public ID collisions: ${crossArtistCollisions.length}`);
  if (crossArtistCollisions.length > 0) {
    console.log('Collisions found:', crossArtistCollisions);
  } else {
    console.log('Zero cross-artist public ID collisions found! All public IDs belong correctly to their respective artists.');
  }

  // Output full verification report
  const finalAuditReport = {
    totalActiveArtists: allArtists.length,
    missingPhotoId: missingPhotoId.length,
    missingBannerId: missingBannerId.length,
    missingCoverId: missingCoverId.length,
    missingPhotoUrl: missingPhotoUrl.length,
    missingBannerUrl: missingBannerUrl.length,
    missingCoverUrl: missingCoverUrl.length,
    repairedArtistsCount: repairedArtists.length,
    repairedArtistsHttpAllOk: repairedHttpOk,
    repairedArtistsHttpFail: repairedHttpFail,
    crossArtistCollisionsCount: crossArtistCollisions.length,
    keyArtists: keyArtistResults,
  };

  fs.writeFileSync(
    path.resolve(__dirname, 'post-repair-verification-report.json'),
    JSON.stringify(finalAuditReport, null, 2)
  );

  console.log('\nVerification report written to post-repair-verification-report.json');
}

run();
