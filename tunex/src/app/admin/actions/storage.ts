"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type StorageStats = {
  totalSize: number;
  totalFiles: number;
  songsSize: number;
  songsFiles: number;
  videosSize: number;
  videosFiles: number;
  imagesSize: number;
  imagesFiles: number;
  unusedSize: number;
  unusedFiles: number;
  brokenSize: number;
  brokenFiles: number;
};

export type StorageFile = {
  id: string;
  name: string;
  path: string;
  size: number;
  type: "song" | "video" | "image" | "other";
  status: "active" | "unused" | "broken" | "orphan";
  created_at: string;
  last_accessed?: string;
};

export async function getStorageStats(): Promise<StorageStats> {
  try {
    // Get storage usage from Supabase
    const { data: buckets } = await supabaseAdmin.storage.listBuckets();
    
    let totalSize = 0;
    let totalFiles = 0;
    let songsSize = 0;
    let songsFiles = 0;
    let videosSize = 0;
    let videosFiles = 0;
    let imagesSize = 0;
    let imagesFiles = 0;

    for (const bucket of buckets || []) {
      const { data: files } = await supabaseAdmin.storage.from(bucket.name).list("", { limit: 1000 });
      
      for (const file of files || []) {
        const size = file.metadata?.size || 0;
        totalSize += size;
        totalFiles++;

        if (bucket.name === "songs" || file.name.endsWith(".mp3") || file.name.endsWith(".wav")) {
          songsSize += size;
          songsFiles++;
        } else if (bucket.name === "videos" || file.name.endsWith(".mp4") || file.name.endsWith(".webm")) {
          videosSize += size;
          videosFiles++;
        } else if (bucket.name === "images" || file.name.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
          imagesSize += size;
          imagesFiles++;
        }
      }
    }

    // Get unused files (files not referenced in any table)
    const { data: songs } = await supabaseAdmin.from("songs").select("audio_url, cover_url, video_url");
    const { data: artists } = await supabaseAdmin.from("artists").select("image_url");
    const { data: profiles } = await supabaseAdmin.from("admin").select("image_url");
    const { data: banners } = await supabaseAdmin.from("banners").select("image_url");

    const referencedUrls = new Set<string>();
    [...(songs || []), ...(artists || []), ...(profiles || []), ...(banners || [])].forEach(item => {
      Object.values(item).forEach((url) => {
        if (typeof url === 'string') referencedUrls.add(url);
      });
    });

    // Calculate unused and broken files
    let unusedSize = 0;
    let unusedFiles = 0;
    let brokenSize = 0;
    let brokenFiles = 0;

    for (const bucket of buckets || []) {
      const { data: files } = await supabaseAdmin.storage.from(bucket.name).list("", { limit: 1000 });
      
      for (const file of files || []) {
        const fileUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${bucket.name}/${file.name}`;
        const size = file.metadata?.size || 0;

        if (!referencedUrls.has(fileUrl)) {
          unusedSize += size;
          unusedFiles++;
        }

        // Check if file is broken (can't be accessed)
        try {
          await supabaseAdmin.storage.from(bucket.name).createSignedUrl(file.name, 60);
        } catch {
          brokenSize += size;
          brokenFiles++;
        }
      }
    }

    return {
      totalSize,
      totalFiles,
      songsSize,
      songsFiles,
      videosSize,
      videosFiles,
      imagesSize,
      imagesFiles,
      unusedSize,
      unusedFiles,
      brokenSize,
      brokenFiles,
    };
  } catch (error) {
    console.error("Failed to fetch storage stats:", error);
    return {
      totalSize: 0,
      totalFiles: 0,
      songsSize: 0,
      songsFiles: 0,
      videosSize: 0,
      videosFiles: 0,
      imagesSize: 0,
      imagesFiles: 0,
      unusedSize: 0,
      unusedFiles: 0,
      brokenSize: 0,
      brokenFiles: 0,
    };
  }
}

export async function getStorageFiles(type?: StorageFile["type"], status?: StorageFile["status"]): Promise<StorageFile[]> {
  try {
    const { data: buckets } = await supabaseAdmin.storage.listBuckets();
    const files: StorageFile[] = [];

    for (const bucket of buckets || []) {
      const { data: bucketFiles } = await supabaseAdmin.storage.from(bucket.name).list("", { limit: 1000 });
      
      for (const file of bucketFiles || []) {
        const fileType = getFileType(file.name, bucket.name);
        if (type && fileType !== type) continue;

        const fileStatus = await getFileStatus(file.name, bucket.name);
        if (status && fileStatus !== status) continue;

        files.push({
          id: file.id || `${bucket.name}/${file.name}`,
          name: file.name,
          path: `${bucket.name}/${file.name}`,
          size: file.metadata?.size || 0,
          type: fileType,
          status: fileStatus,
          created_at: file.created_at || new Date().toISOString(),
          last_accessed: file.metadata?.last_accessed,
        });
      }
    }

    return files.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } catch (error) {
    console.error("Failed to fetch storage files:", error);
    return [];
  }
}

function getFileType(filename: string, bucket: string): StorageFile["type"] {
  if (bucket === "songs" || filename.match(/\.(mp3|wav|flac|m4a)$/i)) return "song";
  if (bucket === "videos" || filename.match(/\.(mp4|webm|mov|avi)$/i)) return "video";
  if (bucket === "images" || filename.match(/\.(jpg|jpeg|png|gif|webp)$/i)) return "image";
  return "other";
}

async function getFileStatus(filename: string, bucket: string): Promise<StorageFile["status"]> {
  try {
    // Check if file is broken
    try {
      await supabaseAdmin.storage.from(bucket).createSignedUrl(filename, 60);
    } catch {
      return "broken";
    }

    // Check if file is referenced
    const fileUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${bucket}/${filename}`;
    
    const { data: songs } = await supabaseAdmin.from("songs").select("audio_url, cover_url, video_url").or(`audio_url.eq.${fileUrl},cover_url.eq.${fileUrl},video_url.eq.${fileUrl}`);
    const { data: artists } = await supabaseAdmin.from("artists").select("image_url").eq("image_url", fileUrl);
    const { data: profiles } = await supabaseAdmin.from("admin").select("image_url").eq("image_url", fileUrl);
    const { data: banners } = await supabaseAdmin.from("banners").select("image_url").eq("image_url", fileUrl);

    const isReferenced = (songs?.length || 0) > 0 || (artists?.length || 0) > 0 || (profiles?.length || 0) > 0 || (banners?.length || 0) > 0;
    
    if (!isReferenced) return "unused";
    return "active";
  } catch {
    return "orphan";
  }
}

export async function deleteStorageFile(path: string): Promise<{ success: boolean; error?: string }> {
  try {
    const [bucket, ...filenameParts] = path.split("/");
    const filename = filenameParts.join("/");

    const { error } = await supabaseAdmin.storage.from(bucket).remove([filename]);

    if (error) throw error;

    revalidatePath("/admin/storage");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete file:", error);
    return { success: false, error: error instanceof Error ? error.message : "Failed to delete file" };
  }
}

export async function deleteUnusedFiles(): Promise<{ success: boolean; deleted: number; error?: string }> {
  try {
    const files = await getStorageFiles(undefined, "unused");
    let deleted = 0;

    for (const file of files) {
      const result = await deleteStorageFile(file.path);
      if (result.success) deleted++;
    }

    revalidatePath("/admin/storage");

    return { success: true, deleted };
  } catch (error) {
    console.error("Failed to delete unused files:", error);
    return { success: false, deleted: 0, error: error instanceof Error ? error.message : "Failed to delete unused files" };
  }
}

export async function deleteBrokenFiles(): Promise<{ success: boolean; deleted: number; error?: string }> {
  try {
    const files = await getStorageFiles(undefined, "broken");
    let deleted = 0;

    for (const file of files) {
      const result = await deleteStorageFile(file.path);
      if (result.success) deleted++;
    }

    revalidatePath("/admin/storage");

    return { success: true, deleted };
  } catch (error) {
    console.error("Failed to delete broken files:", error);
    return { success: false, deleted: 0, error: error instanceof Error ? error.message : "Failed to delete broken files" };
  }
}

export async function cleanupOrphanFiles(): Promise<{ success: boolean; deleted: number; error?: string }> {
  try {
    const files = await getStorageFiles(undefined, "orphan");
    let deleted = 0;

    for (const file of files) {
      const result = await deleteStorageFile(file.path);
      if (result.success) deleted++;
    }

    revalidatePath("/admin/storage");

    return { success: true, deleted };
  } catch (error) {
    console.error("Failed to cleanup orphan files:", error);
    return { success: false, deleted: 0, error: error instanceof Error ? error.message : "Failed to cleanup orphan files" };
  }
}


