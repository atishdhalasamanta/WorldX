import fs from 'fs';
import path from 'path';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const cloudName = envContent.match(/NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim() || envContent.match(/CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim();
const uploadPreset = envContent.match(/NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=(.*)/)?.[1]?.trim();

async function testFetchAndUpload() {
  const imgRes = await fetch('https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/K_S_Chithra.jpg/400px-K_S_Chithra.jpg', {
    headers: { 'User-Agent': 'TuneXBot/1.0 (contact@tunex.com)' }
  });
  if (!imgRes.ok) {
    console.log('Failed to fetch:', imgRes.status);
    return;
  }
  const arrayBuffer = await imgRes.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const mime = imgRes.headers.get('content-type') || 'image/jpeg';
  const base64Data = `data:${mime};base64,${buffer.toString('base64')}`;

  const fd = new FormData();
  fd.append('file', base64Data);
  fd.append('upload_preset', uploadPreset);
  fd.append('folder', 'tunex/test');

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: fd
  });
  const data = await res.json();
  console.log('Result:', data.secure_url, data.public_id, data.error);
}

testFetchAndUpload();
