import fs from 'fs';

const target55 = JSON.parse(fs.readFileSync('tunex/scripts/target_55_current.json', 'utf8'));

const threadArtists = [
  "Aditya A", "Anand-Milind", "Anuv Jain", "AP Dhillon", "BLACKPINK", "BTS",
  "Daft Punk", "Falguni Pathak", "Florence Welch", "Jaspinder Narula", "Karan Aujla",
  "KR$NA", "Laxmikant-Pyarelal", "Lucky Ali", "Manhar Udhas", "Manoj Muntashir",
  "Mohammed Aziz", "Mohammed Rafi", "Nadeem-Shravan", "Nitin Mukesh", "Pankaj Udhas",
  "Poornima", "Prateek Kuhad", "Rito Riba", "S. D. Burman", "S. P. Balasubrahmanyam",
  "Sajid-Wajid", "Sameer Anjaan", "SANAM", "Sanju Rathod", "Sapna Awasthi",
  "Seedhe Maut", "Sharda Sinha", "Shibani Kashyap", "Shubh", "Sidhu Moose Wala",
  "Sona Mohapatra", "Sultana Nooran", "Suresh Wadkar", "Talwiinder", "Tanishk Bagchi",
  "Tupac Shakur", "Vinod Rathod"
];

console.log(`Auditing ${threadArtists.length} artists for Threads...`);

const results = [];

for (const name of threadArtists) {
  const artist = target55.find(a => a.name.toLowerCase() === name.toLowerCase());
  if (!artist) {
    results.push({ name, status: 'NOT_FOUND_IN_55' });
    continue;
  }
  
  let igHandle = null;
  if (artist.instagram_url) {
    const m = artist.instagram_url.match(/instagram\.com\/([^/?#]+)/i);
    if (m && m[1]) {
      igHandle = m[1].replace(/[/]$/, '');
    }
  }

  results.push({
    name: artist.name,
    instagram_url: artist.instagram_url,
    igHandle,
    threads_url: artist.threads_url
  });
}

console.log(JSON.stringify(results, null, 2));
fs.writeFileSync('tunex/scripts/threads_audit_44.json', JSON.stringify(results, null, 2));
