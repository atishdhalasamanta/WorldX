import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { validateAudioLabProfile } from "@/lib/audio-lab/validation";
import { AudioLabProfile } from "@/types/audio-lab";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface AudioLabMetadata {
  profiles: AudioLabProfile[];
  activeProfileId?: string | null;
  enabled?: boolean;
  updatedAt?: string;
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthenticated", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const raw = (user.privateMetadata?.audioLab as AudioLabMetadata | undefined) || null;

    if (!raw) {
      return NextResponse.json({
        success: true,
        data: {
          profiles: [],
          activeProfileId: null,
          enabled: true,
        },
      });
    }

    const sanitizedProfiles: AudioLabProfile[] = [];
    if (Array.isArray(raw.profiles)) {
      for (const item of raw.profiles) {
        const val = validateAudioLabProfile(item);
        if (val.isValid && val.sanitized) {
          sanitizedProfiles.push(val.sanitized);
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        profiles: sanitizedProfiles,
        activeProfileId: typeof raw.activeProfileId === "string" ? raw.activeProfileId : null,
        enabled: typeof raw.enabled === "boolean" ? raw.enabled : true,
      },
    });
  } catch (error) {
    console.error("[AudioLab API] GET error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve sound profiles." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthenticated", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid payload body." },
        { status: 400 }
      );
    }

    const rawProfiles = Array.isArray(body.profiles) ? body.profiles : [];
    if (rawProfiles.length > 30) {
      return NextResponse.json(
        { success: false, error: "Maximum profile limit reached (30 profiles)." },
        { status: 400 }
      );
    }

    const sanitizedProfiles: AudioLabProfile[] = [];
    for (const item of rawProfiles) {
      const val = validateAudioLabProfile(item);
      if (!val.isValid || !val.sanitized) {
        return NextResponse.json(
          { success: false, error: `Invalid profile payload: ${val.errors.join(", ")}` },
          { status: 400 }
        );
      }
      sanitizedProfiles.push(val.sanitized);
    }

    const activeProfileId =
      typeof body.activeProfileId === "string" && body.activeProfileId.length > 0
        ? body.activeProfileId
        : null;

    const enabled = typeof body.enabled === "boolean" ? body.enabled : true;

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const existingMetadata = (user.privateMetadata || {}) as Record<string, unknown>;

    const updatedAudioLab: AudioLabMetadata = {
      profiles: sanitizedProfiles,
      activeProfileId,
      enabled,
      updatedAt: new Date().toISOString(),
    };

    await client.users.updateUserMetadata(userId, {
      privateMetadata: {
        ...existingMetadata,
        audioLab: updatedAudioLab,
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedAudioLab,
    });
  } catch (error) {
    console.error("[AudioLab API] POST error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to save sound profiles." },
      { status: 500 }
    );
  }
}
