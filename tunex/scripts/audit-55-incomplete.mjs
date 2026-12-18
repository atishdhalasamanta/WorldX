import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const artistNames = [
  "Tanya Kakkar",
  "Aditya A",
  "Aditya G Nair",
  "Aditya Rikhari",
  "Akasa Singh",
  "Anand-Milind",
  "Anuv Jain",
  "AP Dhillon",
  "BLACKPINK",
  "BTS",
  "Daft Punk",
  "Faheem Abdullah",
  "Falguni Pathak",
  "Florence Welch",
  "Hansika Pareek",
  "Jaspinder Narula",
  "Karan Aujla",
  "KR$NA",
  "Kushagra Thakur",
  "Laxmikant-Pyarelal",
  "Lucky Ali",
  "Maahi Mukherjee",
  "Manhar Udhas",
  "Manoj Muntashir",
  "Mitraz",
  "Mohammed Aziz",
  "Mohammed Rafi",
  "Nadeem-Shravan",
  "Nitin Mukesh",
  "Noor Chahal",
  "Pankaj Udhas",
  "Poornima",
  "Prateek Kuhad",
  "Rito Riba",
  "S. D. Burman",
  "S. P. Balasubrahmanyam",
  "Sajid-Wajid",
  "Sameer Anjaan",
  "SANAM",
  "Sanju Rathod",
  "Sapna Awasthi",
  "Seedhe Maut",
  "Sharda Sinha",
  "Shibani Kashyap",
  "Shubh",
  "Sidhu Moose Wala",
  "Sona Mohapatra",
  "Sultana Nooran",
  "Suresh Wadkar",
  "Talwiinder",
  "Tanishk Bagchi",
  "Tupac Shakur",
  "Varun Jain",
  "Vinod Rathod",
  "Yasser Desai"
];

console.log(`Total target artists in list: ${artistNames.length}`);

// Let's query all artists or match by name
const res = await fetch(`${supabaseUrl}/rest/v1/artists?select=id,name,slug,photo_url,banner_url,cover_image_url,bio,country,genres,instagram_url,facebook_url,twitter_url,youtube_url,website_url,threads_url,social_links`, {
  headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
});

const allArtists = await res.json();
console.log(`Total artists in database: ${allArtists.length}`);

const matched = [];
const missingFromDb = [];

for (const targetName of artistNames) {
  const targetLower = targetName.toLowerCase().trim();
  const found = allArtists.find(a => a.name.toLowerCase().trim() === targetLower);
  if (found) {
    matched.push(found);
  } else {
    // Try partial or slug match
    const alt = allArtists.find(a => a.slug === targetLower.replace(/[^a-z0-9]/g, '-') || a.name.toLowerCase().includes(targetLower));
    if (alt) {
      console.log(`Fuzzy matched "${targetName}" to "${alt.name}" (${alt.id})`);
      matched.push(alt);
    } else {
      missingFromDb.push(targetName);
    }
  }
}

console.log(`Matched: ${matched.length}/${artistNames.length}`);
if (missingFromDb.length > 0) {
  console.log('Not found in DB:', missingFromDb);
}

fs.writeFileSync('tunex/scripts/target_55_current.json', JSON.stringify(matched, null, 2));

const fields = ['photo_url', 'banner_url', 'cover_image_url', 'bio', 'country', 'genres', 'instagram_url', 'facebook_url', 'twitter_url', 'youtube_url', 'website_url', 'threads_url'];

const fieldMissingCounts = {};
for (const f of fields) fieldMissingCounts[f] = 0;

console.log('\n--- CURRENT FIELD STATUS FOR 55 ARTISTS ---');
for (const a of matched) {
  const missing = [];
  for (const f of fields) {
    const val = a[f];
    if (val === null || val === undefined || val === '' || (Array.isArray(val) && val.length === 0)) {
      missing.push(f);
      fieldMissingCounts[f]++;
    }
  }
  if (missing.length > 0) {
    console.log(`${a.name.padEnd(25)}: [${missing.join(', ')}]`);
  } else {
    console.log(`${a.name.padEnd(25)}: COMPLETE`);
  }
}

console.log('\n--- FIELD-WISE MISSING TOTALS ---');
console.table(fieldMissingCounts);
