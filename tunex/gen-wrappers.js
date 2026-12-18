const fs = require('fs');

const movies = fs.readFileSync('C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/movies.ts', 'utf8');
const moviesFns = [...movies.matchAll(/^export async function (\w+)\(/gm)].map(m => m[1]);

const playlists = fs.readFileSync('C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/playlists.ts', 'utf8');
const playlistsFns = [...playlists.matchAll(/^export async function (\w+)\(/gm)].map(m => m[1]);

let output = '';

// Movies imports
moviesFns.forEach(fn => {
  output += `import { ${fn} as ${fn}_impl } from './movies';\n`;
});

// Playlists imports  
playlistsFns.forEach(fn => {
  output += `import { ${fn} as ${fn}_impl } from './playlists';\n`;
});

output += '\n';

// Movies wrappers
moviesFns.forEach(fn => {
  output += `export async function ${fn}(...args: Parameters<typeof ${fn}_impl>) {\n`;
  output += `  return ${fn}_impl(...args);\n`;
  output += `}\n\n`;
});

// Playlists wrappers
playlistsFns.forEach(fn => {
  output += `export async function ${fn}(...args: Parameters<typeof ${fn}_impl>) {\n`;
  output += `  return ${fn}_impl(...args);\n`;
  output += `}\n\n`;
});

fs.writeFileSync('C:/Users/atish/Desktop/WorldX/tunex/wrappers.txt', output);
console.log('Written to wrappers.txt');
