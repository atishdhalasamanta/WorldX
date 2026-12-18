import fs from 'fs';
import path from 'path';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();
const cloudName = envContent.match(/NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim() || envContent.match(/CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim();
const uploadPreset = envContent.match(/NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=(.*)/)?.[1]?.trim();

const dataset = JSON.parse(fs.readFileSync('tunex/scripts/validated_33_dataset.json', 'utf8'));
const sources = JSON.parse(fs.readFileSync('tunex/scripts/final_verified_sources.json', 'utf8'));

// Helper to fetch buffer and upload to Cloudinary
async function uploadToCloudinary(url, folder) {
  let attempts = 0;
  while (attempts < 3) {
    attempts++;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
      });
      if (res.status === 429) {
        console.log(`429 on ${url}, waiting 3s...`);
        await new Promise(r => setTimeout(r, 3000));
        continue;
      }
      if (!res.ok) {
        throw new Error(`Failed to fetch source image: ${res.status} ${res.statusText}`);
      }

      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const mime = res.headers.get('content-type') || 'image/jpeg';
      const base64Data = `data:${mime};base64,${buffer.toString('base64')}`;

      const fd = new FormData();
      fd.append('file', base64Data);
      fd.append('upload_preset', uploadPreset);
      fd.append('folder', folder);

      const cldRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: fd
      });
      const cldData = await cldRes.json();
      if (!cldRes.ok || !cldData.secure_url) {
        throw new Error(`Cloudinary error: ${JSON.stringify(cldData.error || cldData)}`);
      }

      return {
        url: cldData.secure_url,
        public_id: cldData.public_id
      };
    } catch (err) {
      if (attempts >= 3) throw err;
      console.log(`Retry ${attempts} for ${url} due to: ${err.message}`);
      await new Promise(r => setTimeout(r, 1500));
    }
  }
}

