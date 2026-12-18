import "server-only";

import { clerkClient } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { NotificationPreferences } from "@/lib/user-settings";

export interface SendUserNotificationInput {
  targetUserId: string;
  targetClerkUserId?: string | null;
  title: string;
  message: string;
  type: "release" | "song" | "playlist" | "recommendation" | "party" | "social" | "system";
  actionUrl?: string;
  actionText?: string;
  preferenceKey?: keyof NotificationPreferences;
  data?: Record<string, unknown>;
}

/**
 * Sends a notification to a TuneX user while respecting their stored NotificationPreferences.
 */
export async function sendUserNotification(
  input: SendUserNotificationInput
): Promise<{ sent: boolean; skipped?: boolean }> {
  try {
    const clerkId = input.targetClerkUserId || (input.targetUserId.startsWith("user_") ? input.targetUserId : null);

    if (clerkId && input.preferenceKey) {
      try {
        const client = await clerkClient();
        const user = await client.users.getUser(clerkId);
        const stored = (user.privateMetadata as { tunexSettings?: { notification_prefs?: Partial<NotificationPreferences> } } | undefined)
          ?.tunexSettings;
        const prefs = stored?.notification_prefs;
        if (prefs && prefs[input.preferenceKey] === false) {
          return { sent: false, skipped: true };
        }
        if (prefs && prefs.push === false && prefs.email === false) {
          return { sent: false, skipped: true };
        }
      } catch {
        // Proceed with delivery if Clerk metadata check is unavailable
      }
    }

    await supabaseAdmin.from("notifications").insert({
      user_id: clerkId || input.targetUserId,
      title: input.title,
      message: input.message,
      type: input.type,
      data: input.data || {},
      action_url: input.actionUrl || null,
      action_text: input.actionText || null,
    });

    return { sent: true };
  } catch {
    return { sent: false };
  }
}
