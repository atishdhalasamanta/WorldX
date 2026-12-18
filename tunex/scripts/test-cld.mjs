import fs from 'fs';
import path from 'path';

const envPath = path.resolve('tunex/.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const cloudName = envContent.match(/NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim() || envContent.match(/CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim();
const uploadPreset = envContent.match(/NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=(.*)/)?.[1]?.trim();
console.log('Cloud name:', cloudName);
console.log('Upload preset:', uploadPreset);

async function testUpload() {
  const pixelBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const fd = new FormData();
  fd.append('file', pixelBase64);
  fd.append('upload_preset', uploadPreset);
  fd.append('folder', 'tunex/test');
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: fd
  });
  const data = await res.json();
  console.log('Upload test result:', data.secure_url ? 'SUCCESS: ' + data.secure_url : data);
}
testUpload();
