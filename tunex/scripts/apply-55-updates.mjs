import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const payloads = JSON.parse(fs.readFileSync('tunex/scripts/updates_to_apply_55.json', 'utf8'));

console.log(`Applying updates for ${payloads.length} artists to Supabase...`);

const appliedResults = [];

for (const item of payloads) {
  console.log(`Updating ${item.name} (${item.id})...`);
  const res = await fetch(`${supabaseUrl}/rest/v1/artists?id=eq.${item.id}`, {
    method: 'PATCH',
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    },
    body: JSON.stringify(item.payload)
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`Failed to update ${item.name}: ${res.status} - ${errText}`);
    appliedResults.push({ name: item.name, id: item.id, success: false, error: errText });
  } else {
    const updated = await res.json();
    console.log(`Successfully updated ${item.name}!`);
    appliedResults.push({ name: item.name, id: item.id, success: true, updated: updated[0] });
  }
  
  await new Promise(r => setTimeout(r, 100));
}

fs.writeFileSync('tunex/scripts/applied_55_updates_log.json', JSON.stringify(appliedResults, null, 2));
console.log('Update run complete!');
