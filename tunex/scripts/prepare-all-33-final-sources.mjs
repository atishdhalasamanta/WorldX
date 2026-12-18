import fs from 'fs';

// 1. YouTube Channels for Artists
const ytChannels = {
  "Aditya G Nair": "@Adityanairproduction",
  "Aditya Rikhari": "@adityarikhari",
  "Akasa Singh": "@AKASAsingofficial",
  "Chinmayi Sripada": "@chinmayisripada",
  "Faheem Abdullah": "@faheemabdullahworld",
  "Hansika Pareek": "@hansikaapareek",
  "Kushagra Thakur": "@HindustaniSingerKushagra",
  "Maahi Mukherjee": "@Maahi_Official",
  "Mitraz": "@MITRAZ",
  "Noor Chahal": "@noorchahal_",
  "Payal Dev": "@PayalDevOfficial",
  "Ritviz": "@ritvizji",
  "Ronkini Gupta": "@ronkinigupta",
  "Zaeden": "@zaedenmusic",
  "Jelly Roll": "@JellyRoll",
  "Bring Me The Horizon": "@BringMeTheHorizon",
  "Dave": "@santandave",
  "Enrique Iglesias": "@enriqueiglesias",
  "Latto": "@Latto777",
  "Pharrell Williams": "@Pharrell",
  "Pierce The Veil": "@piercetheveil",
  "Ricky Martin": "@rickymartin",
  "Sleep Token": "@SleepToken",
  "Stormzy": "@stormzy",
  "Tems": "@temsbaby",
  "The Kid LAROI": "@thekidlaroi"
};

// 2. Query Wikimedia for canonical URLs of files
const commonsFileQueries = [
  'File:K S Chithra.jpg',
  'File:K.S.Chithra Jan 2015 03.jpg',
  'File:K.S.Chithra Jan 2015 04.jpg',
  'File:SwethaMohan.jpg',
  'File:Swetha.jpg',
  'File:Shweta Mohan.jpg',
  'File:Sujatha.jpg',
  'File:Sujatha@Tewiki11.jpg',
  'File:Sujatha mohan.JPG',
  'File:Yasser Desai.jpg',
  'File:YasserDesai.jpg',
  'File:Chinmayi at 2009.jpg',
  'File:Chinmayi Sripada.JPG'
];

