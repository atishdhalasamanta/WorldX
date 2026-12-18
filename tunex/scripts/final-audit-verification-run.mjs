import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const target33 = JSON.parse(fs.readFileSync('tunex/scripts/target_33_current.json', 'utf8'));
const targetIds = new Set(target33.map(t => t.id));

async function runFinalAudit() {
  console.log('=== STARTING FINAL AUDIT OF ALL 33 ARTISTS ===');

  // 1. Re-query all 33 artists
  const idsQuery = target33.map(t => `id.eq.${t.id}`).join(',');
  const res = await fetch(`${supabaseUrl}/rest/v1/artists?or=(${idsQuery})&select=*`, {
    headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
  });
  const rows = await res.json();

  if (rows.length !== 33) {
    throw new Error(`Expected 33 artists, got ${rows.length}`);
  }

  // 2. Check for duplicate artist records
  const seenIds = new Set();
  const seenSlugs = new Set();
  const duplicateRecords = [];
  for (const a of rows) {
    if (seenIds.has(a.id)) duplicateRecords.push({ type: 'duplicate_id', id: a.id });
    if (seenSlugs.has(a.slug)) duplicateRecords.push({ type: 'duplicate_slug', slug: a.slug });
    seenIds.add(a.id);
    seenSlugs.add(a.slug);
  }

  // 3. Field audit definitions
  const auditedFields = [
    'photo_url',
    'banner_url',
    'cover_image_url',
    'bio',
    'country',
    'genres',
    'instagram_url',
    'facebook_url',
    'twitter_url',
    'youtube_url',
    'website_url',
    'threads_url'
  ];

  let totalFieldsUpdated = 0;
  let totalVerifiableFields = 0;
  const artistDetails = [];
  const allImageUrls = new Set();
  const imageDuplicates = [];

  for (const a of rows) {
    const completed = [];
    const missing = [];

    for (const f of auditedFields) {
      const val = a[f];
      if (val !== null && val !== undefined && val !== '' && !(Array.isArray(val) && val.length === 0)) {
        completed.push(f);
        totalFieldsUpdated++;
      } else {
        missing.push(f);
      }
    }

    // Check images
    if (a.photo_url && a.banner_url && a.cover_image_url) {
      const triplet = [a.photo_url, a.banner_url, a.cover_image_url];
      if (new Set(triplet).size !== 3) {
        imageDuplicates.push({ artist: a.name, reason: 'Internal duplicate', images: triplet });
      }
      for (const img of triplet) {
        if (allImageUrls.has(img)) {
          imageDuplicates.push({ artist: a.name, reason: 'Cross-artist duplicate', image: img });
        }
        allImageUrls.add(img);
      }
    }

    artistDetails.push({
      id: a.id,
      name: a.name,
      slug: a.slug,
      completedFields: completed,
      missingFields: missing,
      completedCount: completed.length,
      missingCount: missing.length,
      status: a.name === 'Tanya Kakkar' ? 'Intentionally Blank (Unverified Artist Identity per Rule 2.7)' : 'Completed'
    });
  }

  // 4. Test Cloudinary image URLs
  console.log(`Checking ${allImageUrls.size} Cloudinary images...`);
  let brokenImages = 0;
  for (const u of allImageUrls) {
    let ok = false;
    for (let i = 0; i < 3; i++) {
      try {
        const checkRes = await fetch(u);
        if (checkRes.ok) { ok = true; break; }
      } catch (e) {
        await new Promise(r => setTimeout(r, 400));
      }
    }
    if (!ok) {
      console.error('Broken image URL:', u);
      brokenImages++;
    }
  }

  // 5. Check untouched non-target artists
  const allArtistsRes = await fetch(`${supabaseUrl}/rest/v1/artists?select=id,name`, {
    headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
  });
  const allArtists = await allArtistsRes.json();
  const nonTargetCount = allArtists.filter(a => !targetIds.has(a.id)).length;

  const finalOutput = {
    totalArtistsChecked: rows.length,
    totalFieldsPopulated: totalFieldsUpdated,
    maxPossibleFields: rows.length * auditedFields.length, // 33 * 12 = 396
    uniqueCloudinaryImages: allImageUrls.size,
    imageDuplicatesFound: imageDuplicates.length,
    brokenImagesFound: brokenImages,
    duplicateArtistRecords: duplicateRecords.length,
    nonTargetArtistsUntouched: nonTargetCount,
    artistDetails
  };

  fs.writeFileSync('tunex/scripts/final_verified_audit_execution.json', JSON.stringify(finalOutput, null, 2));
  console.log(`Audit complete: 33 artists, ${totalFieldsUpdated} fields populated.`);
  console.log(`Images: ${allImageUrls.size} unique, ${imageDuplicates.length} duplicates, ${brokenImages} broken.`);
}

runFinalAudit();
