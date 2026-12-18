import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const target33 = JSON.parse(fs.readFileSync('tunex/scripts/target_33_current.json', 'utf8'));
const targetIds = new Set(target33.map(t => t.id));

async function runPostVerification() {
  console.log('=== STARTING POST-UPDATE SUPABASE VERIFICATION ===');

  // 1. Fetch all 33 target artists from Supabase
  const idsQuery = target33.map(t => `id.eq.${t.id}`).join(',');
  const res = await fetch(`${supabaseUrl}/rest/v1/artists?or=(${idsQuery})&select=*`, {
    headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
  });
  const artists33 = await res.json();

  console.log(`Fetched ${artists33.length} target artists from Supabase.`);

  const report = {
    totalChecked: artists33.length,
    completed: [],
    partiallyCompleted: [],
    unverifiedIntentionallyBlank: [],
    allCloudinaryUrls: new Set(),
    imageDuplicatesFound: 0,
    brokenImagesFound: 0,
    socialConflicts: 0,
    untouchedExistingArtistsConfirmed: false
  };

  for (const a of artists33) {
    if (a.name === 'Tanya Kakkar') {
      report.unverifiedIntentionallyBlank.push({
        id: a.id,
        name: a.name,
        reason: 'Unverified artist identity; no official accounts or discography exist. All fields intentionally kept NULL per Rule 4.',
        photo_url: a.photo_url,
        bio: a.bio,
        country: a.country,
        genres: a.genres,
        instagram_url: a.instagram_url
      });
      continue;
    }

    // Check fields
    const missing = [];
    if (!a.photo_url) missing.push('photo_url');
    if (!a.banner_url) missing.push('banner_url');
    if (!a.cover_image_url) missing.push('cover_image_url');
    if (!a.photo_public_id) missing.push('photo_public_id');
    if (!a.banner_public_id) missing.push('banner_public_id');
    if (!a.cover_image_public_id) missing.push('cover_image_public_id');
    if (!a.bio) missing.push('bio');
    if (!a.country) missing.push('country');
    if (!a.genres || a.genres.length === 0) missing.push('genres');

    // Distinct images check
    const triplet = [a.photo_url, a.banner_url, a.cover_image_url];
    if (new Set(triplet).size !== 3) {
      console.error(`ERROR: Images for ${a.name} are not distinct!`, triplet);
      report.imageDuplicatesFound++;
    }

    for (const u of triplet) {
      if (report.allCloudinaryUrls.has(u)) {
        console.error(`ERROR: Duplicate image across artists: ${u}`);
        report.imageDuplicatesFound++;
      }
      report.allCloudinaryUrls.add(u);
    }

    if (missing.length === 0) {
      report.completed.push({
        id: a.id,
        name: a.name,
        slug: a.slug,
        country: a.country,
        genres: a.genres,
        photo_url: a.photo_url,
        banner_url: a.banner_url,
        cover_image_url: a.cover_image_url,
        socialsPopulated: {
          instagram: !!a.instagram_url,
          youtube: !!a.youtube_url,
          facebook: !!a.facebook_url,
          twitter: !!a.twitter_url,
          website: !!a.website_url,
          threads: !!a.threads_url
        }
      });
    } else {
      report.partiallyCompleted.push({
        id: a.id,
        name: a.name,
        missing
      });
    }
  }

  console.log(`Artists fully completed: ${report.completed.length}`);
  console.log(`Artists partially completed: ${report.partiallyCompleted.length}`);
  console.log(`Artists intentionally blank: ${report.unverifiedIntentionallyBlank.length}`);
  console.log(`Total unique Cloudinary URLs stored: ${report.allCloudinaryUrls.size}`);

  // 2. Test HTTP 200 on all stored Cloudinary URLs
  console.log('Testing HTTP 200 on all stored Cloudinary URLs...');
  let tested = 0;
  for (const url of report.allCloudinaryUrls) {
    tested++;
    let ok = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          ok = true;
          break;
        }
      } catch (e) {
        await new Promise(r => setTimeout(r, 400));
      }
    }
    if (!ok) {
      console.error(`Broken Cloudinary URL: ${url}`);
      report.brokenImagesFound++;
    }
    await new Promise(r => setTimeout(r, 50));
  }
  console.log(`Tested ${tested} Cloudinary URLs. Broken URLs: ${report.brokenImagesFound}`);

  // 3. Verify that all other artists in Supabase remain untouched
  console.log('Checking all other artists in Supabase to confirm zero modifications...');
  const allRes = await fetch(`${supabaseUrl}/rest/v1/artists?select=id,name,updated_at`, {
    headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
  });
  const allArtists = await allRes.json();
  const otherArtists = allArtists.filter(a => !targetIds.has(a.id));
  console.log(`Total artists in DB: ${allArtists.length}, Non-target artists: ${otherArtists.length}`);

  // Check if any non-target artist has an updated_at in the last 15 minutes
  const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const modifiedOthers = otherArtists.filter(a => a.updated_at && a.updated_at > fifteenMinsAgo);
  if (modifiedOthers.length > 0) {
    console.error('CRITICAL: Non-target artists were modified!', modifiedOthers);
  } else {
    report.untouchedExistingArtistsConfirmed = true;
    console.log(`CONFIRMED: All ${otherArtists.length} existing artists remained 100% untouched.`);
  }

  // Convert Set to count for JSON serialization
  const finalJsonReport = {
    totalChecked: report.totalChecked,
    completedCount: report.completed.length,
    partiallyCompletedCount: report.partiallyCompleted.length,
    unverifiedIntentionallyBlankCount: report.unverifiedIntentionallyBlank.length,
    totalUniqueCloudinaryUrls: report.allCloudinaryUrls.size,
    imageDuplicatesFound: report.imageDuplicatesFound,
    brokenImagesFound: report.brokenImagesFound,
    untouchedExistingArtistsConfirmed: report.untouchedExistingArtistsConfirmed,
    completedArtists: report.completed,
    unverifiedArtists: report.unverifiedIntentionallyBlank,
    partiallyCompletedArtists: report.partiallyCompleted
  };

  fs.writeFileSync('tunex/scripts/final_post_update_report.json', JSON.stringify(finalJsonReport, null, 2));
  console.log('Saved final_post_update_report.json');
}

runPostVerification();
