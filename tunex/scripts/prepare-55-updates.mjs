import fs from 'fs';

const target55 = JSON.parse(fs.readFileSync('tunex/scripts/target_55_current.json', 'utf8'));

// Verified updates to apply:
const updatesToApply = [
  // 1. Aditya A
  {
    name: "Aditya A",
    updates: {
      twitter_url: "https://x.com/sg_aditya",
      threads_url: "https://www.threads.net/@aditya.sirsa"
    }
  },
  // 2. Sanju Rathod
  {
    name: "Sanju Rathod",
    updates: {
      threads_url: "https://www.threads.net/@sanjurathod07"
    }
  },
  // 3. Pankaj Udhas
  {
    name: "Pankaj Udhas",
    updates: {
      youtube_url: "https://www.youtube.com/@Pankajkudhas",
      facebook_url: "https://www.facebook.com/pankaj.udhas",
      instagram_url: "https://www.instagram.com/pankajkudhas",
      twitter_url: "https://twitter.com/PankajKudhas"
    }
  },
  // 4. S. P. Balasubrahmanyam
  {
    name: "S. P. Balasubrahmanyam",
    updates: {
      website_url: "https://spbindia.com/",
      facebook_url: "https://www.facebook.com/SPB",
      youtube_url: "https://www.youtube.com/channel/UCrSit4ra9GmGH6Z0SczTATg"
    }
  },
  // 5. Active artists verified Threads accounts:
  { name: "Anuv Jain", updates: { threads_url: "https://www.threads.net/@anuvjain" } },
  { name: "AP Dhillon", updates: { threads_url: "https://www.threads.net/@ap.dhillxn" } },
  { name: "BLACKPINK", updates: { threads_url: "https://www.threads.net/@blackpinkofficial" } },
  { name: "BTS", updates: { threads_url: "https://www.threads.net/@bts.bighitofficial" } },
  { name: "Florence Welch", updates: { threads_url: "https://www.threads.net/@florence" } },
  { name: "Karan Aujla", updates: { threads_url: "https://www.threads.net/@karanaujla" } },
  { name: "KR$NA", updates: { threads_url: "https://www.threads.net/@realkrsna" } },
  { name: "Lucky Ali", updates: { threads_url: "https://www.threads.net/@officialluckyali" } },
  { name: "Manoj Muntashir", updates: { threads_url: "https://www.threads.net/@manojmuntashir" } },
  { name: "Prateek Kuhad", updates: { threads_url: "https://www.threads.net/@prateekkuhad" } },
  { name: "SANAM", updates: { threads_url: "https://www.threads.net/@sanamband" } },
  { name: "Seedhe Maut", updates: { threads_url: "https://www.threads.net/@seedhemaut" } },
  { name: "Shubh", updates: { threads_url: "https://www.threads.net/@shubhworldwide" } },
  { name: "Sidhu Moose Wala", updates: { threads_url: "https://www.threads.net/@sidhu_moosewala" } },
  { name: "Sona Mohapatra", updates: { threads_url: "https://www.threads.net/@sonamohapatra" } },
  { name: "Talwiinder", updates: { threads_url: "https://www.threads.net/@talwiinder" } },
  { name: "Tanishk Bagchi", updates: { threads_url: "https://www.threads.net/@tanishk_bagchi" } },
  { name: "Tupac Shakur", updates: { threads_url: "https://www.threads.net/@2pac" } },
  { name: "Falguni Pathak", updates: { threads_url: "https://www.threads.net/@falgunipathak12" } },
  { name: "Shibani Kashyap", updates: { threads_url: "https://www.threads.net/@shibanikashyap" } },
  { name: "Rito Riba", updates: { threads_url: "https://www.threads.net/@rito.96" } }
];

console.log(`Total artists to update: ${updatesToApply.length}`);

// Map updates with artist IDs and existing social_links
const finalPayloads = [];

for (const item of updatesToApply) {
  const artist = target55.find(a => a.name.toLowerCase() === item.name.toLowerCase());
  if (!artist) {
    console.error(`Artist not found: ${item.name}`);
    continue;
  }
  
  const existingSocial = (typeof artist.social_links === 'object' && artist.social_links !== null) ? { ...artist.social_links } : {};
  
  // Merge social_links
  if (item.updates.twitter_url) existingSocial.twitter = item.updates.twitter_url;
  if (item.updates.threads_url) existingSocial.threads = item.updates.threads_url;
  if (item.updates.facebook_url) existingSocial.facebook = item.updates.facebook_url;
  if (item.updates.instagram_url) existingSocial.instagram = item.updates.instagram_url;
  if (item.updates.youtube_url) existingSocial.youtube = item.updates.youtube_url;
  if (item.updates.website_url) existingSocial.website = item.updates.website_url;
  
  finalPayloads.push({
    id: artist.id,
    name: artist.name,
    payload: {
      ...item.updates,
      social_links: existingSocial
    }
  });
}

fs.writeFileSync('tunex/scripts/updates_to_apply_55.json', JSON.stringify(finalPayloads, null, 2));
console.log(`Prepared ${finalPayloads.length} payloads.`);
