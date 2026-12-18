import fs from 'fs';

const artists = JSON.parse(fs.readFileSync('tunex/scripts/target_33_current.json', 'utf8'));

const fields = [
  'photo_url', 'banner_url', 'cover_image_url',
  'bio', 'country', 'genres',
  'instagram_url', 'facebook_url', 'twitter_url', 'youtube_url', 'website_url', 'threads_url'
];

console.log(`Auditing current state for ${artists.length} artists:\n`);

artists.forEach((a, i) => {
  const missing = [];
  fields.forEach(f => {
    const val = a[f];
    if (val === null || val === undefined || (typeof val === 'string' && val.trim() === '') || (Array.isArray(val) && val.length === 0)) {
      missing.push(f);
    }
  });
  console.log(`${i + 1}. ${a.name} (ID: ${a.id})`);
  console.log(`   Slug: ${a.slug}`);
  console.log(`   Missing (${missing.length}/${fields.length}): ${missing.join(', ') || 'NONE'}`);
  console.log(`   Existing Photo: ${a.photo_url ? 'YES' : 'NO'}, Banner: ${a.banner_url ? 'YES' : 'NO'}, Cover: ${a.cover_image_url ? 'YES' : 'NO'}`);
  console.log(`   Existing Bio: ${a.bio ? a.bio.slice(0, 40) + '...' : 'NO'}`);
  console.log(`   Existing Country: ${a.country || 'NO'}, Genres: ${a.genres ? JSON.stringify(a.genres) : 'NO'}`);
  console.log('');
});
