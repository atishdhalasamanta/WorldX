const res = await fetch('https://en.wikipedia.org/w/api.php?action=query&titles=Nooran_Sisters&prop=pageimages|images&format=json&pithumbsize=1000', {
  headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
});
const data = await res.json();
console.log(JSON.stringify(data, null, 2));
