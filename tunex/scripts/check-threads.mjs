import fs from 'fs';

const artists = JSON.parse(fs.readFileSync('tunex/scripts/current_target_33_db_state.json', 'utf8'));

const threadCandidates = {};
for (const a of artists) {
  if (a.instagram_url) {
    const handle = a.instagram_url.split('instagram.com/')[1]?.replace(/\/+$/, '')?.replace(/^@/, '');
    if (handle) {
      threadCandidates[a.name] = `https://www.threads.net/@${handle}`;
    }
  }
}

async function checkThreads() {
  const verifiedThreads = {};
  for (const [artist, url] of Object.entries(threadCandidates)) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
        }
      });
      console.log(artist, url, 'status:', res.status);
      if (res.ok) {
        const text = await res.text();
        // Check if page actually found a profile or 404/not found in title
        if (!text.includes('Page Not Found') && !text.includes('Sorry, this page isn\'t available')) {
          verifiedThreads[artist] = url;
          console.log('  -> VERIFIED THREADS:', artist, url);
        }
      }
    } catch (e) {
      console.log(artist, 'error:', e.message);
    }
    await new Promise(r => setTimeout(r, 200));
  }

  fs.writeFileSync('tunex/scripts/verified_threads.json', JSON.stringify(verifiedThreads, null, 2));
}

checkThreads();
