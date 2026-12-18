const fs = require('fs');

const filePath = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/index.ts';
let content = fs.readFileSync(filePath, 'utf8');

// Extract function names
const movies = fs.readFileSync('C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/movies.ts', 'utf8');
const moviesFns = [...movies.matchAll(/^export async function (\w+)\(/gm)].map(m => m[1]);

const playlists = fs.readFileSync('C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/playlists.ts', 'utf8');
const playlistsFns = [...playlists.matchAll(/^export async function (\w+)\(/gm)].map(m => m[1]);

// Build imports
let imports = '\n';
moviesFns.forEach(fn => {
  imports += `import { ${fn} as ${fn}_impl } from './movies';\n`;
});
playlistsFns.forEach(fn => {
  imports += `import { ${fn} as ${fn}_impl } from './playlists';\n`;
});

// Build wrappers
let wrappers = '';
moviesFns.forEach(fn => {
  wrappers += `export async function ${fn}(...args: Parameters<typeof ${fn}_impl>) {\n`;
  wrappers += `  return ${fn}_impl(...args);\n`;
  wrappers += `}\n\n`;
});
playlistsFns.forEach(fn => {
  wrappers += `export async function ${fn}(...args: Parameters<typeof ${fn}_impl>) {\n`;
  wrappers += `  return ${fn}_impl(...args);\n`;
  wrappers += `}\n\n`;
});

// Insert imports after line 15 (after hashPassword import)
const lines = content.split('\n');
const insertAfterLine = 15; // 0-indexed would be 14, but let's find the exact position
const importInsertPoint = content.indexOf('import { hashPassword } from "@/lib/admin-approval/password";');
const afterImport = content.indexOf('\n\n// ==============================', importInsertPoint);
content = content.slice(0, afterImport) + imports + content.slice(afterImport);

// Replace re-export statements with wrappers
const reexportStart = '// ==============================\n// MOVIES\n// ==============================\n';
const reexportEnd = 'export { getPlaylists, getPlaylistById, createPlaylist, updatePlaylist, deletePlaylist, togglePlaylistFeatured, duplicatePlaylist, getPlaylistSongs, addSongToPlaylist, removeSongFromPlaylist, reorderPlaylistItems, togglePlaylistPublished, togglePlaylistActive, getAdminPlaylistSongs, addSongToAdminPlaylist, removeSongFromAdminPlaylist, reorderAdminPlaylistSongs } from "./playlists";';

const startIdx = content.indexOf(reexportStart);
const endIdx = content.indexOf(reexportEnd) + reexportEnd.length;

if (startIdx === -1 || endIdx === -1) {
  console.error('Could not find re-export block');
  process.exit(1);
}

content = content.slice(0, startIdx) + wrappers + content.slice(endIdx);

fs.writeFileSync(filePath, content);
console.log('Successfully updated index.ts');
