import fs from 'fs';

const artists = [
  "Aditya G Nair", "Aditya Rikhari", "Akasa Singh", "Chinmayi Sripada",
  "Faheem Abdullah", "Hansika Pareek", "K.S. Chithra", "Kushagra Thakur",
  "Maahi Mukherjee", "Mitraz", "Noor Chahal", "Payal Dev", "Ritviz",
  "Ronkini Gupta", "Shweta Mohan", "Sujatha Mohan", "Sultana Nooran",
  "Tanya Kakkar", "Varun Jain", "Yasser Desai", "Zaeden",
  "Bring Me The Horizon", "Dave", "Enrique Iglesias", "Jelly Roll",
  "Latto", "Pharrell Williams", "Pierce The Veil", "Ricky Martin",
  "Sleep Token", "Stormzy", "Tems", "The Kid LAROI"
];

async function searchCommonsImages(term) {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(term)}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|size|mime|dimensions&format=json`;
    const res = await fetch(url, { headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' } });
    if (!res.ok) return [];
    const data = await res.json();
    const pages = data?.query?.pages || {};
    return Object.values(pages)
      .map(p => ({
        title: p.title,
        url: p.imageinfo?.[0]?.url,
        width: p.imageinfo?.[0]?.width,
        height: p.imageinfo?.[0]?.height,
        mime: p.imageinfo?.[0]?.mime,
      }))
      .filter(img => img.url && (img.mime === 'image/jpeg' || img.mime === 'image/png' || img.mime === 'image/webp') && !img.url.endsWith('.svg'));
  } catch (e) {
    return [];
  }
}

async function run() {
  const map = {};
  for (const name of artists) {
    await new Promise(r => setTimeout(r, 150));
    const query = name === 'Dave' ? 'Santan Dave' : name === 'Sleep Token' ? 'Sleep Token band' : name;
    const images = await searchCommonsImages(query);
    map[name] = images;
    console.log(`[${name}]: Found ${images.length} images`);
  }
  fs.writeFileSync('tunex/scripts/commons_candidate_images.json', JSON.stringify(map, null, 2));
  console.log('Saved tunex/scripts/commons_candidate_images.json');
}

run();
