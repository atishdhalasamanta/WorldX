import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  getUserReleaseReminders,
  saveUserReleaseReminder,
  deleteUserReleaseReminder,
  dismissUserReleaseReminder,
} from "@/lib/release-radar/repository";
import type { ReleaseType, ReminderTiming } from "@/types/release-radar";

export const runtime = "nodejs";

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return fail("Unauthorized. Please sign in.", 401);
    }

    const reminders = await getUserReleaseReminders(userId);
    return ok(reminders);
  } catch (err) {
    console.error("[api/user/release-reminders] GET error:", err);
    return fail("Failed to fetch release reminders.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return fail("Unauthorized. Please sign in to save release reminders.", 401);
    }

    let body: {
      releaseId?: string;
      releaseType?: ReleaseType;
      title?: string;
      artistName?: string;
      releaseDate?: string;
      coverUrl?: string | null;
      timing?: ReminderTiming;
    };

    try {
      body = await req.json();
    } catch {
      return fail("Invalid JSON payload.", 400);
    }

    if (!body.releaseId || typeof body.releaseId !== "string") {
      return fail("Missing releaseId.", 400);
    }
    if (!body.title || typeof body.title !== "string") {
      return fail("Missing title.", 400);
    }
    if (!body.releaseDate || typeof body.releaseDate !== "string") {
      return fail("Missing releaseDate.", 400);
    }

    const res = await saveUserReleaseReminder(userId, {
      releaseId: body.releaseId,
      releaseType: (body.releaseType || "single") as ReleaseType,
      title: body.title,
      artistName: body.artistName || "Unknown Artist",
      releaseDate: body.releaseDate,
      coverUrl: body.coverUrl,
      timing: body.timing || "on_release",
    });

    if (!res.success) {
      return fail(res.error || "Failed to save release reminder.", 400);
    }

    return ok(res.reminder, 201);
  } catch (err) {
    console.error("[api/user/release-reminders] POST error:", err);
    return fail("Failed to save release reminder.", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return fail("Unauthorized.", 401);
    }

    const { searchParams } = new URL(req.url);
    const releaseId = searchParams.get("releaseId") || searchParams.get("id");

    if (!releaseId) {
      return fail("Missing releaseId or id parameter.", 400);
    }

    const res = await deleteUserReleaseReminder(userId, releaseId);
    if (!res.success) {
      return fail(res.error || "Failed to remove reminder.", 400);
    }

    return ok({ message: "Reminder deleted successfully." });
  } catch (err) {
    console.error("[api/user/release-reminders] DELETE error:", err);
    return fail("Failed to delete release reminder.", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return fail("Unauthorized.", 401);
    }

    const body = await req.json().catch(() => ({}));
    const reminderId = body.id || body.reminderId;

    if (!reminderId) {
      return fail("Missing reminder id.", 400);
    }

    if (body.action === "dismiss") {
      const res = await dismissUserReleaseReminder(userId, reminderId);
      if (!res.success) return fail(res.error || "Failed to dismiss reminder.", 400);
      return ok({ message: "Reminder dismissed." });
    }

    if (body.timing) {
      const res = await saveUserReleaseReminder(userId, {
        releaseId: body.releaseId,
        releaseType: body.releaseType,
        title: body.title,
        artistName: body.artistName,
        releaseDate: body.releaseDate,
        coverUrl: body.coverUrl,
        timing: body.timing,
      });
      if (!res.success) return fail(res.error || "Failed to update reminder timing.", 400);
      return ok(res.reminder);
    }

    return fail("Unknown action.", 400);
  } catch (err) {
    console.error("[api/user/release-reminders] PATCH error:", err);
    return fail("Failed to update reminder.", 500);
  }
}
