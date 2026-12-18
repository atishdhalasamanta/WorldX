import fs from 'fs';

const ytChannels = {
  "Aditya G Nair": "https://www.youtube.com/@Adityanairproduction",
  "Aditya Rikhari": "https://www.youtube.com/@adityarikhari",
  "Akasa Singh": "https://www.youtube.com/@AkasaSinghofficial",
  "Chinmayi Sripada": "https://www.youtube.com/@chinmayisripada",
  "Faheem Abdullah": "https://www.youtube.com/@faheemabdullahworld",
  "Hansika Pareek": "https://www.youtube.com/@hansikaapareek",
  "Kushagra Thakur": "https://www.youtube.com/@HindustaniSingerKushagra",
  "Maahi Mukherjee": "https://www.youtube.com/@maahiforyou",
  "Mitraz": "https://www.youtube.com/@MITRAZ",
  "Noor Chahal": "https://www.youtube.com/@noorchahal_",
  "Payal Dev": "https://www.youtube.com/@PayalDevOfficial",
  "Ritviz": "https://www.youtube.com/@whoknowsritviz",
  "Ronkini Gupta": "https://www.youtube.com/@ronkinigupta",
  "Sultana Nooran": "https://www.youtube.com/@NooranSistersOfficial",
  "Zaeden": "https://www.youtube.com/@zaedenmusic",
  "Bring Me The Horizon": "https://www.youtube.com/@bmthofficial",
  "Dave": "https://www.youtube.com/@santandave",
  "Enrique Iglesias": "https://www.youtube.com/@enriqueiglesias",
  "Jelly Roll": "https://www.youtube.com/@JellyRoll615",
  "Latto": "https://www.youtube.com/@Latto777",
  "Pharrell Williams": "https://www.youtube.com/@pharrellwilliams",
  "Pierce The Veil": "https://www.youtube.com/@piercetheveil",
  "Ricky Martin": "https://www.youtube.com/@rickymartin",
  "Sleep Token": "https://www.youtube.com/@SleepToken",
  "Stormzy": "https://www.youtube.com/@StormzyTV",
  "Tems": "https://www.youtube.com/@temsbaby",
  "The Kid LAROI": "https://www.youtube.com/@thekidlaroi"
};

async function getChannelAssets(url) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
      }
    });
    if (!res.ok) return null;
    const html = await res.text();

    // Look for avatar
    // Usually avatar is in yt3.googleusercontent.com with s900 or s800
    const allMatches = [...new Set(html.match(/https:\/\/yt3\.googleusercontent\.com\/[a-zA-Z0-9_\-=]+/g) || [])];
    
    // Find banner: usually has w2560 or w2120 or fcrop64
    const banners = allMatches.filter(m => m.includes('w2560') || m.includes('w2120') || m.includes('w1060') || m.includes('fcrop64'));
    // Find avatar: usually has s900 or s800 or s200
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
  const results = {};
  for (const [artist, url] of Object.entries(ytChannels)) {
    console.log('Fetching', artist, '...');
    const assets = await getChannelAssets(url);
    results[artist] = assets;
  }
  fs.writeFileSync('tunex/scripts/yt_channel_assets.json', JSON.stringify(results, null, 2));
  console.log('Saved yt_channel_assets.json');
}

run();
