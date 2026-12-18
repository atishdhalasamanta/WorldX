import fs from 'fs';

const candidates = [
  { name: 'Anuv Jain', handle: 'anuvjain' },
  { name: 'AP Dhillon', handle: 'apdhillon' },
  { name: 'AP Dhillon', handle: 'ap.dhillxn' },
  { name: 'BLACKPINK', handle: 'blackpinkofficial' },
  { name: 'BTS', handle: 'bts.bighitofficial' },
  { name: 'Falguni Pathak', handle: 'falgunipathak12' },
  { name: 'Florence Welch', handle: 'florence' },
  { name: 'Karan Aujla', handle: 'karanaujla_official' },
  { name: 'Karan Aujla', handle: 'karanaujla' },
  { name: 'KR$NA', handle: 'realkrsna' },
  { name: 'Lucky Ali', handle: 'officialluckyali' },
  { name: 'Manoj Muntashir', handle: 'manojmuntashir' },
  { name: 'Prateek Kuhad', handle: 'prateekkuhad' },
  { name: 'Rito Riba', handle: 'ritoriba' },
  { name: 'SANAM', handle: 'sanamband' },
  { name: 'Sanju Rathod', handle: 'sanjurathod_official' },
  { name: 'Sanju Rathod', handle: 'sanjurathod.ome' },
  { name: 'Seedhe Maut', handle: 'seedhemaut' },
  { name: 'Shibani Kashyap', handle: 'shibanikashyap' },
  { name: 'Shubh', handle: 'shubhworldwide' },
  { name: 'Sidhu Moose Wala', handle: 'sidhu_moosewala' },
  { name: 'Sona Mohapatra', handle: 'sonamohapatra' },
  { name: 'Suresh Wadkar', handle: 'sureshwadkarofficial' },
  { name: 'Talwiinder', handle: 'talwiinder' },
  { name: 'Tanishk Bagchi', handle: 'tanishkbagchi' },
  { name: 'Tupac Shakur', handle: '2pac' },
  { name: 'Aditya A', handle: 'adityaa.music' },
  { name: 'Aditya A', handle: 'aditya.sirsa' }
];

async function checkDetails(c) {
  const url = `https://www.threads.net/@${c.handle}`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });
    const html = await res.text();
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() || '';
    const desc = html.match(/<meta property="og:description" content="([^"]+)"/i)?.[1] || 
                 html.match(/<meta name="description" content="([^"]+)"/i)?.[1] || '';
    return { name: c.name, handle: c.handle, title, desc, ok: !title.toLowerCase().includes('page not found') && !title.toLowerCase().includes('threads') };
  } catch (e) {
    return { name: c.name, handle: c.handle, error: e.message, ok: false };
  }
}

console.log('Fetching meta tags for candidate threads...');
for (const c of candidates) {
  const info = await checkDetails(c);
  console.log(`${info.name.padEnd(18)} (@${info.handle.padEnd(20)}): Title="${info.title}" | Desc="${info.desc.slice(0, 60)}"`);
  await new Promise(r => setTimeout(r, 150));
}
