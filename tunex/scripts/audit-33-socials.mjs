import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const target33Names = [
  "Aditya A",
  "Aditya G Nair",
  "Aditya Rikhari",
  "Akasa Singh",
  "Anand-Milind",
  "Daft Punk",
  "Faheem Abdullah",
  "Hansika Pareek",
  "Jaspinder Narula",
  "Kushagra Thakur",
  "Laxmikant-Pyarelal",
  "Maahi Mukherjee",
  "Manhar Udhas",
  "Mitraz",
  "Mohammed Aziz",
  "Mohammed Rafi",
  "Nadeem-Shravan",
  "Nitin Mukesh",
  "Noor Chahal",
  "Pankaj Udhas",
  "Poornima",
  "S. D. Burman",
  "S. P. Balasubrahmanyam",
  "Sajid-Wajid",
  "Sameer Anjaan",
  "Sanju Rathod",
  "Sapna Awasthi",
  "Sharda Sinha",
  "Sultana Nooran",
  "Suresh Wadkar",
  "Varun Jain",
  "Vinod Rathod",
  "Yasser Desai"
];

const res = await fetch(`${supabaseUrl}/rest/v1/artists?select=id,name,slug,instagram_url,facebook_url,twitter_url,youtube_url,website_url,threads_url,social_links`, {
  headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
});

const allArtists = await res.json();
console.log(`Fetched ${allArtists.length} artists from database.`);
fs.writeFileSync('tunex/scripts/all_980_artists.json', JSON.stringify(allArtists, null, 2));

const target33 = [];
const missingFromDb = [];

for (const name of target33Names) {
  const found = allArtists.find(a => a.name.toLowerCase().trim() === name.toLowerCase().trim());
  if (found) {
    target33.push(found);
  } else {
    missingFromDb.push(name);
  }
}

console.log(`Target 33 matched: ${target33.length}/${target33Names.length}`);
if (missingFromDb.length > 0) {
  console.log('Missing from DB:', missingFromDb);
}

fs.writeFileSync('tunex/scripts/target_33_social_audit.json', JSON.stringify(target33, null, 2));

const socialFields = ['instagram_url', 'facebook_url', 'twitter_url', 'youtube_url', 'website_url', 'threads_url'];

console.log('\n--- TARGET 33 CURRENT SOCIAL MEDIA STATUS ---');
for (const a of target33) {
  const missing = [];
  for (const f of socialFields) {
    const val = a[f];
    if (val === null || val === undefined || val === '') {
      missing.push(f.replace('_url', ''));
    }
  }
  console.log(`${a.name.padEnd(25)}: Missing [${missing.join(', ')}]`);
}
