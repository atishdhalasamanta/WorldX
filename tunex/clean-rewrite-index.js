const fs = require('fs');

const indexPath = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/index.ts';
let content = fs.readFileSync(indexPath, 'utf8');
const lines = content.split('\n');

// Find the line with "// ==============================\n// USERS"
const usersHeaderIdx = lines.findIndex(l => l === '// ==============================' && lines[lines.indexOf(l) + 1] === '// USERS');
if (usersHeaderIdx === -1) {
  console.error('Could not find USERS header');
  process.exit(1);
}

// Keep everything up to and including the USERS header
const headerSection = lines.slice(0, usersHeaderIdx + 2).join('\n');

// Rebuild imports and wrappers
const actionsDir = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions';
const files = fs.readdirSync(actionsDir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

const seenFns = new Set();
let newImports = '\n';
let newWrappers = '';

files.forEach(file => {
  const filePath = require('path').join(actionsDir, file);
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const fns = [...fileContent.matchAll(/^export async function (\w+)\(/gm)].map(m => m[1]);
  
  const moduleName = file.replace('.ts', '');
  
  fns.forEach(fn => {
    if (seenFns.has(fn)) return;
    seenFns.add(fn);
    
    newImports += `import { ${fn} as ${fn}_impl } from './${moduleName}';\n`;
    newWrappers += `export async function ${fn}(...args: Parameters<typeof ${fn}_impl>) {\n`;
    newWrappers += `  return ${fn}_impl(...args);\n`;
    newWrappers += `}\n\n`;
  });
});

// Add missing functions
const missingFunctions = `
// ==============================
// MISSING FUNCTION ALIASES
// ==============================

import { getAllSongs as getAllSongs_impl } from '@/lib/songs/repository';

export async function getAllAdmins() {
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_accounts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    logSupabaseError({
      table: "admin_accounts",
      operation: "getAllAdmins",
      error,
    });
    return { success: false, error: "Failed to fetch admins" };
  }
}

export async function getAllAlbums() {
  try {
    const data = await getAlbums_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch albums:", error);
    return { success: false, error: "Failed to fetch albums" };
  }
}

export async function getAllGenres() {
  try {
    const data = await getGenres_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch genres:", error);
    return { success: false, error: "Failed to fetch genres" };
  }
}

export async function getAllVideoSongs() {
  try {
    const data = await getVideos_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch video songs:", error);
    return { success: false, error: "Failed to fetch video songs" };
  }
}

export async function getAllSongs() {
  try {
    const data = await getAllSongs_impl();
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch songs:", error);
    return { success: false, error: "Failed to fetch songs" };
  }
}

export async function deleteVideoSong(id: string) {
  try {
    await deleteVideo_impl(id);
    return { success: true };
  } catch (error) {
    console.error("Failed to delete video song:", error);
    return { success: false, error: "Failed to delete video song" };
  }
}

export async function getUserListeningHistory(userId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("activity_logs")
      .select("*")
      .eq("entity_id", userId)
      .eq("action", "play")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    logSupabaseError({
      table: "activity_logs",
      operation: "getUserListeningHistory",
      query: \`select * where entity_id = \${userId} and action = 'play' order by created_at desc limit 50\`,
      error,
    });
    return { success: false, error: "Failed to fetch listening history" };
  }
}

export async function createVideoSong(...args: Parameters<typeof createVideo_impl>) {
  return createVideo_impl(...args);
}

export async function getAllArtistsForSelect() {
  try {
    const data = await getArtists_impl();
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch artists:", error);
    return { success: false, error: "Failed to fetch artists" };
  }
}
`;

const newContent = headerSection + newImports + '\n' + newWrappers + missingFunctions;
fs.writeFileSync(indexPath, newContent);
console.log('Successfully cleaned and rewrote index.ts');
console.log('Total wrapper functions:', (newWrappers.match(/export async function/g) || []).length);
