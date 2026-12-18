const fs = require('fs');

const indexPath = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/index.ts';
let content = fs.readFileSync(indexPath, 'utf8');

const missingFunctions = `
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

fs.writeFileSync(indexPath, content + missingFunctions);
console.log('Added createVideoSong and getAllArtistsForSelect to index.ts');
