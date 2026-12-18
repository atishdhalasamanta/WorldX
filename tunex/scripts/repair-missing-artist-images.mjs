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
const cloudName = envContent.match(/NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim() || envContent.match(/CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim();
const uploadPreset = envContent.match(/NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=(.*)/)?.[1]?.trim();

if (!url || !key || !cloudName || !uploadPreset) {
  console.error('Missing configuration in .env.local');
  process.exit(1);
}

const supabase = createClient(url, key);

function isMissing(val) {
  if (val === null || val === undefined) return true;
  if (typeof val !== 'string') return true;
  const trimmed = val.trim();
  return trimmed === '' || trimmed === 'null' || trimmed === 'undefined' || trimmed === 'none' || trimmed === 'n/a';
}

async function downloadImage(urlStr) {
  const headers = {
    'User-Agent': 'TuneXMusicPlatform/1.0 (admin@tunex.com; https://tunex.com)',
    'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
  };

  const res = await fetch(urlStr, { headers });
  if (!res.ok) {
    throw new Error(`Failed to download ${urlStr}: ${res.status} ${res.statusText}`);
  }
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  const arrayBuf = await res.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuf),
    mimeType: contentType,
  };
}

async function uploadToCloudinary({ buffer, folder, mimeType }) {
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
  const fd = new FormData();
  fd.append('file', blob, 'image.jpg');
  fd.append('upload_preset', uploadPreset);
  if (folder) fd.append('folder', folder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: fd,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.secure_url || !data?.public_id) {
    throw new Error(`Cloudinary upload failed: ${data?.error?.message || res.status}`);
  }

  return {
    publicId: data.public_id,
    secureUrl: data.secure_url,
    format: data.format,
    bytes: data.bytes,
  };
}

async function verifyUrl(urlStr) {
  try {
    const res = await fetch(urlStr, { method: 'HEAD' });
    return res.status === 200;
  } catch {
    return false;
  }
}

