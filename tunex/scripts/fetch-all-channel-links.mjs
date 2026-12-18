const channels = {
  "Akasa Singh": "https://www.youtube.com/@AKASAsingofficial",
  "Aditya Rikhari": "https://www.youtube.com/@adityarikhari",
  "Faheem Abdullah": "https://www.youtube.com/@faheemabdullahworld",
  "Hansika Pareek": "https://www.youtube.com/@hansikaapareek",
  "Kushagra Thakur": "https://www.youtube.com/@HindustaniSingerKushagra",
  "Maahi Mukherjee": "https://www.youtube.com/@Maahi_Official",
  "Mitraz": "https://www.youtube.com/@MITRAZ",
  "Noor Chahal": "https://www.youtube.com/@noorchahal_",
  "Aditya G Nair": "https://www.youtube.com/@Adityanairproduction"
};

async function getLinks() {
  for (const [artist, url] of Object.entries(channels)) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
      });
      const html = await res.text();
      // Look for facebook, twitter, website links in channel data
      const fbMatches = [...new Set(html.match(/https:\/\/(www\.)?facebook\.com\/[a-zA-Z0-9_\-\.]+/g) || [])];
      const twMatches = [...new Set(html.match(/https:\/\/(www\.)?(twitter|x)\.com\/[a-zA-Z0-9_\-\.]+/g) || [])];
      const linkMatches = [...new Set(html.match(/"url":"(https:\/\/[^"]+)"/g) || [])];
      
      console.log(`=== ${artist} ===`);
      console.log('  Facebook:', fbMatches);
      console.log('  Twitter/X:', twMatches);
      const customLinks = linkMatches.filter(l => !l.includes('google') && !l.includes('youtube') && !l.includes('schema.org'));
      if (customLinks.length) console.log('  Custom URLs:', customLinks.slice(0, 5));
    } catch (e) {
      console.log(artist, 'error:', e.message);
    }
  }
}

getLinks();
