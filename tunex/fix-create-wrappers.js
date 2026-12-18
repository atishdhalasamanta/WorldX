const fs = require('fs');

const indexPath = 'C:/Users/atish/Desktop/WorldX/tunex/src/app/admin/actions/index.ts';
let content = fs.readFileSync(indexPath, 'utf8');

// Add type imports after the existing imports
const typeImports = `
import type { Song } from './songs';
import type { VideoSong } from './videos';
`;

// Find the last import line (before the blank line and wrappers)
const lastImportIdx = content.lastIndexOf("import { setPlaylistDisplayOrder as setPlaylistDisplayOrder_impl } from './playlists';");
if (lastImportIdx === -1) {
  console.error('Could not find last import');
  process.exit(1);
}

const afterLastImport = content.indexOf('\n\n', lastImportIdx);
content = content.slice(0, afterLastImport) + typeImports + content.slice(afterLastImport);

// Replace createAlbum wrapper
const oldCreateAlbum = `export async function createAlbum(...args: Parameters<typeof createAlbum_impl>) {
  return createAlbum_impl(...args);
}`;

const newCreateAlbum = `export async function createAlbum(formData: FormData) {
  try {
    const name = formData.get("name") as string;
    const artistId = formData.get("artistId") as string;
    const artistName = formData.get("artistName") as string;
    const releaseDate = formData.get("releaseDate") as string;
    const description = formData.get("description") as string;
    const coverFile = formData.get("coverFile") as File | null;

    if (!name) {
      return { success: false, error: "Album name is required" };
    }

    let coverUrl = "";
    let coverStoragePath = "";

    if (coverFile) {
      const fileExt = coverFile.name.split(".").pop() || "jpg";
      const fileName = \`album-cover-\${Date.now()}-\${Math.random().toString(36).substring(7)}.\${fileExt}\`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from("covers")
        .upload(fileName, coverFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabaseAdmin.storage
        .from("covers")
        .getPublicUrl(fileName);

      coverUrl = publicUrl;
      coverStoragePath = fileName;
    }

    const result = await createAlbum_impl({
      name,
      artist_id: artistId,
      artist_name: artistName,
      release_date: releaseDate,
      description,
      cover_url: coverUrl || undefined,
      cover_storage_path: coverStoragePath || undefined,
    });

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to create album:", error);
    return { success: false, error: "Failed to create album" };
  }
}`;

content = content.replace(oldCreateAlbum, newCreateAlbum);

// Replace createSong wrapper
const oldCreateSong = `export async function createSong(...args: Parameters<typeof createSong_impl>) {
  return createSong_impl(...args);
}`;

const newCreateSong = `export async function createSong(formData: FormData) {
  try {
    const title = formData.get("title") as string;
    const artist = formData.get("artist") as string;
    const artistId = formData.get("artist_id") as string;
    const album = formData.get("album") as string;
    const genre = formData.get("genre") as string;
    const language = formData.get("language") as string;
    const duration = formData.get("duration") as string;
    const lyrics = formData.get("lyrics") as string;
    const releaseDate = formData.get("releaseDate") as string;
    const status = formData.get("status") as string;
    const audioFile = formData.get("audioFile") as File | null;
    const coverFile = formData.get("coverFile") as File | null;

    if (!title) {
      return { success: false, error: "Song title is required" };
    }

    let audioUrl = "";
    let audioStoragePath = "";
    let coverUrl = "";
    let coverStoragePath = "";

    if (audioFile) {
      const fileExt = audioFile.name.split(".").pop() || "mp3";
      const fileName = \`audio-\${Date.now()}-\${Math.random().toString(36).substring(7)}.\${fileExt}\`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from("songs")
        .upload(\`audio/\${fileName}\`, audioFile, {
          contentType: audioFile.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabaseAdmin.storage
        .from("songs")
        .getPublicUrl(\`audio/\${fileName}\`);

      audioUrl = publicUrl;
      audioStoragePath = \`audio/\${fileName}\`;
    }

    if (coverFile) {
      const fileExt = coverFile.name.split(".").pop() || "jpg";
      const fileName = \`cover-\${Date.now()}-\${Math.random().toString(36).substring(7)}.\${fileExt}\`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from("songs")
        .upload(\`covers/\${fileName}\`, coverFile, {
          contentType: coverFile.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabaseAdmin.storage
        .from("songs")
        .getPublicUrl(\`covers/\${fileName}\`);

      coverUrl = publicUrl;
      coverStoragePath = \`covers/\${fileName}\`;
    }

    const result = await createSong_impl({
      title,
      artist,
      artist_id: artistId,
      album,
      genre,
      language,
      duration: duration ? parseInt(duration) : undefined,
      lyrics,
      release_date: releaseDate,
      status: status as Song["status"],
      audio_url: audioUrl || undefined,
      audio_storage_path: audioStoragePath || undefined,
      thumbnail: coverUrl || undefined,
      thumbnail_storage_path: coverStoragePath || undefined,
    });

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to create song:", error);
    return { success: false, error: "Failed to create song" };
  }
}`;

