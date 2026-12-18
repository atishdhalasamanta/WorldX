const fs = require('fs');
const dotenv = require('dotenv');
const { createClient } = require('@supabase/supabase-js');

const env = dotenv.parse(fs.readFileSync('tunex/.env.local'));
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function run() {
  console.log('Testing profiles query...');
  const p = await sb.from('profiles').select('id, clerk_user_id, role').limit(5);
  console.log('profiles:', p.data, p.error);

  console.log('Testing playlists query...');
  const pl1 = await sb.from('playlists').select('id, title, user_id, deleted_at').limit(5);
  console.log('playlists sample:', pl1.data, pl1.error);

  console.log('Testing playlists query with clerk user_id string in uuid column...');
  const testId = 'user_2xyz123';
  const pl2 = await sb.from('playlists').select('id').or('user_id.eq.' + testId);
  console.log('playlists with clerk user_id:', pl2.data, pl2.error);
}
run();
