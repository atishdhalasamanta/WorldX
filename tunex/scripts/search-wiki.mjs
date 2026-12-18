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

async function searchWikipedia(term) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(term)}&format=json&origin=*`;
    const res = await fetch(url, { headers: { 'User-Agent': 'TuneXBot/1.0' } });
    const data = await res.json();
    return data?.query?.search?.[0] || null;
  } catch (e) {
    return null;
  }
}

async function getWikiPageDetails(title) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages|info&exintro=1&explaintext=1&piprop=original|thumbnail&pithumbsize=1000&inprop=url&titles=${encodeURIComponent(title)}&format=json&origin=*`;
    const res = await fetch(url, { headers: { 'User-Agent': 'TuneXBot/1.0' } });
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
  const results = {};
  for (const name of targetArtists) {
    const queryTerm = ['Dave', 'Stormzy', 'Tems', 'Latto', 'Mitraz', 'Zaeden'].includes(name) 
      ? `${name} rapper singer musician`
      : name;
    console.log(`Searching for: ${name}...`);
    const searchRes = await searchWikipedia(queryTerm);
    if (searchRes) {
      const details = await getWikiPageDetails(searchRes.title);
      results[name] = {
        wikiTitle: searchRes.title,
        snippet: searchRes.snippet,
        extract: details?.extract?.slice(0, 500) || '',
        originalImage: details?.original?.source || details?.thumbnail?.source || null,
        pageUrl: details?.fullurl || null
      };
      console.log(`  -> Found: ${searchRes.title} | Image: ${details?.original?.source ? 'YES' : 'NO'}`);
    } else {
      results[name] = null;
      console.log(`  -> NOT FOUND on Wikipedia`);
    }
  }
  fs.writeFileSync('tunex/scripts/wiki_search_results.json', JSON.stringify(results, null, 2));
  console.log('Saved wiki_search_results.json');
}

run();
