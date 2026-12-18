import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, ADMIN_COOKIE_NAME } from "@/lib/admin/session-token";
import {
  importUrlToCloudinary,
  uploadImageBufferToCloudinary,
  normalizeImageValue,
} from "@/lib/cloudinary/image-service.server";
import { getServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function getAdminFromSession(
  req: NextRequest
): Promise<{ id: string; role: string } | null> {
  const cookieStore = req.cookies;
  const sessionCookie = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!sessionCookie) return null;

  const session = verifySessionToken(sessionCookie);
  if (!session) return null;

  return { id: session.sub, role: session.role };
}

async function isAdmin(req: NextRequest): Promise<boolean> {
  const admin = await getAdminFromSession(req);
  if (admin?.role === "admin") return true;

  // Also check supabase admin_accounts if bearer token or sb cookie is present
  try {
    const supabase = await getServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from("admin_accounts")
        .select("role")
        .eq("supabase_user_id", user.id)
        .maybeSingle();
      if (data?.role === "admin") return true;
    }
  } catch {
    // Ignore fallback errors
  }

  return false;
}

export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin(req))) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Admin only." },
        { status: 403 }
      );
    }

    const contentType = req.headers.get("content-type") || "";
    let file: File | null = null;
    let imageUrl: string | null = null;
    let folder = "tunex/images";
    let publicId: string | undefined;

    if (contentType.includes("application/json")) {
      const body = await req.json().catch(() => ({}));
      imageUrl = normalizeImageValue(body.imageUrl || body.url || body.cover_url);
      if (body.folder && typeof body.folder === "string") {
        folder = body.folder.trim();
      }
      if (body.public_id && typeof body.public_id === "string") {
        publicId = body.public_id.trim();
      }
    } else {
      const formData = await req.formData();
      file = formData.get("file") as File | null;
      imageUrl = normalizeImageValue(
        formData.get("imageUrl") || formData.get("url") || formData.get("coverUrl")
      );
      const folderInput = formData.get("folder") as string | null;
      if (folderInput?.trim()) folder = folderInput.trim();
      const publicIdInput = formData.get("public_id") as string | null;
      if (publicIdInput?.trim()) publicId = publicIdInput.trim();
    }

    // 1. Direct file upload
    if (file && file.size > 0) {
      const allowedTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
        "image/avif",
      ];
      if (!allowedTypes.includes(file.type)) {
        return NextResponse.json(
          {
            success: false,
            error: `Invalid image format: ${file.type}. Allowed: JPG, PNG, WEBP, GIF`,
          },
          { status: 400 }
        );
      }

      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        return NextResponse.json(
          {
            success: false,
            error: `Image too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: 10MB`,
          },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const result = await uploadImageBufferToCloudinary({
        buffer,
        folder,
        publicId,
        mimeType: file.type,
      });

      return NextResponse.json({
        success: true,
        secure_url: result.url,
        public_id: result.publicId,
        format: result.format,
        bytes: result.bytes,
      });
    }

    // 2. External URL import
    if (imageUrl) {
      const result = await importUrlToCloudinary({
        url: imageUrl,
        folder,
        publicId,
      });

      return NextResponse.json({
        success: true,
        secure_url: result.url,
        public_id: result.publicId,
        format: result.format,
        bytes: result.bytes,
      });
    }

    return NextResponse.json(
      { success: false, error: "Please provide an image file or a valid image URL." },
      { status: 400 }
    );
  } catch (error) {
    console.error("[api/cloudinary/upload/image] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Image upload failed",
      },
      { status: 500 }
    );
  }
}
