const testUrls = {
  "Yasser Desai": "https://www.youtube.com/@YasserDesaiOriginals",
  "Sultana Nooran": "https://www.youtube.com/@sultanaNooran1313"
};

for (const [artist, url] of Object.entries(testUrls)) {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  });
  console.log(artist, 'status:', res.status, 'url:', res.url);
  const html = await res.text();
  const allMatches = [...new Set(html.match(/https:\/\/yt3\.googleusercontent\.com\/[a-zA-Z0-9_\-=]+/g) || [])];
  console.log(artist, 'matches:', allMatches.length);
  if (allMatches.length) console.log(allMatches.slice(0, 3));
}
