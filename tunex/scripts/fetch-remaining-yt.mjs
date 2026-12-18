import fs from 'fs';

const channels = {
  "Akasa Singh": "https://www.youtube.com/@AKASAsingofficial",
  "Maahi Mukherjee": "https://www.youtube.com/@Maahi_Official",
  "Ritviz": "https://www.youtube.com/@ritvizji",
  "Bring Me The Horizon": "https://www.youtube.com/@BringMeTheHorizon",
  "Pharrell Williams": "https://www.youtube.com/@Pharrell",
  "Stormzy": "https://www.youtube.com/@stormzy",
  "Jelly Roll": "https://www.youtube.com/@JellyRoll"
};

async function getChannelAssets(url) {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    if (!res.ok) return null;
    const html = await res.text();
    const allMatches = [...new Set(html.match(/https:\/\/yt3\.googleusercontent\.com\/[a-zA-Z0-9_\-=]+/g) || [])];
    const banners = allMatches.filter(m => m.includes('w2560') || m.includes('w2120') || m.includes('w1060') || m.includes('fcrop64'));
    const avatars = allMatches.filter(m => m.includes('s900') || m.includes('s800') || (!m.includes('fcrop64') && !m.includes('=w')));

    return {
      avatar: avatars[0] || allMatches[0] || null,
      banner: banners[0] || null,
      all: allMatches.slice(0, 5)
    };
  } catch (err) {
    return { error: err.message };
  }
}

async function run() {
  const existing = JSON.parse(fs.readFileSync('tunex/scripts/yt_channel_assets.json', 'utf8'));
  for (const [artist, url] of Object.entries(channels)) {
    console.log('Fetching', artist, '...');
    const assets = await getChannelAssets(url);
    if (assets) {
      existing[artist] = assets;
      console.log(' ', artist, 'avatar:', !!assets.avatar, 'banner:', !!assets.banner);
    }
  }
  fs.writeFileSync('tunex/scripts/yt_channel_assets.json', JSON.stringify(existing, null, 2));
}

run();
