const files = [
  'File:Sujatha.jpg',
  'File:Sujatha mohan.JPG',
  'File:K S Chithra.jpg',
  'File:K.S.Chithra Jan 2015 03.jpg',
  'File:SwethaMohan.jpg',
  'File:Swetha.jpg',
  'File:Yasser Desai.jpg',
  'File:YasserDesai.jpg',
  'File:Bring Me the Horizon 015.jpg',
  'File:Santan Dave.jpg',
  'File:Enrique Iglesias 2010.jpg',
  'File:Mulatto 1.png',
  'File:PHARRELL WILLIAMS by foto di matti.jpg',
  'File:Ricky Martin Golden Globe Awards 2018.jpg',
  'File:Sleep Token Vessel Tech-Fest 2018.jpg',
  'File:Stormzy Lagos 2015.jpg',
  'File:Tems on NdaniTV Sessions Jan 2019.jpg',
  'File:The Kid Laroi 2022.png'
];

async function getLiveUrls() {
  const titles = files.join('|');
  const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles)}&prop=imageinfo&iiprop=url&format=json`;
  const res = await fetch(endpoint, {
    headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
  });
  const data = await res.json();
  const pages = data.query?.pages || {};
  for (const [id, p] of Object.entries(pages)) {
    console.log(p.title, '=>', p.imageinfo?.[0]?.url);
  }
}

getLiveUrls();
