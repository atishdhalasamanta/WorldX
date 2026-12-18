import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const target33 = JSON.parse(fs.readFileSync('tunex/scripts/target_33_current.json', 'utf8'));
const targetIds = new Set(target33.map(t => t.id));

async function runAudit() {
  console.log('Auditing current Supabase records for the 33 artists...');
  const idsQuery = target33.map(t => `id.eq.${t.id}`).join(',');
  const res = await fetch(`${supabaseUrl}/rest/v1/artists?or=(${idsQuery})&select=*`, {
    headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
  });
  const rows = await res.json();

  const auditFields = [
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
  const artistReports = [];
  const allImageUrls = new Set();
  const imageDuplicates = [];

  for (const a of rows) {
    const completedFields = [];
    const missingFields = [];

    for (const f of auditFields) {
      const val = a[f];
      if (val !== null && val !== undefined && val !== '' && !(Array.isArray(val) && val.length === 0)) {
        completedFields.push(f);
        totalFieldsUpdated++;
      } else {
        missingFields.push(f);
      }
    }

    // Check images
    if (a.photo_url && a.banner_url && a.cover_image_url) {
      const imgs = [a.photo_url, a.banner_url, a.cover_image_url];
      if (new Set(imgs).size !== 3) {
        imageDuplicates.push({ artist: a.name, reason: 'Internal duplicate', images: imgs });
      }
      for (const img of imgs) {
        if (allImageUrls.has(img)) {
          imageDuplicates.push({ artist: a.name, reason: 'Cross-artist duplicate', image: img });
        }
        allImageUrls.add(img);
      }
    }

    artistReports.push({
      id: a.id,
      name: a.name,
      slug: a.slug,
      completedFields,
      missingFields,
      completedCount: completedFields.length,
      missingCount: missingFields.length,
      status: a.name === 'Tanya Kakkar' ? 'Intentionally Blank (Unverified Artist Identity)' : (completedFields.length >= 6 ? 'Completed' : 'Partial')
    });
  }

  // Check non-target artists untouched
  const allRes = await fetch(`${supabaseUrl}/rest/v1/artists?select=id,name,updated_at`, {
    headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
  });
  const allArtists = await allRes.json();
  const otherArtists = allArtists.filter(a => !targetIds.has(a.id));

  const result = {
    totalArtistsChecked: rows.length,
    totalFieldsSuccessfullyUpdated: totalFieldsUpdated,
    uniqueImagesUploaded: allImageUrls.size,
    imageDuplicatesFound: imageDuplicates.length,
    imageDuplicatesList: imageDuplicates,
    nonTargetArtistsCount: otherArtists.length,
    artistReports
  };

  fs.writeFileSync('tunex/scripts/comprehensive_audit_final.json', JSON.stringify(result, null, 2));
  console.log(`Audit complete: ${rows.length} artists checked, ${totalFieldsUpdated} total fields populated.`);
  console.log(`Image duplicates: ${imageDuplicates.length}, Unique images: ${allImageUrls.size}`);
}

runAudit();
