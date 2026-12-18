import fs from 'fs';

const data = JSON.parse(fs.readFileSync('tunex/scripts/target_55_current.json', 'utf8'));

console.log(`Total loaded: ${data.length}`);
for (const a of data) {
  console.log(`=== ${a.name} (${a.id}) ===`);
  console.log(`  photo: ${a.photo_url ? 'YES' : 'NULL'}, banner: ${a.banner_url ? 'YES' : 'NULL'}, cover: ${a.cover_image_url ? 'YES' : 'NULL'}`);
  console.log(`  bio: ${a.bio ? a.bio.slice(0, 40) + '...' : 'NULL'}`);
  console.log(`  country: ${a.country}, genres: ${JSON.stringify(a.genres)}`);
  console.log(`  IG: ${a.instagram_url}`);
  console.log(`  FB: ${a.facebook_url}`);
  console.log(`  TW: ${a.twitter_url}`);
  console.log(`  YT: ${a.youtube_url}`);
  console.log(`  WEB: ${a.website_url}`);
  console.log(`  THREADS: ${a.threads_url}`);
}
