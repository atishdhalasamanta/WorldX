import fs from 'fs';

const candidates = [
  { name: "Anuv Jain", url: "https://www.threads.net/@anuvjain" },
  { name: "AP Dhillon", url: "https://www.threads.net/@ap.dhillxn" },
  { name: "BLACKPINK", url: "https://www.threads.net/@blackpinkofficial" },
  { name: "BTS", url: "https://www.threads.net/@bts.bighitofficial" },
  { name: "Florence Welch", url: "https://www.threads.net/@florence" },
  { name: "Karan Aujla", url: "https://www.threads.net/@karanaujla" },
  { name: "KR$NA", url: "https://www.threads.net/@realkrsna" },
  { name: "Lucky Ali", url: "https://www.threads.net/@officialluckyali" },
  { name: "Manoj Muntashir", url: "https://www.threads.net/@manojmuntashir" },
  { name: "Prateek Kuhad", url: "https://www.threads.net/@prateekkuhad" },
  { name: "SANAM", url: "https://www.threads.net/@sanamband" },
  { name: "Seedhe Maut", url: "https://www.threads.net/@seedhemaut" },
  { name: "Shubh", url: "https://www.threads.net/@shubhworldwide" },
  { name: "Sidhu Moose Wala", url: "https://www.threads.net/@sidhu_moosewala" },
  { name: "Sona Mohapatra", url: "https://www.threads.net/@sonamohapatra" },
  { name: "Talwiinder", url: "https://www.threads.net/@talwiinder" },
  { name: "Tanishk Bagchi", url: "https://www.threads.net/@tanishk_bagchi" },
  { name: "Tupac Shakur", url: "https://www.threads.net/@2pac" },
  { name: "Falguni Pathak", url: "https://www.threads.net/@falgunipathak12" },
  { name: "Shibani Kashyap", url: "https://www.threads.net/@shibanikashyap" },
  { name: "Aditya A", url: "https://www.threads.net/@aditya.sirsa" },
  { name: "Rito Riba", url: "https://www.threads.net/@rito.96" },
  { name: "Sanju Rathod", url: "https://www.threads.net/@sanjurathod07" },
  // Non-Threads candidate links:
  { name: "Pankaj Udhas - YT", url: "https://www.youtube.com/@Pankajkudhas" },
  { name: "Pankaj Udhas - FB", url: "https://www.facebook.com/pankaj.udhas" },
  { name: "Pankaj Udhas - IG", url: "https://www.instagram.com/pankajkudhas" },
  { name: "Pankaj Udhas - TW", url: "https://twitter.com/PankajKudhas" },
  { name: "S. P. Balasubrahmanyam - WEB", url: "https://spbindia.com/" },
  { name: "Aditya A - TW", url: "https://x.com/sg_aditya" }
];

async function checkUrl(item) {
  try {
    const res = await fetch(item.url, {
      method: 'HEAD',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    return { name: item.name, url: item.url, status: res.status, ok: res.status >= 200 && res.status < 400 };
  } catch (err) {
    // If HEAD fails, try GET
    try {
      const res = await fetch(item.url, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });
      return { name: item.name, url: item.url, status: res.status, ok: res.status >= 200 && res.status < 400 };
    } catch (e2) {
      return { name: item.name, url: item.url, status: 0, ok: false, error: e2.message };
    }
  }
}

console.log('Testing candidates...');
const results = [];
for (const item of candidates) {
  const r = await checkUrl(item);
  console.log(`${r.name.padEnd(30)}: ${r.status} -> ${r.ok ? 'OK' : 'FAIL'} (${r.url})`);
  results.push(r);
  await new Promise(res => setTimeout(res, 150));
}

fs.writeFileSync('tunex/scripts/candidate_probe_results.json', JSON.stringify(results, null, 2));
