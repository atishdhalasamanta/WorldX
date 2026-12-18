const res = await fetch('https://www.youtube.com/@adityarikhari/videos', {
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
});
const html = await res.text();
const ytimg = [...new Set(html.match(/https:\/\/i\.ytimg\.com\/[^\"]+/g) || [])];
console.log('ytimg count:', ytimg.length);
console.log('ytimg sample:', ytimg.slice(0, 5));