content = content.replace(oldCreateSong, newCreateSong);

// Replace createVideoSong wrapper
const oldCreateVideoSong = `export async function createVideoSong(...args: Parameters<typeof createVideo_impl>) {
  return createVideo_impl(...args);
}`;

const newCreateVideoSong = `export async function createVideoSong(formData: FormData) {
  try {
    const title = formData.get("title") as string;
    const artist = formData.get("artist") as string;
    const album = formData.get("album") as string;
    const genre = formData.get("genre") as string;
    const duration = formData.get("duration") as string;
    const lyrics = formData.get("lyrics") as string;
    const status = formData.get("status") as string;
    const thumbnailFile = formData.get("thumbnailFile") as File | null;
    const videoFile = formData.get("videoFile") as File | null;

    if (!title) {
      return { success: false, error: "Video song title is required" };
    }

    let thumbnailUrl = "";
    let thumbnailStoragePath = "";
    let videoUrl = "";
    let videoStoragePath = "";

    if (thumbnailFile) {
      const fileExt = thumbnailFile.name.split(".").pop() || "jpg";
      const fileName = \`thumbnail-\${Date.now()}-\${Math.random().toString(36).substring(7)}.\${fileExt}\`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from("videos")
        .upload(\`covers/\${fileName}\`, thumbnailFile, {
          contentType: thumbnailFile.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabaseAdmin.storage
        .from("videos")
        .getPublicUrl(\`covers/\${fileName}\`);

      thumbnailUrl = publicUrl;
      thumbnailStoragePath = \`covers/\${fileName}\`;
    }

    if (videoFile) {
      const fileExt = videoFile.name.split(".").pop() || "mp4";
      const fileName = \`video-\${Date.now()}-\${Math.random().toString(36).substring(7)}.\${fileExt}\`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from("videos")
        .upload(\`videos/\${fileName}\`, videoFile, {
          contentType: videoFile.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabaseAdmin.storage
        .from("videos")
        .getPublicUrl(\`videos/\${fileName}\`);

      videoUrl = publicUrl;
      videoStoragePath = \`videos/\${fileName}\`;
    }

    const result = await createVideo_impl({
      title,
      artist,
      album,
      genre,
      duration: duration ? parseInt(duration) : undefined,
      thumbnail_url: thumbnailUrl || undefined,
      thumbnail_storage_path: thumbnailStoragePath || undefined,
      video_url: videoUrl || undefined,
      video_storage_path: videoStoragePath || undefined,
      lyrics,
      status: status as VideoSong["status"],
    });

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to create video song:", error);
    return { success: false, error: "Failed to create video song" };
  }
}`;

content = content.replace(oldCreateVideoSong, newCreateVideoSong);

fs.writeFileSync(indexPath, content);
console.log('Successfully updated createAlbum, createSong, and createVideoSong wrappers');
