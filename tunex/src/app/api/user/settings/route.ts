import { NextRequest, NextResponse } from "next/server";

import { auth } from "@clerk/nextjs/server";
import {
  getCurrentUserSettings,
  updateCurrentUserSettings,
  type UpdateUserSettingsInput,
} from "@/lib/user-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const settings = await getCurrentUserSettings();
    if (!settings) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: settings });
  } catch {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthenticated" }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as UpdateUserSettingsInput | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid request body" }, { status: 400 });
    }

    const result = await updateCurrentUserSettings({
      timezone: body.timezone,
      full_name: body.full_name,
      username: body.username,
      bio: body.bio,
      country: body.country,
      state: body.state,
      city: body.city,
      country_code: body.country_code,
      public_profile: body.public_profile,
      show_activity: body.show_activity,
      show_online_status: body.show_online_status,
      analytics_opt_out: body.analytics_opt_out,
      preferred_moods: body.preferred_moods,
      preferred_genres: body.preferred_genres,
      preferred_languages: body.preferred_languages,
      notification_prefs: body.notification_prefs,
      appearance: body.appearance,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    const updated = await getCurrentUserSettings();
    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
