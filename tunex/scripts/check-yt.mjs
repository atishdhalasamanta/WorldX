import fs from 'fs';
const data = JSON.parse(fs.readFileSync('tunex/scripts/yt_channel_assets.json', 'utf8'));
for (const [artist, val] of Object.entries(data)) {
  if (!val) {
    console.log(artist, '=> NULL');
  } else if (val.error) {
    console.log(artist, '=> ERROR:', val.error);
  } else {
    console.log(artist, '=> avatar:', !!val.avatar, 'banner:', !!val.banner);
  }
}
