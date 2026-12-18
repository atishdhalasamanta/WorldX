import fs from 'fs';

const artists = JSON.parse(fs.readFileSync('tunex/scripts/db_artists_dump.json', 'utf8'));

const candidates = [
  {
    name: 'Tupac Shakur',
    id: '103867a3-093a-46b3-9feb-7447995a5579',
    updates: {
      youtube_url: 'https://www.youtube.com/@2pac',
      facebook_url: 'https://www.facebook.com/tupacshakur'
    }
  },
  {
    name: 'Daft Punk',
    id: '21f8c975-1c5c-4ef9-a62a-73a26e589b58',
    updates: {
      facebook_url: 'https://www.facebook.com/daftpunk',
      twitter_url: 'https://x.com/daftpunk'
    }
  },
  {
    name: 'Lucky Ali',
    id: 'aa076076-37ed-4dc7-8fcf-b1fce291fd14',
    updates: {
      twitter_url: 'https://x.com/luckyali'
    }
  },
  {
    name: 'Prateek Kuhad',
    id: '2dfa01e6-6926-45cd-bf12-5ab884e21ae1',
    updates: {
      website_url: 'https://www.prateekkuhad.com/'
    }
  },
  {
    name: 'KR$NA',
    id: '58d9d210-198d-4cec-b41f-c95b47e527d0',
    updates: {
      website_url: 'https://realkrsna.com/'
    }
  },
  {
    name: 'Manoj Muntashir',
    id: 'fee70a6d-9ea6-4c1c-be61-47cc4d8073d1',
    updates: {
      website_url: 'https://manojmuntashir.com/'
    }
  },
  {
    name: 'Sameer Anjaan',
    id: '2c4c6279-bf15-4068-86cf-9d11a10357f1',
    updates: {
      youtube_url: 'https://www.youtube.com/@sameeranjaan',
      facebook_url: 'https://www.facebook.com/lyricistsameeranjaan'
    }
  },
  {
    name: 'Sharda Sinha',
    id: '80243758-1cb0-43c1-b8d1-b3ac45d560e7',
    updates: {
      facebook_url: 'https://www.facebook.com/biharkokila'
    }
  },
  {
    name: 'Sapna Awasthi',
    id: '63d9fa6f-cf57-4020-82f6-c9b65d9d89b1',
    updates: {
      instagram_url: 'https://www.instagram.com/singer_sapna_awasthi/'
    }
  }
];

function normalizeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let u = rawUrl.trim();
  if (!u) return '';
  try {
    if (!u.startsWith('http://') && !u.startsWith('https://')) u = 'https://' + u;
    const parsed = new URL(u);
    let host = parsed.hostname.toLowerCase();
    if (host.startsWith('www.')) host = host.slice(4);
    let pathname = parsed.pathname.replace(/\/+$/, '');
    return `${host}${pathname}`;
  } catch (e) {
    return rawUrl.trim().toLowerCase().replace(/\/+$/, '');
  }
}

// Build map of all existing normalized URLs
const existingUrls = new Map();
const fields = ['instagram_url', 'youtube_url', 'facebook_url', 'twitter_url', 'website_url'];
for (const a of artists) {
  for (const f of fields) {
    const val = a[f];
    if (val && val.trim()) {
      const norm = normalizeUrl(val);
      if (!existingUrls.has(norm)) existingUrls.set(norm, []);
      existingUrls.get(norm).push({ id: a.id, name: a.name, field: f });
    }
  }
}

let conflicts = 0;
for (const c of candidates) {
  console.log(`Checking candidate: ${c.name} (${c.id})`);
  const artistObj = artists.find(a => a.id === c.id);
  if (!artistObj) {
    console.error(`Artist not found in DB!`);
    conflicts++;
    continue;
  }
  for (const [f, newUrl] of Object.entries(c.updates)) {
    // 1. Check if artist already has a non-empty value in this field
    if (artistObj[f] && artistObj[f].trim() !== '') {
      console.warn(`[WARN] Overwrite conflict on ${c.name}.${f}: existing "${artistObj[f]}" vs new "${newUrl}"`);
      conflicts++;
    }
    // 2. Check if newUrl already assigned to ANY artist in DB
    const norm = normalizeUrl(newUrl);
    if (existingUrls.has(norm)) {
      const matches = existingUrls.get(norm).filter(m => m.id !== c.id);
      if (matches.length > 0) {
        console.warn(`[CONFLICT] URL ${newUrl} is already assigned to other artists:`, matches);
        conflicts++;
      }
    }
    // 3. Check if newUrl is duplicate within this artist's other fields
    for (const otherF of fields) {
      if (otherF !== f && artistObj[otherF]) {
        if (normalizeUrl(artistObj[otherF]) === norm) {
          console.warn(`[CONFLICT] Duplicate within same artist record: ${c.name}.${otherF} already has ${artistObj[otherF]}`);
          conflicts++;
        }
      }
    }
  }
}

console.log(`\nVerification complete. Total conflicts: ${conflicts}`);
