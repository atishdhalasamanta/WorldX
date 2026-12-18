const urls = {
  "Akasa Singh": "https://www.youtube.com/@AkasaSinghofficial",
  "Maahi Mukherjee": "https://www.youtube.com/@maahiforyou",
  "Ritviz": "https://www.youtube.com/@whoknowsritviz",
  "Sultana Nooran": "https://www.youtube.com/@NooranSistersOfficial",
  "Bring Me The Horizon": "https://www.youtube.com/@bmthofficial",
  "Pharrell Williams": "https://www.youtube.com/@pharrellwilliams",
  "Stormzy": "https://www.youtube.com/@StormzyTV",
  "Jelly Roll": "https://www.youtube.com/@JellyRoll615"
};

for (const [artist, url] of Object.entries(urls)) {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    console.log(artist, 'status:', res.status, 'url:', res.url);
    const html = await res.text();
    const allMatches = [...new Set(html.match(/https:\/\/yt3\.googleusercontent\.com\/[a-zA-Z0-9_\-=]+/g) || [])];
    console.log('  matches:', allMatches.length);
  } catch (e) {
    console.log(artist, 'err:', e.message);
  }
}
