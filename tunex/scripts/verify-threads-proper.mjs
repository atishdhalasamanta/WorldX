import fs from 'fs';

const candidates = {
  "Pharrell Williams": "https://www.threads.net/@pharrell",
  "Enrique Iglesias": "https://www.threads.net/@enriqueiglesias",
  "Ricky Martin": "https://www.threads.net/@ricky_martin",
  "Bring Me The Horizon": "https://www.threads.net/@bmthofficial",
  "Jelly Roll": "https://www.threads.net/@jellyroll615",
  "Latto": "https://www.threads.net/@latto777",
  "The Kid LAROI": "https://www.threads.net/@thekidlaroi",
  "Tems": "https://www.threads.net/@temsbaby",
  "Stormzy": "https://www.threads.net/@stormzy",
  "Pierce The Veil": "https://www.threads.net/@piercetheveil",
  "Dave": "https://www.threads.net/@santandave",
  "Sleep Token": "https://www.threads.net/@sleep_token",
  "Aditya Rikhari": "https://www.threads.net/@adityarikhari",
  "Akasa Singh": "https://www.threads.net/@akasasingh",
  "Chinmayi Sripada": "https://www.threads.net/@chinmayisripada",
  "Faheem Abdullah": "https://www.threads.net/@faheemabdullahworld",
  "Hansika Pareek": "https://www.threads.net/@hansikapareek",
  "Kushagra Thakur": "https://www.threads.net/@kushagra_thakur",
  "Maahi Mukherjee": "https://www.threads.net/@maahiforyou",
  "Mitraz": "https://www.threads.net/@mitrazmusic",
  "Noor Chahal": "https://www.threads.net/@noorchahal_",
  "Payal Dev": "https://www.threads.net/@payaldevofficial",
  "Ritviz": "https://www.threads.net/@vizdumb",
  "Ronkini Gupta": "https://www.threads.net/@guptaronkini",
  "Shweta Mohan": "https://www.threads.net/@shwetamohanmusic",
  "Sujatha Mohan": "https://www.threads.net/@sujathamohanofficial",
  "Varun Jain": "https://www.threads.net/@varun_wave",
  "Yasser Desai": "https://www.threads.net/@yasserdesai",
  "Zaeden": "https://www.threads.net/@zaeden",
  "K.S. Chithra": "https://www.threads.net/@kschithra",
  "Aditya G Nair": "https://www.threads.net/@adityanairproduction"
};

async function testThreads() {
  const verified = {};
  for (const [artist, url] of Object.entries(candidates)) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
        }
      });
      if (res.ok) {
        const text = await res.text();
        const titleMatch = text.match(/<title>([^<]+)<\/title>/i);
        const title = titleMatch ? titleMatch[1] : '';
        // If profile exists, title typically contains "(@handle) on Threads" or artist name
        if (title && !title.includes('Page Not Found') && !title.includes('Error')) {
          console.log(`[VALID] ${artist}: ${url} -> ${title}`);
          verified[artist] = url;
        } else {
          console.log(`[INVALID/NOT FOUND] ${artist}: ${url} -> ${title}`);
        }
      } else {
        console.log(`[HTTP ${res.status}] ${artist}: ${url}`);
      }
    } catch (e) {
      console.log(`[ERROR] ${artist}: ${e.message}`);
    }
    // Respectful delay between requests
    await new Promise(r => setTimeout(r, 1000));
  }

  fs.writeFileSync('tunex/scripts/verified_threads_clean.json', JSON.stringify(verified, null, 2));
  console.log(`Saved ${Object.keys(verified).length} verified Threads accounts.`);
}

testThreads();
