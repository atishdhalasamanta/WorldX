import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isValidImageCandidateUrl } from "@/lib/artists/enrichment-validators";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function probeImageUrl(url: string | null): Promise<{
  url: string | null;
  validFormat: boolean;
  reachable: boolean | null;
  statusCode: number | null;
  contentType: string | null;
  error?: string;
}> {
  if (!url) {
    return { url: null, validFormat: false, reachable: null, statusCode: null, contentType: null };
  }
  const validFormat = isValidImageCandidateUrl(url);
  if (!validFormat) {
    return {
      url,
      validFormat: false,
      reachable: false,
      statusCode: null,
      contentType: null,
      error: "Failed HTTPS/format validation",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
    });
    if (res.status === 405 || res.status === 403) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        cache: "no-store",
      });
    }
    const contentType = res.headers.get("content-type");
    const isImage = !contentType || contentType.toLowerCase().startsWith("image/");
    return {
      url,
      validFormat: true,
      reachable: res.ok && isImage,
      statusCode: res.status,
      contentType,
      error: !res.ok
        ? `HTTP ${res.status}`
        : !isImage
          ? `Non-image content-type: ${contentType}`
          : undefined,
    };
  } catch (err) {
    return {
      url,
      validFormat: true,
      reachable: false,
      statusCode: null,
      contentType: null,
      error: err instanceof Error ? err.message : "Network error",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      action?: "probe" | "clear_fields";
      artistId?: string;
      fields?: Array<"photo_url" | "banner_url" | "cover_image_url">;
    };

    if (!body.artistId) {
      return NextResponse.json({ success: false, error: "artistId is required" }, { status: 400 });
    }

    const { data: artist, error } = await supabaseAdmin
      .from("artists")
      .select("id, name, normalized_name, slug, photo_url, banner_url, cover_image_url")
      .eq("id", body.artistId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error || !artist) {
      return NextResponse.json({ success: false, error: "Artist not found" }, { status: 404 });
    }

    if (body.action === "clear_fields") {
      const allowedFields = (body.fields || []).filter((f): f is "photo_url" | "banner_url" | "cover_image_url" =>
        ["photo_url", "banner_url", "cover_image_url"].includes(f),
      );
      if (allowedFields.length === 0) {
        return NextResponse.json({ success: false, error: "No valid image fields provided" }, { status: 400 });
      }

      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      for (const f of allowedFields) {
        patch[f] = null;
      }

      const { error: updErr } = await supabaseAdmin
        .from("artists")
        .update(patch)
        .eq("id", artist.id);

      if (updErr) {
        return NextResponse.json({ success: false, error: updErr.message }, { status: 500 });
      }

      await supabaseAdmin.from("artist_detection_logs").insert({
        artist_id: artist.id,
        raw_name: artist.name,
        normalized_name: artist.normalized_name || artist.name.toLowerCase(),
        role: "primary",
        action: "image_flagged",
        source: "image_integrity",
        details: { cleared_fields: allowedFields },
        created_by: admin.supabase_user_id || null,
      });

      revalidatePath("/admin/artists/auto-detection");
      revalidatePath("/admin/artists");

      return NextResponse.json({ success: true, clearedFields: allowedFields });
    }

    const [photo, banner, cover] = await Promise.all([
      probeImageUrl(artist.photo_url),
      probeImageUrl(artist.banner_url),
      probeImageUrl(artist.cover_image_url),
    ]);

    return NextResponse.json({
      success: true,
      artistId: artist.id,
      artistName: artist.name,
      results: {
        photo_url: photo,
        banner_url: banner,
        cover_image_url: cover,
      },
    });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/image-check] POST failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Image check failed" },
      { status: 500 },
    );
  }
}
