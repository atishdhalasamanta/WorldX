import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const target33Names = [
  "Aditya A", "Aditya G Nair", "Aditya Rikhari", "Akasa Singh", "Anand-Milind",
  "Daft Punk", "Faheem Abdullah", "Hansika Pareek", "Jaspinder Narula", "Kushagra Thakur",
  "Laxmikant-Pyarelal", "Maahi Mukherjee", "Manhar Udhas", "Mitraz", "Mohammed Aziz",
  "Mohammed Rafi", "Nadeem-Shravan", "Nitin Mukesh", "Noor Chahal", "Pankaj Udhas",
  "Poornima", "S. D. Burman", "S. P. Balasubrahmanyam", "Sajid-Wajid", "Sameer Anjaan",
  "Sanju Rathod", "Sapna Awasthi", "Sharda Sinha", "Sultana Nooran", "Suresh Wadkar",
  "Varun Jain", "Vinod Rathod", "Yasser Desai"
];

const res = await fetch(`${supabaseUrl}/rest/v1/artists?select=id,name,slug,instagram_url,facebook_url,twitter_url,youtube_url,website_url,threads_url,social_links`, {
  headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
});

const allArtists = await res.json();
console.log(`Audited total artists in database: ${allArtists.length}`);

fs.writeFileSync('tunex/scripts/final_980_artists_state.json', JSON.stringify(allArtists, null, 2));

const socialFields = ['instagram_url', 'facebook_url', 'twitter_url', 'youtube_url', 'website_url', 'threads_url'];

const totalMissingCounts = {
  instagram: 0,
  facebook: 0,
  twitter: 0,
  youtube: 0,
  website: 0,
  threads: 0
};

for (const a of allArtists) {
  if (!a.instagram_url) totalMissingCounts.instagram++;
  if (!a.facebook_url) totalMissingCounts.facebook++;
  if (!a.twitter_url) totalMissingCounts.twitter++;
  if (!a.youtube_url) totalMissingCounts.youtube++;
  if (!a.website_url) totalMissingCounts.website++;
  if (!a.threads_url) totalMissingCounts.threads++;
}

console.log('\n=== CURRENT MISSING SOCIAL COUNTS (ALL 980 ARTISTS) ===');
console.table(totalMissingCounts);

// Duplicate check across all 980 artists
const seenUrls = new Map();
const duplicates = [];

for (const a of allArtists) {
  for (const f of socialFields) {
    const val = a[f];
    if (val) {
      const norm = val.trim().toLowerCase().replace(/\/+$/, '');
      if (seenUrls.has(norm)) {
        duplicates.push({ url: val, artist1: seenUrls.get(norm), artist2: `${a.name} (${f})` });
      } else {
        seenUrls.set(norm, `${a.name} (${f})`);
      }
    }
  }
}

console.log('\n=== DUPLICATE URL CHECK (ALL 980 ARTISTS) ===');
if (duplicates.length === 0) {
  console.log('PASS: 0 duplicate URLs found across all 980 artists!');
} else {
  console.error('FAIL: Duplicates found:', duplicates);
}

// Target 33 detailed audit
const targetReport = [];

for (const name of target33Names) {
  const a = allArtists.find(x => x.name.toLowerCase().trim() === name.toLowerCase().trim());
  if (!a) {
    console.error(`Target artist not found: ${name}`);
    continue;
  }
  
  const remainingMissing = [];
  if (!a.instagram_url) remainingMissing.push('Instagram');
  if (!a.facebook_url) remainingMissing.push('Facebook');
  if (!a.twitter_url) remainingMissing.push('X/Twitter');
  if (!a.youtube_url) remainingMissing.push('YouTube');
  if (!a.website_url) remainingMissing.push('Website');
  if (!a.threads_url) remainingMissing.push('Threads');

  targetReport.push({
    name: a.name,
    id: a.id,
    instagram: a.instagram_url ? 'POPULATED' : 'BLANK',
    facebook: a.facebook_url ? 'POPULATED' : 'BLANK',
    twitter: a.twitter_url ? 'POPULATED' : 'BLANK',
    youtube: a.youtube_url ? 'POPULATED' : 'BLANK',
    website: a.website_url ? 'POPULATED' : 'BLANK',
    threads: a.threads_url ? 'POPULATED' : 'BLANK',
    remainingMissing
  });
}

fs.writeFileSync('tunex/scripts/target_33_final_report.json', JSON.stringify(targetReport, null, 2));
console.log(`Generated detailed report for all ${targetReport.length} target artists.`);
