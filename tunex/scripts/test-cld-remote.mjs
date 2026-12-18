import fs from 'fs';
import path from 'path';

const envContent = fs.readFileSync('tunex/.env.local', 'utf8');
const cloudName = envContent.match(/NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim() || envContent.match(/CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim();
const uploadPreset = envContent.match(/NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=(.*)/)?.[1]?.trim();

async function testRemoteUrl() {
  const fd = new FormData();
  // Pass an image url directly
  fd.append('file', 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/K_S_Chithra.jpg/400px-K_S_Chithra.jpg');
  fd.append('upload_preset', uploadPreset);
  fd.append('folder', 'tunex/test');
  
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: fd
  });
  const data = await res.json();
  console.log('Result:', data.secure_url, data.public_id, data.error);
}

testRemoteUrl();