async function run() {
  console.log('=== STARTING TUNEX ARTIST IMAGES & METADATA REPAIR ===');

  // Step 1: Fetch all active artists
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
      console.error('Failed to fetch artists:', error);
      process.exit(1);
    }
    if (!data || data.length === 0) break;
    allArtists.push(...data);
    if (data.length < pageSize) break;
    page++;
  }

  console.log(`Fetched ${allArtists.length} active artists from Supabase.`);

  const missingPhoto = allArtists.filter(a => isMissing(a.photo_public_id));
  const missingBanner = allArtists.filter(a => isMissing(a.banner_public_id));
  const missingCover = allArtists.filter(a => isMissing(a.cover_image_public_id));

  console.log(`Current missing counts:`);
  console.log(`  photo_public_id: ${missingPhoto.length}`);
  console.log(`  banner_public_id: ${missingBanner.length}`);
  console.log(`  cover_image_public_id: ${missingCover.length}`);

  const artistsToUpdate = new Map();

  function getArtistPatch(a) {
    if (!artistsToUpdate.has(a.id)) {
      artistsToUpdate.set(a.id, {
        id: a.id,
        name: a.name,
        slug: a.slug,
        updates: {},
        auditNotes: [],
      });
    }
    return artistsToUpdate.get(a.id);
  }

  // --- Step 2: Handle Sukhwinder Singh & Pritam (profile already in Cloudinary) ---
  for (const a of missingPhoto) {
    if (a.slug === 'sukhwinder-singh' || a.slug === 'pritam') {
      const patch = getArtistPatch(a);
      const profilePublicId = `tunex/artists/${a.slug}/profile`;
      const profileUrl = `https://res.cloudinary.com/${cloudName}/image/upload/v1792177857/tunex/artists/${a.slug}/profile.jpg`;
      patch.updates.photo_public_id = profilePublicId;
      patch.updates.photo_url = profileUrl;
      patch.auditNotes.push(`Linked photo_public_id to verified existing Cloudinary profile: ${profilePublicId}`);
      console.log(`[EXISTING CLD PROFILE] ${a.name} (${a.slug}) -> ${profilePublicId}`);
    }
  }

  // --- Step 3: Handle 32 artists with existing source in Cloudinary ---
  for (const a of missingPhoto) {
    const patch = getArtistPatch(a);
    if (patch.updates.photo_public_id) continue; // already handled

    const expectedSource = `tunex/artists/${a.slug}/source`;
    // If banner or cover already uses this source, and asset exists:
    if (a.banner_public_id === expectedSource || a.cover_image_public_id === expectedSource) {
      patch.updates.photo_public_id = expectedSource;
      patch.auditNotes.push(`Recovered photo_public_id matching existing Cloudinary asset: ${expectedSource}`);
      console.log(`[EXISTING CLD SOURCE] ${a.name} (${a.slug}) -> ${expectedSource}`);
    }
  }

  // --- Step 4: Handle artists needing image migration to Cloudinary ---
  // A. Photos needing upload
  for (const a of missingPhoto) {
    const patch = getArtistPatch(a);
    if (patch.updates.photo_public_id) continue; // already resolved

    console.log(`[MIGRATING PHOTO] ${a.name} (${a.slug}) from: ${a.photo_url}`);
    try {
      // Check if we previously uploaded Sudhir Yaduvanshi
      if (a.slug === 'sudhir-yaduvanshi-1') {
        const testId = 'tunex/artists/sudhir-yaduvanshi-1/profile/dtrcbzahf7e3kbxcwfhp';
        const testUrl = `https://res.cloudinary.com/${cloudName}/image/upload/v1795277775/${testId}.jpg`;
        const ok = await verifyUrl(testUrl);
        if (ok) {
          patch.updates.photo_public_id = testId;
          patch.updates.photo_url = testUrl;
          patch.auditNotes.push(`Migrated photo to Cloudinary: ${testId}`);
          console.log(`  -> Reused verified upload: ${testId}`);
          continue;
        }
      }

      const { buffer, mimeType } = await downloadImage(a.photo_url);
      const res = await uploadToCloudinary({
        buffer,
        folder: `tunex/artists/${a.slug}/profile`,
        mimeType,
      });

      patch.updates.photo_public_id = res.publicId;
      patch.updates.photo_url = res.secureUrl;
      patch.auditNotes.push(`Migrated photo to Cloudinary: ${res.publicId}`);
      console.log(`  -> Uploaded successfully: ${res.publicId}`);

      // Small pause between uploads
      await new Promise(r => setTimeout(r, 150));
    } catch (err) {
      console.error(`  -> ERROR migrating photo for ${a.name}:`, err.message);
      patch.auditNotes.push(`FAILED photo migration: ${err.message}`);
    }
  }

  // B. Banners needing upload
  for (const a of missingBanner) {
    const patch = getArtistPatch(a);
    if (patch.updates.banner_public_id) continue;

    console.log(`[MIGRATING BANNER] ${a.name} (${a.slug}) from: ${a.banner_url}`);
    try {
      const { buffer, mimeType } = await downloadImage(a.banner_url);
      const res = await uploadToCloudinary({
        buffer,
        folder: `tunex/artists/${a.slug}/banner`,
        mimeType,
      });

      patch.updates.banner_public_id = res.publicId;
      patch.updates.banner_url = res.secureUrl;
      patch.auditNotes.push(`Migrated banner to Cloudinary: ${res.publicId}`);
      console.log(`  -> Uploaded banner successfully: ${res.publicId}`);

      await new Promise(r => setTimeout(r, 150));
    } catch (err) {
      console.error(`  -> ERROR migrating banner for ${a.name}:`, err.message);
      patch.auditNotes.push(`FAILED banner migration: ${err.message}`);
    }
  }

  // C. Covers needing upload
  for (const a of missingCover) {
    const patch = getArtistPatch(a);
    if (patch.updates.cover_image_public_id) continue;

    console.log(`[MIGRATING COVER] ${a.name} (${a.slug}) from: ${a.cover_image_url}`);
    try {
      const { buffer, mimeType } = await downloadImage(a.cover_image_url);
      const res = await uploadToCloudinary({
        buffer,
        folder: `tunex/artists/${a.slug}/cover`,
        mimeType,
      });

      patch.updates.cover_image_public_id = res.publicId;
      patch.updates.cover_image_url = res.secureUrl;
      patch.auditNotes.push(`Migrated cover to Cloudinary: ${res.publicId}`);
      console.log(`  -> Uploaded cover successfully: ${res.publicId}`);

      await new Promise(r => setTimeout(r, 150));
    } catch (err) {
      console.error(`  -> ERROR migrating cover for ${a.name}:`, err.message);
      patch.auditNotes.push(`FAILED cover migration: ${err.message}`);
    }
  }

  console.log(`\n=== Total unique artists with updates: ${artistsToUpdate.size} ===`);

  // Step 5: Execute database updates safely
  console.log('\nApplying targeted database updates to Supabase...');
  let updateSuccessCount = 0;
  let updateFailCount = 0;
  const updateResults = [];

  for (const [artistId, entry] of artistsToUpdate.entries()) {
    const patchBody = {
      ...entry.updates,
      updated_at: new Date().toISOString(),
    };

    if (Object.keys(entry.updates).length === 0) {
      console.log(`Skipping ${entry.name}: no updates`);
      continue;
    }

    try {
      const { data, error } = await supabase
        .from('artists')
        .update(patchBody)
        .eq('id', artistId)
        .select('id, name, slug, photo_public_id, photo_url, banner_public_id, banner_url, cover_image_public_id, cover_image_url')
        .single();

      if (error) {
        throw new Error(error.message);
      }

      updateSuccessCount++;
      updateResults.push({
        id: artistId,
        name: entry.name,
        slug: entry.slug,
        status: 'SUCCESS',
        updatedFields: Object.keys(entry.updates),
        record: data,
        auditNotes: entry.auditNotes,
      });
      console.log(`[DB UPDATE SUCCESS] ${entry.name} (${entry.slug}): updated [${Object.keys(entry.updates).join(', ')}]`);
    } catch (err) {
      updateFailCount++;
      updateResults.push({
        id: artistId,
        name: entry.name,
        slug: entry.slug,
        status: 'FAILED',
        error: err.message,
        auditNotes: entry.auditNotes,
      });
      console.error(`[DB UPDATE FAILED] ${entry.name} (${entry.slug}):`, err.message);
    }
  }

  console.log(`\nDatabase updates completed: ${updateSuccessCount} success, ${updateFailCount} failed.`);

  // Save audit log to disk
  fs.writeFileSync(
    path.resolve(__dirname, 'repair-execution-results.json'),
    JSON.stringify(updateResults, null, 2)
  );

  console.log('Saved repair-execution-results.json');
}

run();
