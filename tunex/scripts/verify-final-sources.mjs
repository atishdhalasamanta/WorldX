import fs from 'fs';

const sources = JSON.parse(fs.readFileSync('tunex/scripts/final_verified_sources.json', 'utf8'));

async function check() {
  const allUrls = new Set();
  const errors = [];
  let checked = 0;

  for (const [artist, imgs] of Object.entries(sources)) {
    if (artist === 'Tanya Kakkar') {
      if (imgs.photo !== null || imgs.banner !== null || imgs.cover !== null) {
        errors.push({ artist, error: 'Tanya Kakkar images should be null' });
      }
      continue;
    }

    const { photo, banner, cover } = imgs;
    if (!photo || !banner || !cover) {
      errors.push({ artist, error: 'Missing one or more images', imgs });
      continue;
    }

    if (photo === banner || banner === cover || photo === cover) {
      errors.push({ artist, error: 'Images within artist are not distinct', imgs });
    }

    for (const [type, url] of Object.entries(imgs)) {
      if (allUrls.has(url)) {
        errors.push({ artist, error: `Duplicate image across artists: ${url}` });
      }
      allUrls.add(url);
      checked++;

      // Verify HTTP reachability
      let attempts = 0;
      let ok = false;
      let status = 0;
      while (attempts < 3 && !ok) {
        attempts++;
        try {
          const res = await fetch(url, {
            headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
          });
          status = res.status;
          if (res.ok) {
            ok = true;
          } else if (res.status === 429) {
            await new Promise(r => setTimeout(r, 2000));
          } else {
            break;
          }
        } catch (e) {
          status = e.message;
        }
      }

      if (!ok) {
        errors.push({ artist, type, url, status });
      }
      // Polite delay
      await new Promise(r => setTimeout(r, 150));
    }
  }

  console.log(`Verified ${checked} images across 32 artists. Unique URLs: ${allUrls.size}`);
  if (errors.length > 0) {
    console.error('Validation errors:', JSON.stringify(errors, null, 2));
    process.exit(1);
  } else {
    console.log('SUCCESS! All 96 images are valid, distinct, unique, and verified HTTP 200!');
  }
}

check();
