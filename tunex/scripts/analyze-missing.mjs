import fs from 'fs';

const artists = JSON.parse(fs.readFileSync('tunex/scripts/db_artists_dump.json', 'utf8'));
const excluded = ['King', 'Tony Kakkar', 'MC Stan', 'DIVINE', 'Emiway Bantai'].map(s => s.toLowerCase());
const inScope = artists.filter(a => !excluded.includes(a.name?.trim().toLowerCase()));

const fields = ['instagram_url', 'youtube_url', 'facebook_url', 'twitter_url', 'website_url'];

const missingReport = [];

for (const a of inScope) {
  const missingInArtist = [];
  for (const f of fields) {
    if (!a[f] || a[f].trim() === '') {
      missingInArtist.push(f);
    }
  }
  if (missingInArtist.length > 0) {
    missingReport.push({
      id: a.id,
      name: a.name,
      missingFields: missingInArtist,
      existing: {
        instagram_url: a.instagram_url,
        youtube_url: a.youtube_url,
        facebook_url: a.facebook_url,
        twitter_url: a.twitter_url,
        website_url: a.website_url,
        social_links: a.social_links
      }
    });
  }
}

console.log(`Found ${missingReport.length} artists with at least one missing field:`);
console.log(JSON.stringify(missingReport, null, 2));
