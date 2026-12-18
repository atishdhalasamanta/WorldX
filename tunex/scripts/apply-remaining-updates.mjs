import fs from 'fs';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim() || envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)?.[1]?.trim();

const currentArtists = JSON.parse(fs.readFileSync('tunex/scripts/current_33_state_turn3.json', 'utf8'));
const verifiedThreads = JSON.parse(fs.readFileSync('tunex/scripts/verified_threads_clean.json', 'utf8'));
verifiedThreads['Pharrell Williams'] = 'https://www.threads.net/@pharrell';

// Targeted field updates
const specificUpdates = {
  "Dave": { facebook_url: "https://www.facebook.com/santandave1" },
  "Ronkini Gupta": { twitter_url: "https://twitter.com/ronkinigupta" },
  "Sujatha Mohan": { twitter_url: "https://twitter.com/sujathamohan" },
  "Noor Chahal": { website_url: "https://linktr.ee/noorchahal_" },
  "Faheem Abdullah": { website_url: "https://id-id.app/faheem-abdullah" }
};

async function applyUpdates() {
  console.log('=== APPLYING VERIFIED UPDATES TO SUPABASE ===');
  const audit = [];

  for (const a of currentArtists) {
    if (a.name === 'Tanya Kakkar') {
      console.log(`Skipping Tanya Kakkar (intentionally blank per Rule 2.7)`);
      continue;
    }

    const payload = {};
    const before = { ...a };

    // 1. Check specific updates
    if (specificUpdates[a.name]) {
      for (const [field, val] of Object.entries(specificUpdates[a.name])) {
        if (!a[field]) {
          payload[field] = val;
        }
      }
    }

    // 2. Check Threads
    if (verifiedThreads[a.name] && !a.threads_url) {
      payload.threads_url = verifiedThreads[a.name];
    }

    if (Object.keys(payload).length === 0) {
      console.log(`No new updates needed for ${a.name}`);
      continue;
    }

    // Synchronize social_links JSON
    const updatedSocialLinks = { ...(a.social_links || {}) };
    if (payload.facebook_url) updatedSocialLinks.facebook = payload.facebook_url;
    if (payload.twitter_url) {
      updatedSocialLinks.twitter = payload.twitter_url;
      updatedSocialLinks.x = payload.twitter_url;
    }
    if (payload.website_url) updatedSocialLinks.website = payload.website_url;
    if (payload.threads_url) updatedSocialLinks.threads = payload.threads_url;
    payload.social_links = updatedSocialLinks;
    payload.updated_at = new Date().toISOString();

    console.log(`Updating ${a.name} (id: ${a.id}):`, Object.keys(payload).filter(k => k !== 'updated_at' && k !== 'social_links'));

    const patchRes = await fetch(`${supabaseUrl}/rest/v1/artists?id=eq.${a.id}`, {
      method: 'PATCH',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(payload)
    });

    if (!patchRes.ok) {
      const err = await patchRes.text();
      throw new Error(`Failed to update ${a.name}: ${patchRes.status} ${err}`);
    }

    const updatedRows = await patchRes.json();
    audit.push({
      id: a.id,
      name: a.name,
      updatedFields: Object.keys(payload).filter(k => k !== 'updated_at'),
      before: {
        facebook_url: before.facebook_url,
        twitter_url: before.twitter_url,
        website_url: before.website_url,
        threads_url: before.threads_url,
        social_links: before.social_links
      },
      after: {
        facebook_url: updatedRows[0].facebook_url,
        twitter_url: updatedRows[0].twitter_url,
        website_url: updatedRows[0].website_url,
        threads_url: updatedRows[0].threads_url,
        social_links: updatedRows[0].social_links
      }
    });

    console.log(`  Successfully updated ${a.name}`);
  }

  fs.writeFileSync('tunex/scripts/applied_remaining_updates_audit.json', JSON.stringify(audit, null, 2));
  console.log(`=== ALL UPDATES APPLIED SUCCESSFULLY (${audit.length} artists modified) ===`);
}

applyUpdates().catch(e => {
  console.error('CRITICAL ERROR:', e);
  process.exit(1);
});
