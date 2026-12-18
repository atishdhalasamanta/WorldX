import fs from 'fs';
import path from 'path';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const target33 = JSON.parse(fs.readFileSync('tunex/scripts/target_33_current.json', 'utf8'));

async function inspectSongs() {
  for (const a of target33) {
    const res = await fetch(`${supabaseUrl}/rest/v1/songs?select=id,title,album,created_at&artist_id=eq.${a.id}&limit=5`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
    });
    const songs = await res.json();

    const saRes = await fetch(`${supabaseUrl}/rest/v1/song_artists?select=song_id,songs(id,title,album)&artist_id=eq.${a.id}&limit=5`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
    });
    const saSongs = saRes.ok ? await saRes.json() : [];

    console.log(`${a.name} (${a.id}): direct=${songs?.length || 0}, joined=${saSongs?.length || 0}`);
    if (songs?.length) console.log('  Direct:', songs.map(s => s.title).join(', '));
    if (saSongs?.length) console.log('  Joined:', saSongs.map(s => s.songs?.title).join(', '));
  }
}

inspectSongs();
