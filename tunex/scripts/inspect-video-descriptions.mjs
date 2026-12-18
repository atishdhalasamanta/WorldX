async function checkVideoDescriptions() {
  const vids = {
    "Aditya Rikhari": "https://www.youtube.com/watch?v=3044x8Z_Z3g",
    "Hansika Pareek": "https://www.youtube.com/watch?v=TADSXQ8ddOM",
    "Mitraz": "https://www.youtube.com/watch?v=xEALTVLxrDw",
    "Faheem Abdullah": "https://www.youtube.com/watch?v=ge4M2dVBgTw",
    "Maahi": "https://www.youtube.com/watch?v=1o3-3FBS2wU"
  };

  for (const [artist, url] of Object.entries(vids)) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const html = await res.text();
      const fb = [...new Set(html.match(/https:\/\/(www\.)?facebook\.com\/[a-zA-Z0-9_\-\.]+/g) || [])];
      const tw = [...new Set(html.match(/https:\/\/(www\.)?(twitter|x)\.com\/[a-zA-Z0-9_\-\.]+/g) || [])];
      const web = [...new Set(html.match(/https?:\/\/[a-zA-Z0-9_\-\.]+\.(com|in|org|net|me|co)\/[a-zA-Z0-9_\-\.]*/g) || [])]
        .filter(u => !u.includes('youtube') && !u.includes('google') && !u.includes('instagram') && !u.includes('facebook') && !u.includes('twitter') && !u.includes('spotify') && !u.includes('apple'));
      console.log(`=== ${artist} ===`);
      console.log('  FB:', fb);
      console.log('  TW:', tw);
      console.log('  Web:', web.slice(0, 5));
    } catch (e) {
      console.log(artist, e.message);
    }
  }
}

checkVideoDescriptions();
