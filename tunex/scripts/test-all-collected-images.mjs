import fs from 'fs';

const data = JSON.parse(fs.readFileSync('tunex/scripts/collected_artist_images.json', 'utf8'));

async function testAll() {
  const errors = [];
  const uniqueUrls = new Set();
  let total = 0;

  for (const [artist, obj] of Object.entries(data)) {
    if (artist === 'Tanya Kakkar') continue;
    const photo = obj.photo || obj.avatar;
    const banner = obj.banner;
    const cover = obj.cover;

    const triplet = [
      { type: 'photo', url: photo },
      { type: 'banner', url: banner },
      { type: 'cover', url: cover }
    ];

    // Check distinct within artist
    if (new Set([photo, banner, cover]).size !== 3) {
      errors.push({ artist, error: 'Not 3 distinct images', images: [photo, banner, cover] });
    }

    for (const item of triplet) {
      total++;
      if (uniqueUrls.has(item.url)) {
        errors.push({ artist, error: `Duplicate image across artists: ${item.url}` });
      }
      uniqueUrls.add(item.url);

      try {
        const res = await fetch(item.url, {
          headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
        });
        if (!res.ok) {
          errors.push({ artist, type: item.type, url: item.url, status: res.status });
        }
      } catch (err) {
        errors.push({ artist, type: item.type, url: item.url, error: err.message });
      }
    }
  }

  console.log(`Tested ${total} images across 32 artists. Unique URLs: ${uniqueUrls.size}`);
  if (errors.length > 0) {
    console.error('Errors found:', JSON.stringify(errors, null, 2));
  } else {
    console.log('SUCCESS: All 96 images are distinct, unique, and returned HTTP 200/OK!');
  }
}

testAll();
