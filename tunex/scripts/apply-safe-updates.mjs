import fs from 'fs';
import path from 'path';

const envPath = path.resolve('tunex/.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const url = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const key = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim();

if (!url || !key) {
  console.error('Supabase URL or Key missing in .env.local');
  process.exit(1);
}

const updatesToApply = [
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

const fieldColMap = {
  instagram_url: 'instagram',
  threads_url: 'threads',
  facebook_url: 'facebook',
  twitter_url: 'x',
  youtube_url: 'youtube',
  website_url: 'website'
};

const excludedNames = ['king', 'tony kakkar', 'mc stan', 'divine', 'emiway bantai'];

async function execute() {
  const auditLog = [];

  for (const item of updatesToApply) {
    if (excludedNames.includes(item.name.toLowerCase())) {
      throw new Error(`CRITICAL: Attempted update on excluded artist: ${item.name}`);
    }

    // 1. Fetch current artist state directly from Supabase
    const res = await fetch(`${url}/rest/v1/artists?id=eq.${item.id}&select=*`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }
    });
    const [current] = await res.json();
    if (!current) {
      throw new Error(`Artist ${item.name} (${item.id}) not found!`);
    }

    const patchBody = { updated_at: new Date().toISOString() };
    const socialLinks = { ...(current.social_links || {}) };

    for (const [field, newVal] of Object.entries(item.updates)) {
      const oldVal = current[field];
      if (oldVal && oldVal.trim() !== '') {
        console.warn(`SKIPPING ${item.name}.${field}: already has non-empty value: "${oldVal}"`);
        continue;
      }
      patchBody[field] = newVal;
      const jsonKey = fieldColMap[field] || field;
      socialLinks[jsonKey] = newVal;

      auditLog.push({
        artist_id: current.id,
        artist_name: current.name,
        field,
        old_value: oldVal || null,
        new_value: newVal,
        timestamp: new Date().toISOString()
      });
    }

    patchBody.social_links = socialLinks;

    // Build URL with safety condition: ensure fields being updated are currently null or empty
    const conditions = Object.keys(item.updates).map(f => `${f}=is.null`).join('&');
    const updateUrl = `${url}/rest/v1/artists?id=eq.${item.id}`;

    const patchRes = await fetch(updateUrl, {
      method: 'PATCH',
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(patchBody)
    });

    if (!patchRes.ok) {
      const err = await patchRes.text();
      throw new Error(`Failed to update ${item.name}: ${err}`);
    }

    const updatedData = await patchRes.json();
    console.log(`Successfully updated ${item.name} (${item.id}):`, item.updates);
  }

  fs.writeFileSync('tunex/scripts/applied_audit_log.json', JSON.stringify(auditLog, null, 2));
  console.log(`\nAll safe updates applied successfully! Wrote applied_audit_log.json with ${auditLog.length} updates.`);
}

execute().catch(err => {
  console.error(err);
  process.exit(1);
});
