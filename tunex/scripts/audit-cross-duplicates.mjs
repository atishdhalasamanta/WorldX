import fs from 'fs';

const artists = JSON.parse(fs.readFileSync('tunex/scripts/db_artists_dump.json', 'utf8'));
const fields = ['instagram_url', 'youtube_url', 'facebook_url', 'twitter_url', 'website_url'];

function normalizeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let u = rawUrl.trim();
  if (!u) return '';
  try {
    // Add protocol if missing
    if (!u.startsWith('http://') && !u.startsWith('https://')) {
      u = 'https://' + u;
    }
    const parsed = new URL(u);
    // Lowercase host
    let host = parsed.hostname.toLowerCase();
    if (host.startsWith('www.')) host = host.slice(4);
    
    // Normalize path: lowercase for social handles, strip trailing slash
    let pathname = parsed.pathname.replace(/\/+$/, '');
    
    // Return host + path (ignore query params like ref, tracking, utm_*)
    return `${host}${pathname}`;
  } catch (e) {
    return rawUrl.trim().toLowerCase().replace(/\/+$/, '');
  }
}

// 1. Check for duplicates across artists
const urlToArtists = new Map();

for (const a of artists) {
  for (const f of fields) {
    const val = a[f];
    if (val && val.trim()) {
      const norm = normalizeUrl(val);
      if (!urlToArtists.has(norm)) {
        urlToArtists.set(norm, []);
      }
      urlToArtists.get(norm).push({
        artistId: a.id,
        artistName: a.name,
        field: f,
        raw: val
      });
    }
  }
}

const duplicatesAcrossArtists = [];
for (const [norm, occurrences] of urlToArtists.entries()) {
  // Check if unique artist IDs > 1
  const uniqueArtists = new Set(occurrences.map(o => o.artistId));
  if (uniqueArtists.size > 1) {
    duplicatesAcrossArtists.push({
      normUrl: norm,
      occurrences
    });
  }
}

console.log('Duplicates across different artists count:', duplicatesAcrossArtists.length);
if (duplicatesAcrossArtists.length > 0) {
  console.log(JSON.stringify(duplicatesAcrossArtists, null, 2));
}

// 2. Check for duplicate artist records
const nameMap = new Map();
for (const a of artists) {
  const normName = a.name.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!nameMap.has(normName)) nameMap.set(normName, []);
  nameMap.get(normName).push({ id: a.id, name: a.name });
}

const duplicateArtistNames = [];
for (const [name, list] of nameMap.entries()) {
  if (list.length > 1) {
    duplicateArtistNames.push(list);
  }
}
console.log('Duplicate artist names in DB:', duplicateArtistNames);

// 3. Check for invalid or placeholder URLs
const invalidUrls = [];
for (const a of artists) {
  for (const f of fields) {
    const val = a[f];
    if (val && val.trim()) {
      const v = val.trim();
      if (['n/a', 'na', 'not available', '#', 'none', 'null', 'undefined'].includes(v.toLowerCase())) {
        invalidUrls.push({ artist: a.name, field: f, value: v, reason: 'placeholder' });
      } else {
        try {
          const testUrl = v.startsWith('http') ? v : `https://${v}`;
          new URL(testUrl);
        } catch {
          invalidUrls.push({ artist: a.name, field: f, value: v, reason: 'malformed_url' });
        }
      }
    }
  }
}
console.log('Invalid/placeholder URLs count:', invalidUrls.length);
if (invalidUrls.length > 0) {
  console.log(invalidUrls);
}
