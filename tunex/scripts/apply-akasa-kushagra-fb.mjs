import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

async function updateTwo() {
  const updates = [
    {
      id: "6c69cac8-3a52-42a6-aaf3-f731081a67a0",
      name: "Akasa Singh",
      facebook_url: "https://www.facebook.com/AkasaSing"
    },
    {
      id: "38698a6a-fe10-48c6-886d-aad0ef123073",
      name: "Kushagra Thakur",
      facebook_url: "https://www.facebook.com/Kushagra-Thakur-1714413755344442"
    }
  ];

  for (const item of updates) {
    const curRes = await fetch(`${supabaseUrl}/rest/v1/artists?id=eq.${item.id}&select=*`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
    });
    const curRows = await curRes.json();
    const cur = curRows[0];
    const socialLinks = { ...(cur.social_links || {}) };
    socialLinks.facebook = item.facebook_url;

    const patchRes = await fetch(`${supabaseUrl}/rest/v1/artists?id=eq.${item.id}`, {
      method: 'PATCH',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        facebook_url: item.facebook_url,
        social_links: socialLinks,
        updated_at: new Date().toISOString()
      })
    });

    if (!patchRes.ok) {
      throw new Error(`Failed to update ${item.name}: ${patchRes.status} ${await patchRes.text()}`);
    }

    console.log(`Successfully updated ${item.name} facebook_url to ${item.facebook_url}`);
  }
}

updateTwo();
