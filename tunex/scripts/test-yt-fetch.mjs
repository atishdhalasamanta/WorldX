async function test() {
  const res = await fetch('https://www.youtube.com/@adityarikhari', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  const html = await res.text();
  const regex = /https:\/\/yt3\.googleusercontent\.com\/[a-zA-Z0-9_\-=]+/g;
  const matches = [...new Set(html.match(regex) || [])];
  console.log('Found matches:', matches.length);
  matches.forEach(m => console.log(' ', m));
}
test();
