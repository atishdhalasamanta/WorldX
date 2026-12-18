import { NextRequest, NextResponse } from "next/server";
import { uploadToCloudinary } from "@/lib/cloudinary/upload";
import { verifySessionToken, ADMIN_COOKIE_NAME } from "@/lib/admin/session-token";
import { diagnoseUploadError, logDiagnostic } from "@/lib/diagnostics";

export const runtime = "nodejs";

async function getAdminFromSession(req: NextRequest): Promise<{ id: string; role: string } | null> {
  const cookieStore = req.cookies;
  const sessionCookie = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!sessionCookie) return null;

  const session = verifySessionToken(sessionCookie);
  if (!session) return null;

  return { id: session.sub, role: session.role };
}

async function isAdmin(req: NextRequest): Promise<boolean> {
  const admin = await getAdminFromSession(req);
  return admin?.role === "admin";
}

export async function POST(req: NextRequest) {
  try {
    if (!(await isAdmin(req))) {
      return NextResponse.json({ success: false, error: "Unauthorized. Admin only." }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const folder = (formData.get("folder") as string | null)?.trim() || "tunex/audio";
    const publicId = (formData.get("public_id") as string | null)?.trim() || undefined;

    if (!file || file.size === 0) {
      return NextResponse.json({ success: false, error: "No file provided" }, { status: 400 });
    }

    const allowedTypes = [
      "audio/mpeg",
      "audio/mp3",
      "audio/wav",
      "audio/flac",
      "audio/ogg",
      "audio/aac",
      "audio/mp4",
      "audio/x-m4a",
    ];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: `Invalid audio format: ${file.type}. Allowed: MP3, WAV, FLAC, OGG, AAC` },
        { status: 400 }
      );
    }

    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: `Audio too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: 50MB` },
        { status: 400 }
      );
    }

    const uploadResult = await uploadToCloudinary({
      file,
      folder,
      publicId: publicId ? `${publicId}` : undefined,
      resourceType: "video",
    });

    return NextResponse.json({
      success: true,
      secure_url: uploadResult.url,
      public_id: uploadResult.publicId,
      resource_type: uploadResult.resourceType,
      format: uploadResult.format,
      bytes: uploadResult.bytes,
      duration: uploadResult.duration,
    });
  } catch (error) {
    const diagnostic = diagnoseUploadError(error);
    logDiagnostic(diagnostic);
    return NextResponse.json(
      { success: false, error: diagnostic.userFacingMessage, code: diagnostic.code },
      { status: 500 }
    );
  }
}