async function getCommonsUrls(files) {
  const titles = files.join('|');
  const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(titles)}&prop=imageinfo&iiprop=url&format=json`;
  const res = await fetch(endpoint, {
    headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
  });
  const data = await res.json();
  const pages = data.query?.pages || {};
  const map = {};
  for (const [id, p] of Object.entries(pages)) {
    if (p.imageinfo?.[0]?.url) {
      map[p.title] = p.imageinfo[0].url;
    }
  }
  return map;
}

// Helper to fetch channel assets from YouTube
async function getYouTubeAssets(handle) {
  try {
    const res = await fetch(`https://www.youtube.com/${handle}`, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
      }
    });
    if (!res.ok) return null;
    const html = await res.text();

    const avatarMatch = html.match(/https:\/\/yt3\.googleusercontent\.com\/[a-zA-Z0-9_\-=]+/g) || [];
    const avatars = avatarMatch.filter(m => m.includes('s900') || m.includes('s800'));
    const avatar = avatars[0] || avatarMatch[0] || null;

    const bannerMatch = avatarMatch.filter(m => m.includes('w2560') || m.includes('w2120') || m.includes('w1060') || m.includes('fcrop64'));
    let banner = null;
    if (bannerMatch[0]) {
      const base = bannerMatch[0].split('=')[0];
      banner = `${base}=w2120`;
    }

    const videoMatches = [...new Set(html.match(/\/vi\/([a-zA-Z0-9_\-]+)\//g) || [])];
    let cover = null;
    if (videoMatches.length > 0) {
      const vidId = videoMatches[0].replace(/\/vi\/|\//g, '');
      cover = `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg`;
    }

    return { avatar, banner, cover };
  } catch (err) {
    console.error(`Error fetching YT for ${handle}:`, err.message);
    return null;
  }
}

async function prepareSources() {
  console.log('Querying Commons canonical URLs...');
  const commonsMap = await getCommonsUrls(commonsFileQueries);
  console.log('Got', Object.keys(commonsMap).length, 'Commons URLs');

  console.log('Querying YouTube channel assets...');
  const ytAssets = {};
  for (const [artist, handle] of Object.entries(ytChannels)) {
    ytAssets[artist] = await getYouTubeAssets(handle);
    console.log(`  ${artist}: avatar=${!!ytAssets[artist]?.avatar}, banner=${!!ytAssets[artist]?.banner}, cover=${!!ytAssets[artist]?.cover}`);
  }

  // Final mapping for each artist
  const finalImageSources = {};

  // Aditya G Nair
  finalImageSources["Aditya G Nair"] = {
    photo: ytAssets["Aditya G Nair"].avatar,
    banner: ytAssets["Aditya G Nair"].banner,
    cover: ytAssets["Aditya G Nair"].cover
  };

  // Aditya Rikhari
  finalImageSources["Aditya Rikhari"] = {
    photo: ytAssets["Aditya Rikhari"].avatar,
    banner: ytAssets["Aditya Rikhari"].banner,
    cover: ytAssets["Aditya Rikhari"].cover
  };

  // Akasa Singh
  finalImageSources["Akasa Singh"] = {
    photo: ytAssets["Akasa Singh"].avatar,
    banner: ytAssets["Akasa Singh"].banner,
    cover: ytAssets["Akasa Singh"].cover
  };

  // Chinmayi Sripada
  finalImageSources["Chinmayi Sripada"] = {
    photo: commonsMap['File:Chinmayi Sripada.JPG'],
    banner: commonsMap['File:Chinmayi at 2009.jpg'],
    cover: ytAssets["Chinmayi Sripada"].avatar || commonsMap['File:Chinmayi Sripada.JPG']
  };

  // Faheem Abdullah
  finalImageSources["Faheem Abdullah"] = {
    photo: ytAssets["Faheem Abdullah"].avatar,
    banner: ytAssets["Faheem Abdullah"].banner,
    cover: ytAssets["Faheem Abdullah"].cover
  };

  // Hansika Pareek
  finalImageSources["Hansika Pareek"] = {
    photo: ytAssets["Hansika Pareek"].avatar,
    banner: ytAssets["Hansika Pareek"].banner,
    cover: ytAssets["Hansika Pareek"].cover
  };

  // K.S. Chithra
  finalImageSources["K.S. Chithra"] = {
    photo: commonsMap['File:K S Chithra.jpg'],
    banner: commonsMap['File:K.S.Chithra Jan 2015 03.jpg'],
    cover: commonsMap['File:K.S.Chithra Jan 2015 04.jpg']
  };

  // Kushagra Thakur
  finalImageSources["Kushagra Thakur"] = {
    photo: ytAssets["Kushagra Thakur"].avatar,
    banner: ytAssets["Kushagra Thakur"].banner,
    cover: ytAssets["Kushagra Thakur"].cover
  };

  // Maahi Mukherjee
  finalImageSources["Maahi Mukherjee"] = {
    photo: ytAssets["Maahi Mukherjee"].avatar,
    banner: ytAssets["Maahi Mukherjee"].banner,
    cover: ytAssets["Maahi Mukherjee"].cover
  };

  // Mitraz
  finalImageSources["Mitraz"] = {
    photo: ytAssets["Mitraz"].avatar,
    banner: ytAssets["Mitraz"].banner,
    cover: ytAssets["Mitraz"].cover
  };

  // Noor Chahal
  finalImageSources["Noor Chahal"] = {
    photo: ytAssets["Noor Chahal"].avatar,
    banner: ytAssets["Noor Chahal"].banner,
    cover: ytAssets["Noor Chahal"].cover
  };

  // Payal Dev
  finalImageSources["Payal Dev"] = {
    photo: ytAssets["Payal Dev"].avatar,
    banner: ytAssets["Payal Dev"].banner,
    cover: ytAssets["Payal Dev"].cover
  };

  // Ritviz
  finalImageSources["Ritviz"] = {
    photo: ytAssets["Ritviz"].avatar,
    banner: ytAssets["Ritviz"].banner,
    cover: ytAssets["Ritviz"].cover
  };

  // Ronkini Gupta
  finalImageSources["Ronkini Gupta"] = {
    photo: ytAssets["Ronkini Gupta"].avatar,
    banner: ytAssets["Ronkini Gupta"].banner,
    cover: ytAssets["Ronkini Gupta"].cover
  };

  // Shweta Mohan
  finalImageSources["Shweta Mohan"] = {
    photo: commonsMap['File:SwethaMohan.jpg'],
    banner: commonsMap['File:Swetha.jpg'],
    cover: commonsMap['File:Shweta Mohan.jpg']
  };

  // Sujatha Mohan
  finalImageSources["Sujatha Mohan"] = {
    photo: commonsMap['File:Sujatha.jpg'],
    banner: commonsMap['File:Sujatha@Tewiki11.jpg'],
    cover: commonsMap['File:Sujatha mohan.JPG']
  };

  // Sultana Nooran
  finalImageSources["Sultana Nooran"] = {
    photo: "https://i.ytimg.com/vi/Pt0nqbSJiEE/hqdefault.jpg",
    banner: "https://i.ytimg.com/vi/2y9Fp4ocBWg/hqdefault.jpg",
    cover: "https://i.ytimg.com/vi/PqyHjFvIuXU/hqdefault.jpg" // MTV Sound Trippin Tung Tung
  };

  // Tanya Kakkar
  finalImageSources["Tanya Kakkar"] = {
    photo: null,
    banner: null,
    cover: null
  };

  // Varun Jain
  finalImageSources["Varun Jain"] = {
    photo: "https://c.saavncdn.com/artists/Varun_Jain_001_20241118065126_500x500.jpg",
    banner: "https://i.ytimg.com/vi/g5WZLO8BAC8/hqdefault.jpg",
    cover: "https://i.ytimg.com/vi/VjynoL4zEVw/hqdefault.jpg"
  };

  // Yasser Desai
  finalImageSources["Yasser Desai"] = {
    photo: commonsMap['File:Yasser Desai.jpg'],
    banner: commonsMap['File:YasserDesai.jpg'],
    cover: ytAssets["Akasa Singh"] ? "https://i.ytimg.com/vi/CB5e4Lhno0k/hqdefault.jpg" : null // Makhna song thumbnail
  };

  // Zaeden
  finalImageSources["Zaeden"] = {
    photo: ytAssets["Zaeden"].avatar,
    banner: ytAssets["Zaeden"].banner,
    cover: ytAssets["Zaeden"].cover
  };

  // Bring Me The Horizon
  finalImageSources["Bring Me The Horizon"] = {
    photo: ytAssets["Bring Me The Horizon"].avatar,
    banner: ytAssets["Bring Me The Horizon"].banner,
    cover: ytAssets["Bring Me The Horizon"].cover
  };

  // Dave
  finalImageSources["Dave"] = {
    photo: ytAssets["Dave"].avatar,
    banner: ytAssets["Dave"].banner,
    cover: ytAssets["Dave"].cover
  };

  // Enrique Iglesias
  finalImageSources["Enrique Iglesias"] = {
    photo: ytAssets["Enrique Iglesias"].avatar,
    banner: ytAssets["Enrique Iglesias"].banner,
    cover: ytAssets["Enrique Iglesias"].cover
  };

  // Jelly Roll
  finalImageSources["Jelly Roll"] = {
    photo: ytAssets["Jelly Roll"].avatar,
    banner: ytAssets["Jelly Roll"].banner,
    cover: ytAssets["Jelly Roll"].cover
  };

  // Latto
  finalImageSources["Latto"] = {
    photo: ytAssets["Latto"].avatar,
    banner: ytAssets["Latto"].banner,
    cover: ytAssets["Latto"].cover
  };

  // Pharrell Williams
  finalImageSources["Pharrell Williams"] = {
    photo: ytAssets["Pharrell Williams"].avatar,
    banner: ytAssets["Pharrell Williams"].banner,
    cover: ytAssets["Pharrell Williams"].cover
  };

  // Pierce The Veil
  finalImageSources["Pierce The Veil"] = {
    photo: ytAssets["Pierce The Veil"].avatar,
    banner: ytAssets["Pierce The Veil"].banner,
    cover: ytAssets["Pierce The Veil"].cover
  };

  // Ricky Martin
  finalImageSources["Ricky Martin"] = {
    photo: ytAssets["Ricky Martin"].avatar,
    banner: ytAssets["Ricky Martin"].banner,
    cover: ytAssets["Ricky Martin"].cover
  };

  // Sleep Token
  finalImageSources["Sleep Token"] = {
    photo: ytAssets["Sleep Token"].avatar,
    banner: ytAssets["Sleep Token"].banner,
    cover: ytAssets["Sleep Token"].cover
  };

  // Stormzy
  finalImageSources["Stormzy"] = {
    photo: ytAssets["Stormzy"].avatar,
    banner: ytAssets["Stormzy"].banner,
    cover: ytAssets["Stormzy"].cover
  };

  // Tems
  finalImageSources["Tems"] = {
    photo: ytAssets["Tems"].avatar,
    banner: ytAssets["Tems"].banner,
    cover: ytAssets["Tems"].cover
  };

  // The Kid LAROI
  finalImageSources["The Kid LAROI"] = {
    photo: ytAssets["The Kid LAROI"].avatar,
    banner: ytAssets["The Kid LAROI"].banner,
    cover: ytAssets["The Kid LAROI"].cover
  };

  fs.writeFileSync('tunex/scripts/final_verified_sources.json', JSON.stringify(finalImageSources, null, 2));
  console.log('Saved final_verified_sources.json');
}

prepareSources();
