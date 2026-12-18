import fs from 'fs';
import path from 'path';

const envPath = path.resolve('tunex/.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const url = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)?.[1]?.trim();
const key = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/)?.[1]?.trim();

const targetArtists = [
  'Aditya G Nair', 'Aditya Rikhari', 'Akasa Singh', 'Chinmayi Sripada',
  'Faheem Abdullah', 'Hansika Pareek', 'K.S. Chithra', 'Kushagra Thakur',
  'Maahi Mukherjee', 'Mitraz', 'Noor Chahal', 'Payal Dev', 'Ritviz',
  'Ronkini Gupta', 'Shweta Mohan', 'Sujatha Mohan', 'Sultana Nooran',
  'Tanya Kakkar', 'Varun Jain', 'Yasser Desai', 'Zaeden',
  'Bring Me The Horizon', 'Dave', 'Enrique Iglesias', 'Jelly Roll',
  'Latto', 'Pharrell Williams', 'Pierce The Veil', 'Ricky Martin',
  'Sleep Token', 'Stormzy', 'Tems', 'The Kid LAROI'
];

async function check() {
  const res = await fetch(`${url}/rest/v1/artists?select=id,name,slug,photo_url,banner_url,cover_image_url,bio,country,genres,instagram_url,facebook_url,twitter_url,youtube_url,website_url,threads_url,photo_public_id,banner_public_id,cover_image_public_id,social_links&limit=1000`, {
    headers: { apikey: key, Authorization: 'Bearer ' + key }
  });
  const data = await res.json();
  console.log('Total artists in DB:', data.length);
  
  const found = [];
  const missingInDb = [];
  
  for (const name of targetArtists) {
    const match = data.find(a => a.name.toLowerCase().trim() === name.toLowerCase().trim());
    if (match) {
      found.push(match);
    } else {
      const close = data.filter(a => a.name.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(a.name.toLowerCase()));
      missingInDb.push({ target: name, close: close.map(c => c.name) });
    }
  }
  
  console.log(`Found ${found.length}/${targetArtists.length} artists in DB.`);
  if (missingInDb.length > 0) {
    console.log('Missing or name differences:', JSON.stringify(missingInDb, null, 2));
  }
  
  fs.writeFileSync('tunex/scripts/target_33_current.json', JSON.stringify(found, null, 2));
  console.log('Saved tunex/scripts/target_33_current.json');
}
check();
