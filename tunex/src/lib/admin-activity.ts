import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";

export type ActivityLogInput = {
  adminId: string;
  action: string;
  description?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export async function logAdminActivity(input: ActivityLogInput): Promise<void> {
  try {
    await supabaseAdmin.from("admin_activity_log").insert({
      admin_id: input.adminId,
      activity_type: input.action,
      activity_description: input.description ?? input.action,
      metadata: input.metadata ?? {},
      ip_address: input.ipAddress ?? null,
      user_agent: input.userAgent ?? null,
    });
  } catch (error) {
    console.error("[activity] Failed to log admin activity:", error);
  }
}
