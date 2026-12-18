import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const pankajId = '69d6cbab-0be3-4fe9-927f-3f3a3ea93c57';

// Fetch current Pankaj Udhas record
const resGet = await fetch(`${supabaseUrl}/rest/v1/artists?id=eq.${pankajId}`, {
  headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
});
const [pankaj] = await resGet.json();

console.log('Current Pankaj Udhas record:', pankaj.name);

const updatedSocial = {
  ...pankaj.social_links,
  website: 'https://pankajudhas.com/'
};

const payload = {
  website_url: 'https://pankajudhas.com/',
  social_links: updatedSocial
};

const resPatch = await fetch(`${supabaseUrl}/rest/v1/artists?id=eq.${pankajId}`, {
  method: 'PATCH',
  headers: {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  },
  body: JSON.stringify(payload)
});

if (!resPatch.ok) {
  const err = await resPatch.text();
  console.error('PATCH failed:', err);
  process.exit(1);
}

const updated = await resPatch.json();
console.log('Successfully updated Pankaj Udhas website_url to https://pankajudhas.com/');
console.log('Updated record:', JSON.stringify(updated[0], null, 2));
