import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { canUserDownload } from "@/lib/premium-entitlement";

function sanitizeFilenamePart(value: string) {
  return value
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const songId = request.nextUrl.searchParams.get("song_id");
    const downloadType = request.nextUrl.searchParams.get("download_type") || "audio";

    if (!songId) {
      return NextResponse.json({ error: "song_id is required" }, { status: 400 });
    }

    // This is checked server-side as well as in the player UI, so a user
    // cannot bypass an admin-disabled download feature with a direct request.
    const { data: featureSetting } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", "player_features_config")
      .maybeSingle();
    const config = featureSetting?.value as { download?: { enabled?: boolean } } | null;
    if (config?.download?.enabled === false) {
      return NextResponse.json({ error: "Downloads are currently disabled" }, { status: 403 });
    }

    // Check entitlement server-side
    const entitlementCheck = await canUserDownload(userId, downloadType as "audio" | "video");
    
    if (!entitlementCheck.canDownload) {
      return NextResponse.json(
        { error: entitlementCheck.reason || "Download not allowed" },
        { status: 403 }
      );
    }

    // Fetch song details
    const { data: song, error: songError } = await supabaseAdmin
      .from("songs")
      .select("id, title, artist, audio_url, video_url, has_video, published, deleted_at, metadata")
      .eq("id", songId)
      .maybeSingle();

    if (songError || !song || !song.published || song.deleted_at) {
      return NextResponse.json({ error: "Song not found" }, { status: 404 });
    }

    const meta = (song.metadata as Record<string, unknown> | null) || {};
    if (meta.download_disabled === true || meta.is_downloadable === false) {
      return NextResponse.json(
        { error: "Offline download is disabled for this track due to licensing restrictions." },
        { status: 403 }
      );
    }

    const fileUrl = downloadType === "video" && song.has_video ? song.video_url : song.audio_url;
    
    if (!fileUrl) {
      return NextResponse.json({ error: "File not available for download" }, { status: 404 });
    }

    // If it's a Supabase storage path, create a signed URL
    let signedUrl = fileUrl;
    if (fileUrl.includes("/storage/v1/object/")) {
      const pathMatch = fileUrl.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)/);
      if (pathMatch) {
        const bucket = pathMatch[1];
        const path = pathMatch[2];
        const signedResult = await supabaseAdmin.storage
          .from(bucket)
          .createSignedUrl(path, 300);

        const signedData = signedResult.data;
        const signedError = signedResult.error;

        if (signedError || !signedData?.signedUrl) {
          console.error("Failed to create signed URL:", signedError);
          return NextResponse.json({ error: "Failed to generate download link" }, { status: 500 });
        }
        signedUrl = signedData.signedUrl;
      }
    }

    // Record the download
    const title = sanitizeFilenamePart(song.title || "TuneX track") || "TuneX track";
    const artist = sanitizeFilenamePart(song.artist || "TuneX") || "TuneX";
    const fileName = `${artist} - ${title}.${downloadType === "video" ? "mp4" : "mp3"}`;
    
    // Estimate file size by making a HEAD request
    let fileSize: number | null = null;
    try {
      const headResponse = await fetch(signedUrl, { method: "HEAD" });
      if (headResponse.ok) {
        const contentLength = headResponse.headers.get("content-length");
        if (contentLength) {
          fileSize = parseInt(contentLength, 10);
        }
      }
    } catch {
      // File size is best-effort
    }

    const { createPlaybackToken } = await import("@/lib/playback/token");
    const { token } = createPlaybackToken(userId, songId);
    const protectedStreamUrl =
      downloadType === "audio"
        ? `/api/playback/stream/${encodeURIComponent(songId)}?pt=${encodeURIComponent(token)}&download=1`
        : signedUrl;

    const { error: insertError } = await supabaseAdmin
      .from("download_history")
      .insert({
        user_id: userId,
        song_id: songId,
        download_type: downloadType,
        file_url: protectedStreamUrl,
        file_name: fileName,
        file_size: fileSize,
        status: "completed",
      });

    if (insertError) {
      console.error("Failed to record download:", insertError);
    }

    return NextResponse.json({
      url: protectedStreamUrl,
      file_name: fileName,
      file_size: fileSize,
      song_id: songId,
    });
  } catch (error) {
    console.error("Download authorize error:", error);
    return NextResponse.json({ error: "Failed to authorize download" }, { status: 500 });
  }
}
