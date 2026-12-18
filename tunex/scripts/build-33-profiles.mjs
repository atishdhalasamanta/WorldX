import fs from 'fs';
import path from 'path';

// Load existing artists dump to ensure NO duplicates with existing 944 artists
const envPath = path.resolve('tunex/.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const cloudName = envContent.match(/NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim() || envContent.match(/CLOUDINARY_CLOUD_NAME=(.*)/)?.[1]?.trim();
const uploadPreset = envContent.match(/NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=(.*)/)?.[1]?.trim();

console.log('Ready to build artist data for 33 artists.');
