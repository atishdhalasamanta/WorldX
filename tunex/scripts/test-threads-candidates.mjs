import fs from 'fs';

// Let's test the potential active modern artists for Threads:
const candidateThreads = [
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
  { name: 'Seedhe Maut', handle: 'seedhemaut' },
  { name: 'Shibani Kashyap', handle: 'shibanikashyap' },
  { name: 'Shubh', handle: 'shubhworldwide' },
  { name: 'Sidhu Moose Wala', handle: 'sidhu_moosewala' },
  { name: 'Sona Mohapatra', handle: 'sonamohapatra' },
  { name: 'Suresh Wadkar', handle: 'sureshwadkarofficial' },
  { name: 'Talwiinder', handle: 'talwiinder' },
  { name: 'Tanishk Bagchi', handle: 'tanishkbagchi' },
  { name: 'Tupac Shakur', handle: '2pac' },
  { name: 'Aditya A', handle: 'adityaa.music' }
];

async function checkUrl(url) {
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });
    return { status: res.status, ok: res.status === 200 };
  } catch (err) {
    return { status: 0, ok: false, error: err.message };
  }
}

console.log('Testing candidates...');
for (const c of candidateThreads) {
  const url = `https://www.threads.net/@${c.handle}`;
  const res = await checkUrl(url);
  console.log(`${c.name.padEnd(20)}: @${c.handle.padEnd(22)} -> HTTP ${res.status}`);
  await new Promise(r => setTimeout(r, 200));
}
