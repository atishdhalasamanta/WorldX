import fs from 'fs';

const commonsData = JSON.parse(fs.readFileSync('tunex/scripts/commons_candidate_images.json', 'utf8'));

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

    // 1. Avatar
    const avatarMatch = html.match(/https:\/\/yt3\.googleusercontent\.com\/[a-zA-Z0-9_\-=]+/g) || [];
    const avatars = avatarMatch.filter(m => m.includes('s900') || m.includes('s800'));
    const avatar = avatars[0] || avatarMatch[0] || null;

    // 2. Banner
    // Strip =w... and use clean base or =w2120
    const bannerMatch = avatarMatch.filter(m => m.includes('w2560') || m.includes('w2120') || m.includes('w1060') || m.includes('fcrop64'));
    let banner = null;
    if (bannerMatch[0]) {
      const base = bannerMatch[0].split('=')[0];
      banner = `${base}=w2120`;
    }

    // 3. First video thumbnail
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

async function collectAllImages() {
  const images = {};

  // YouTube handle mapping for artists relying on channel assets
  const ytMapping = {
    "Aditya G Nair": "@Adityanairproduction",
    "Aditya Rikhari": "@adityarikhari",
    "Akasa Singh": "@AKASAsingofficial",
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
    "Jelly Roll": "@JellyRoll"
  };

  console.log('Fetching YouTube assets...');
  for (const [artist, handle] of Object.entries(ytMapping)) {
    console.log('Fetching YT assets for', artist, handle);
    const yt = await getYouTubeAssets(handle);
    images[artist] = yt;
  }

  // Commons mappings
  // Akasa Singh
  images["Akasa Singh"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/9/95/Akasa-Singh-grace-the-premiere-of-Air-Courting-A-Legend_%28cropped%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: images["Akasa Singh"]?.banner || "https://upload.wikimedia.org/wikipedia/commons/a/a8/Akasa-Singh-grace-the-Zoom-Holi-Party-2018.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/7/73/Akasa_Singh_at_Babubhai_Kanchwala_and_Dr._Aasshna_Kanchwala%E2%80%99s_Eid_celebrations_2023.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Chinmayi Sripada
  images["Chinmayi Sripada"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/0/0c/Chinmayi_Sripada.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/b/b5/Chinmayi_at_2009.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/c/c9/Chinmayi.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // K.S. Chithra
  images["K.S. Chithra"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/3/35/K_S_Chithra.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/a/a9/K.S.Chithra_Jan_2015_03.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/5/5a/K.S.Chithra_Jan_2015_04.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Shweta Mohan
  images["Shweta Mohan"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/7/71/SwethaMohan.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/6/63/Swetha.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/d/d3/Shweta_Mohan.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Sujatha Mohan
  images["Sujatha Mohan"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/e/ed/Sujatha.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/8/8e/Sujatha_mohan.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/7/7b/Sujatha_mohan_on_stage_%28cropped%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Sultana Nooran
  images["Sultana Nooran"] = {
    photo: "https://i.ytimg.com/vi/Pt0nqbSJiEE/hqdefault.jpg",
    banner: "https://i.ytimg.com/vi/2y9Fp4ocBWg/hqdefault.jpg",
    cover: "https://i.ytimg.com/vi/c_r_c57G3_4/hqdefault.jpg"
  };

  // Varun Jain
  images["Varun Jain"] = {
    photo: "https://c.saavncdn.com/artists/Varun_Jain_001_20241118065126_500x500.jpg",
    banner: "https://i.ytimg.com/vi/g5WZLO8BAC8/hqdefault.jpg",
    cover: "https://i.ytimg.com/vi/VjynoL4zEVw/hqdefault.jpg"
  };

  // Yasser Desai
  images["Yasser Desai"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/a/af/Yasser_Desai.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/7/71/YasserDesai.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://yt3.googleusercontent.com/NkqtqWGWlB8Uh6YxHhqIgBn7JtrBVj9FnaLzBAlBsFCHqaeK7KIgOchouK2I1bWRlp7uQE3j=s900-c-k-c0x00ffffff-no-rj"
  };

  // Bring Me The Horizon
  images["Bring Me The Horizon"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/9/95/Bring_Me_the_Horizon_015.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/0/0e/2023_Rock_im_Park_-_Bring_Me_The_Horizon_-_by_2eight_-_7DS4811.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/5/5d/Bring_Me_The_Horizon_on_Mystic_Festival_2024.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Dave
  images["Dave"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/2/27/Santan_Dave.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/b/b3/Santan_Dave_%28cropped%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/b/bc/Dave%2C_Boston_Psychodrama_Tour_2019.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Enrique Iglesias
  images["Enrique Iglesias"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/d/d4/Enrique_Iglesias_2007.11.29_5.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/9/9b/Enrique_Iglesias_0714.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/1/19/Enrique_Iglesias_1058.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Latto
  images["Latto"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/2/27/Mulatto_rapper.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/f/ff/Mulatto_1.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/3/34/Mulatto_2.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Pharrell Williams
  images["Pharrell Williams"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/f/f9/PHARRELL_WILLIAMS_by_foto_di_matti.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/2/24/Pharrell_Williams_%2814005929132%29_%28cropped%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/f/f4/Pharrell_Williams_at_The_Lion_King_European_Premiere_2019.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Pierce The Veil
  images["Pierce The Veil"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/f/f8/13-06-08_RaR_Pierce_the_Veil_Mike_Fuentes_04.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/9/9f/Pierce_The_Veil_Vic_Fuentes_2016_K%C3%B6ln_7.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/2/28/Pierce_The_Veil_2007_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Ricky Martin
  images["Ricky Martin"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/d/df/Ricky_Martin_Golden_Globe_Awards_2018.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/b/b9/Ricky_Martin_Vi%C3%B1a_1996.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/d/d9/Musical_Director_Residence_Las_Vegas_Ricky_Martin_All_in.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Sleep Token
  images["Sleep Token"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/f/fb/Sleep_Token_Vessel_Tech-Fest_2018.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/3/34/Sleep_Token_Bloodstock_2022.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/a/a8/Sleep_Token_Bloodstock_2022_%281%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Stormzy
  images["Stormzy"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/e/e9/Stormzy_Lagos_2015.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/8/84/Stormzy_ManUtd_2016.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/a/a1/Stormzy_Lagos_2015-2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Tems
  images["Tems"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/3/3a/Tems_on_NdaniTV_Sessions_Jan_2019.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/c/cb/Tems_on_NdaniTV_Sssions_2019.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/a/ab/2019_Tems_on_NdaniTV_Sssions.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // The Kid LAROI
  images["The Kid LAROI"] = {
    photo: "https://upload.wikimedia.org/wikipedia/commons/e/e1/The_Kid_Laroi_2022.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    banner: "https://upload.wikimedia.org/wikipedia/commons/c/c0/The_Kid_Laroi_-_Too_Much.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original",
    cover: "https://upload.wikimedia.org/wikipedia/commons/2/28/The-kid-laroi-kid-laroi.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original"
  };

  // Tanya Kakkar
  images["Tanya Kakkar"] = {
    photo: null,
    banner: null,
    cover: null
  };

  fs.writeFileSync('tunex/scripts/collected_artist_images.json', JSON.stringify(images, null, 2));
  console.log('Saved collected_artist_images.json');
}

collectAllImages();
