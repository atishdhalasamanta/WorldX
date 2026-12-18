import fs from 'fs';

const targetArtists = [
  'Aditya G Nair', 'Aditya Rikhari', 'Akasa Singh', 'Chinmayi Sripada',
  'Faheem Abdullah', 'Hansika Pareek', 'K.S. Chithra', 'Kushagra Thakur',
  'Maahi Mukherjee', 'Mitraz', 'Noor Chahal', 'Payal Dev', 'Ritviz',
  'Ronkini Gupta', 'Shweta Mohan', 'Sujatha Mohan', 'Sultana Nooran',
  'Tanya Kakkar', 'Varun Jain', 'Yasser Desai', 'Zaeden',
  'Bring Me The Horizon', 'Dave', 'Enrique Iglesias', 'Jelly Roll',
  'Latto', 'Pharrell Williams', 'Pierce The Veil', 'Ricky Martin',
  'Sleep Token', 'Stormzy', 'Tems', 'The Kid LAROI'
];

async function searchWikiDirect(term) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(term)}&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.query?.search || [];
  } catch (e) {
    return [];
  }
}

async function getPageDetails(title) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages|info&exintro=1&explaintext=1&piprop=original|thumbnail&pithumbsize=1200&inprop=url&titles=${encodeURIComponent(title)}&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
    });
    if (!res.ok) return null;
    const data = await res.json();
    const pages = data?.query?.pages;
    const pageId = Object.keys(pages || {})[0];
    if (!pageId || pageId === '-1') return null;
    return pages[pageId];
  } catch (e) {
    return null;
  }
}

async function run() {
  const map = {};
  for (const name of targetArtists) {
    await new Promise(r => setTimeout(r, 200)); // avoid rate limit
    let search = await searchWikiDirect(name);
    if (!search.length) {
      search = await searchWikiDirect(`${name} singer`);
    }
    const match = search[0];
    if (match) {
      const details = await getPageDetails(match.title);
      map[name] = {
        title: match.title,
        url: details?.fullurl,
        extract: details?.extract,
        image: details?.original?.source || details?.thumbnail?.source || null
      };
      console.log(`[OK] ${name} -> ${match.title} (Image: ${map[name].image ? 'YES' : 'NO'})`);
    } else {
      map[name] = null;
      console.log(`[MISS] ${name}`);
    }
  }
  fs.writeFileSync('tunex/scripts/wiki_data_fixed.json', JSON.stringify(map, null, 2));
  console.log('Saved tunex/scripts/wiki_data_fixed.json');
}

run();