async function runPipeline() {
  console.log('=== STARTING CLOUDINARY UPLOAD PIPELINE ===');
  const uploadManifest = {};

  for (const a of dataset) {
    console.log(`Processing images for: ${a.name} (${a.slug})...`);
    if (a.name === 'Tanya Kakkar') {
      uploadManifest[a.name] = {
        photo: { url: null, public_id: null },
        banner: { url: null, public_id: null },
        cover: { url: null, public_id: null }
      };
      continue;
    }

    const artistSources = sources[a.name];
    if (!artistSources) {
      throw new Error(`No image sources for ${a.name}`);
    }

    // 1. Profile
    console.log(`  Uploading profile image...`);
    const photoUpload = await uploadToCloudinary(artistSources.photo, `tunex/artists/${a.slug}/profile`);
    await new Promise(r => setTimeout(r, 200));

    // 2. Banner
    console.log(`  Uploading banner image...`);
    const bannerUpload = await uploadToCloudinary(artistSources.banner, `tunex/artists/${a.slug}/banner`);
    await new Promise(r => setTimeout(r, 200));

    // 3. Cover
    console.log(`  Uploading cover image...`);
    const coverUpload = await uploadToCloudinary(artistSources.cover, `tunex/artists/${a.slug}/cover`);
    await new Promise(r => setTimeout(r, 200));

    uploadManifest[a.name] = {
      photo: photoUpload,
      banner: bannerUpload,
      cover: coverUpload
    };
    console.log(`  Successfully uploaded all 3 images for ${a.name}`);
  }

  fs.writeFileSync('tunex/scripts/cloudinary_upload_manifest.json', JSON.stringify(uploadManifest, null, 2));
  console.log('=== ALL CLOUDINARY UPLOADS COMPLETE ===');

  // Verify uniqueness of uploaded Cloudinary URLs
  const cldUrls = new Set();
  for (const [artist, imgs] of Object.entries(uploadManifest)) {
    if (artist === 'Tanya Kakkar') continue;
    const triplet = [imgs.photo.url, imgs.banner.url, imgs.cover.url];
    if (new Set(triplet).size !== 3) {
      throw new Error(`CRITICAL: Uploaded Cloudinary URLs for ${artist} are not distinct!`);
    }
    for (const u of triplet) {
      if (cldUrls.has(u)) {
        throw new Error(`CRITICAL: Duplicate Cloudinary URL across artists: ${u}`);
      }
      cldUrls.add(u);
    }
  }
  console.log(`Verified ${cldUrls.size} distinct, unique Cloudinary URLs.`);

  // Step 2: Supabase Updates
  console.log('=== STARTING TARGETED SUPABASE UPDATES ===');
  const auditLog = [];

  for (const a of dataset) {
    console.log(`Updating artist: ${a.name} (id: ${a.id})...`);
    // Fetch current state
    const currentRes = await fetch(`${supabaseUrl}/rest/v1/artists?id=eq.${a.id}&select=*`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
    });
    const currentRows = await currentRes.json();
    if (!currentRows || currentRows.length === 0) {
      throw new Error(`Artist ${a.name} (id: ${a.id}) not found in Supabase!`);
    }
    const current = currentRows[0];

    const cld = uploadManifest[a.name];

    // Build update payload
    const updatePayload = {
      bio: a.bio,
      country: a.country,
      genres: a.genres,
      instagram_url: a.instagram_url,
      youtube_url: a.youtube_url,
      facebook_url: a.facebook_url,
      twitter_url: a.twitter_url,
      website_url: a.website_url,
      threads_url: a.threads_url,
      social_links: a.social_links,
      photo_url: cld.photo.url,
      photo_public_id: cld.photo.public_id,
      photo_storage_path: null,
      banner_url: cld.banner.url,
      banner_public_id: cld.banner.public_id,
      banner_storage_path: null,
      cover_image_url: cld.cover.url,
      cover_image_public_id: cld.cover.public_id,
      cover_image_storage_path: null,
      updated_at: new Date().toISOString()
    };

    // Execute targeted PATCH strictly WHERE id=eq.${a.id}
    const patchRes = await fetch(`${supabaseUrl}/rest/v1/artists?id=eq.${a.id}`, {
      method: 'PATCH',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(updatePayload)
    });

    if (!patchRes.ok) {
      const errText = await patchRes.text();
      throw new Error(`Failed to update ${a.name} in Supabase: ${patchRes.status} ${errText}`);
    }

    const updatedRows = await patchRes.json();
    const updated = updatedRows[0];

    auditLog.push({
      id: a.id,
      name: a.name,
      slug: a.slug,
      status: a.name === 'Tanya Kakkar' ? 'unverified_preserved_null' : 'completed',
      before: {
        photo_url: current.photo_url,
        banner_url: current.banner_url,
        cover_image_url: current.cover_image_url,
        bio: current.bio,
        country: current.country,
        genres: current.genres,
        instagram_url: current.instagram_url,
        youtube_url: current.youtube_url,
        facebook_url: current.facebook_url,
        twitter_url: current.twitter_url,
        website_url: current.website_url,
        threads_url: current.threads_url
      },
      after: {
        photo_url: updated.photo_url,
        banner_url: updated.banner_url,
        cover_image_url: updated.cover_image_url,
        bio: updated.bio,
        country: updated.country,
        genres: updated.genres,
        instagram_url: updated.instagram_url,
        youtube_url: updated.youtube_url,
        facebook_url: updated.facebook_url,
        twitter_url: updated.twitter_url,
        website_url: updated.website_url,
        threads_url: updated.threads_url
      }
    });

    console.log(`  Updated ${a.name} successfully.`);
  }

  fs.writeFileSync('tunex/scripts/33_artists_execution_audit.json', JSON.stringify(auditLog, null, 2));
  console.log('=== PIPELINE EXECUTION FINISHED SUCCESSFULLY ===');
}

runPipeline().catch(err => {
  console.error('CRITICAL PIPELINE FAILURE:', err);
  process.exit(1);
});
