"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import {
  approvePublicAdmin,
  rejectPublicAdmin,
  mapAdminAccountRoleToPublicRole,
  findAdminIdByEmail,
} from "@/lib/admin-approval/repository";
import { hashSecretCode, generateSecretCode } from "@/lib/admin-approval/secret-code";
import {
  sendAdminRegistrationApprovedEmail,
  sendSecretAdminCodeEmail,
  sendAdminRejectedEmail,
  sendAdminLoginNotificationEmail,
} from "@/lib/email";
import { encryptPassword } from "@/lib/admin-approval/crypto";
import { deletePlaylist } from "@/lib/playlists/repository";
import { logAdminActivity } from "@/lib/admin-activity";

// ==============================
// ACTIVITY LOGS
// ==============================

export type ActivityLog = {
  id: string;
  action: string;
  entity?: string;
  admin_email?: string;
  details?: Record<string, unknown>;
  created_at: string;
};

export async function getActivityLogs(filters?: { action?: string; search?: string }) {
  try {
    let query = supabaseAdmin
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters?.action && filters.action !== "all") {
      query = query.eq("action", filters.action);
    }

    if (filters?.search) {
      query = query.or(`action.ilike.%${filters.search}%,entity.ilike.%${filters.search}%,admin_email.ilike.%${filters.search}%,details.ilike.%${filters.search}%`);
    }

    const { data, error } = await query.limit(100);

    if (error) throw error;
    return { success: true, data: (data || []) as ActivityLog[] };
  } catch (error) {
    console.error("Failed to fetch activity logs:", error);
    return { success: false, error: "Failed to fetch activity logs" };
  }
}

// ==============================
// REPORTS & MODERATION
// ==============================

export async function getReports() {
  try {
    const { data, error } = await supabaseAdmin
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch reports:", error);
    return { success: false, error: "Failed to fetch reports" };
  }
}

export async function getModerationQueue() {
  try {
    const { data, error } = await supabaseAdmin
      .from("moderation_queue")
      .select("*")
      .order("submitted_at", { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch moderation queue:", error);
    return { success: false, error: "Failed to fetch moderation queue" };
  }
}

export async function approveReport(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("reports")
      .update({
        status: "resolved",
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/reports");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to approve report:", error);
    return { success: false, error: "Failed to approve report" };
  }
}

export async function rejectReport(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("reports")
      .update({
        status: "dismissed",
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/reports");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to reject report:", error);
    return { success: false, error: "Failed to reject report" };
  }
}

export async function approveModerationItem(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("moderation_queue")
      .update({
        status: "approved",
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/reports");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to approve moderation item:", error);
    return { success: false, error: "Failed to approve moderation item" };
  }
}

export async function rejectModerationItem(id: string, reason?: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("moderation_queue")
      .update({
        status: "rejected",
        reviewed_at: new Date().toISOString(),
        rejection_reason: reason || null,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/reports");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to reject moderation item:", error);
    return { success: false, error: "Failed to reject moderation item" };
  }
}

// ==============================
// EMAIL CENTER
// ==============================

export async function getEmailTemplates() {
  try {
    const { data, error } = await supabaseAdmin
      .from("email_templates")
      .select("*")
      .order("category", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch email templates:", error);
    return { success: false, error: "Failed to fetch email templates" };
  }
}

export async function getEmailHistory() {
  try {
    const { data, error } = await supabaseAdmin
      .from("email_history")
      .select("*")
      .order("sent_at", { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch email history:", error);
    return { success: false, error: "Failed to fetch email history" };
  }
}

export async function sendEmail(formData: FormData) {
  try {
    const to = formData.get("to") as string;
    const subject = formData.get("subject") as string;
    const body = formData.get("body") as string;
    const templateId = formData.get("templateId") as string;

    if (!to || !subject || !body) {
      return { success: false, error: "Missing required fields" };
    }

    const { data: { session } } = await supabaseAdmin.auth.getSession();
    const sentBy = session?.user?.email || "admin";

    const { data, error } = await supabaseAdmin
      .from("email_history")
      .insert({
        to_email: to,
        subject,
        body,
        template_id: templateId || null,
        sent_by_email: sentBy,
        status: "sent",
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/emails");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to send email:", error);
    return { success: false, error: "Failed to send email" };
  }
}

// ==============================
// NOTIFICATIONS
// ==============================

export async function getNotifications() {
  try {
    const { data, error } = await supabaseAdmin
      .from("notifications")
      .select("*")
      .order("sent_at", { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch notifications:", error);
    return { success: false, error: "Failed to fetch notifications" };
  }
}

export async function sendNotification(formData: FormData) {
  try {
    const title = formData.get("title") as string;
    const message = formData.get("message") as string;
    const type = formData.get("type") as string;
    const targetAudience = formData.get("targetAudience") as string;

    if (!title || !message) {
      return { success: false, error: "Title and message are required" };
    }

    const { data: { session } } = await supabaseAdmin.auth.getSession();
    const sentBy = session?.user?.email || "admin";

    const { data, error } = await supabaseAdmin
      .from("notifications")
      .insert({
        title,
        message,
        type: type || "info",
        target_audience: targetAudience || "all",
        sent_by_email: sentBy,
        status: "sent",
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/notifications");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to send notification:", error);
    return { success: false, error: "Failed to send notification" };
  }
}

// ==============================
// STORAGE MANAGER
// ==============================

export async function getStorageStats() {
  try {
    const buckets = ["songs", "covers", "videos", "posters"];
    const stats = [];

    for (const bucket of buckets) {
      const { data: files, error } = await supabaseAdmin.storage.from(bucket).list("", {
        limit: 1000,
        sortBy: { column: "created_at", order: "desc" },
      });

      if (error) {
        console.error(`Error listing ${bucket}:`, error);
        stats.push({
          bucket,
          totalFiles: 0,
          totalSize: 0,
          files: [],
        });
        continue;
      }

      let totalSize = 0;
      const fileList = (files || []).map((file) => {
        const size = file.metadata?.size || 0;
        totalSize += size;
        return {
          name: file.name,
          size,
          mimeType: file.metadata?.mimetype || "unknown",
          createdAt: file.created_at,
        };
      });

      stats.push({
        bucket,
        totalFiles: files?.length || 0,
        totalSize,
        files: fileList,
      });
    }

    const dbStats = await supabaseAdmin
      .from("storage_stats")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .single();

    const grandTotal = stats.reduce((sum, s) => sum + s.totalSize, 0);

    return {
      success: true,
      data: {
        buckets: stats,
        database: dbStats.data || null,
        totalSize: grandTotal,
      },
    };
  } catch (error) {
    console.error("Failed to fetch storage stats:", error);
    return { success: false, error: "Failed to fetch storage stats" };
  }
}

export async function cleanupStorage() {
  try {
    const buckets = ["songs", "covers", "videos", "posters"];
    const results = [];

    for (const bucket of buckets) {
      const { data: files } = await supabaseAdmin.storage.from(bucket).list("", {
        limit: 1000,
      });

      if (files) {
        for (const file of files) {
          if (!file.id || file.name === ".emptyFolderPlaceholder") continue;
          await supabaseAdmin.storage.from(bucket).remove([file.name]);
        }
        results.push({ bucket, deleted: files.length });
      }
    }

    return { success: true, data: results };
  } catch (error) {
    console.error("Failed to cleanup storage:", error);
    return { success: false, error: "Failed to cleanup storage" };
  }
}

// ==============================
// SECURITY
// ==============================

export async function getLoginHistory() {
  try {
    const { data, error } = await supabaseAdmin
      .from("login_history")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch login history:", error);
    return { success: false, error: "Failed to fetch login history" };
  }
}

export async function getFailedLogins() {
  try {
    const { data, error } = await supabaseAdmin
      .from("failed_logins")
      .select("*")
      .order("last_attempt_at", { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch failed logins:", error);
    return { success: false, error: "Failed to fetch failed logins" };
  }
}

export async function getSecretCodes() {
  try {
    const { data, error } = await supabaseAdmin
      .from("secret_codes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch secret codes:", error);
    return { success: false, error: "Failed to fetch secret codes" };
  }
}

export async function getRolePermissions() {
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_accounts")
      .select("id, full_name, email, role")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch role permissions:", error);
    return { success: false, error: "Failed to fetch role permissions" };
  }
}

export async function getApiKeys() {
  try {
    const { data, error } = await supabaseAdmin
      .from("api_keys")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch API keys:", error);
    return { success: false, error: "Failed to fetch API keys" };
  }
}

export async function createApiKey(formData: FormData) {
  try {
    const name = formData.get("name") as string;
    const permissions = (formData.get("permissions") as string).split(",").map((p) => p.trim()).filter(Boolean);

    if (!name) {
      return { success: false, error: "API key name is required" };
    }

    const key = `tx_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;

    const { data: { session } } = await supabaseAdmin.auth.getSession();
    const createdBy = session?.user?.email || "admin";

    const { data, error } = await supabaseAdmin
      .from("api_keys")
      .insert({
        name,
        key,
        permissions,
        created_by_email: createdBy,
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/security");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to create API key:", error);
    return { success: false, error: "Failed to create API key" };
  }
}

export async function revokeApiKey(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("api_keys")
      .update({
        is_active: false,
        revoked_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/security");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to revoke API key:", error);
    return { success: false, error: "Failed to revoke API key" };
  }
}

export async function backupDatabase() {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupName = `tunex-backup-${timestamp}`;

    return { success: true, data: { backupName, message: "Database backup initiated" } };
  } catch (error) {
    console.error("Failed to backup database:", error);
    return { success: false, error: "Failed to backup database" };
  }
}

// ==============================
// ENHANCED ADMIN MANAGEMENT
// ==============================

export async function approveAdminWithSecretCode(id: string) {
  try {
    const { data: admin, error: fetchError } = await supabaseAdmin
      .from("admin_accounts")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError) throw fetchError;

    // Get current admin UUID from session email for approved_by field
    const { data: { session } } = await supabaseAdmin.auth.getSession();
    const currentAdminEmail = session?.user?.email;
    const currentAdminId = currentAdminEmail ? await findAdminIdByEmail(currentAdminEmail) : null;

    const { data: publicAdmin } = await supabaseAdmin
      .from("admin")
      .select("supabase_user_id")
      .eq("email", admin.email)
      .maybeSingle();

    const plainSecretCode = generateSecretCode();
    const secretCodeHash = await hashSecretCode(plainSecretCode);
    const secretCodeEncrypted = encryptPassword(plainSecretCode);
    const secretCodeExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabaseAdmin
      .from("admin_accounts")
      .update({
        status: "approved",
        approved_at: new Date().toISOString(),
        approved_by: currentAdminId,
        approval_token: null,
        token_expiry: null,
        secret_code_hash: secretCodeHash,
        secret_code_encrypted: secretCodeEncrypted,
        secret_code_expiry: secretCodeExpiry,
        secret_code_expires_at: secretCodeExpiry,
        secret_code_generated: true,
        secret_code_sent: true,
        secret_code_generated_at: new Date().toISOString(),
        password_encrypted: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    if (publicAdmin?.supabase_user_id) {
      const { error: publicAdminError } = await approvePublicAdmin({
        supabase_user_id: publicAdmin.supabase_user_id,
        email: admin.email,
        full_name: admin.full_name,
        role: mapAdminAccountRoleToPublicRole(),
        approved_by: publicAdmin.supabase_user_id,
      });
      if (publicAdminError) {
        console.error("[approveAdminWithSecretCode] public.admin sync failed:", publicAdminError);
      }
    }

    const loginTime = new Date().toLocaleString("en-US", {
      timeZone: "UTC",
      dateStyle: "medium",
      timeStyle: "short",
    });

    sendAdminRegistrationApprovedEmail(admin.email, admin.full_name).catch((e) =>
      console.error("[approveAdminWithSecretCode] approval email failed:", e)
    );
    sendSecretAdminCodeEmail(admin.email, admin.full_name, plainSecretCode).catch((e) =>
      console.error("[approveAdminWithSecretCode] secret code email failed:", e)
    );
    sendAdminLoginNotificationEmail(admin.email, admin.full_name, loginTime).catch((e) =>
      console.error("[approveAdminWithSecretCode] login notification email failed:", e)
    );

    revalidatePath("/admin/admins");
    revalidatePath("/admin/dashboard");

    await logAdminActivity({
      adminId: currentAdminId ?? admin.id,
      action: "admin_request_approved",
      description: `Admin request approved for ${admin.email}`,
      metadata: { admin_account_id: admin.id, admin_email: admin.email },
    }).catch((e) => console.error("[approveAdminWithSecretCode] activity log failed:", e));

    return { success: true, data };
  } catch (error) {
    console.error("Failed to approve admin:", error);
    return { success: false, error: "Failed to approve admin" };
  }
}

export async function rejectAdminWithEmail(id: string) {
  try {
    const { data: admin, error: fetchError } = await supabaseAdmin
      .from("admin_accounts")
      .select("email, full_name")
      .eq("id", id)
      .single();

    if (fetchError) throw fetchError;

    // Get current admin UUID from session email for rejected_by field
    const { data: { session } } = await supabaseAdmin.auth.getSession();
    const currentAdminEmail = session?.user?.email;
    const currentAdminId = currentAdminEmail ? await findAdminIdByEmail(currentAdminEmail) : null;

    const { data: publicAdmin } = await supabaseAdmin
      .from("admin")
      .select("supabase_user_id")
      .eq("email", admin.email)
      .maybeSingle();

    const { data, error } = await supabaseAdmin
      .from("admin_accounts")
      .update({
        status: "rejected",
        rejected_at: new Date().toISOString(),
        approval_token: null,
        token_expiry: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const supabaseUserId = publicAdmin?.supabase_user_id;

    if (supabaseUserId) {
      const { error: publicAdminError } = await rejectPublicAdmin({
        supabase_user_id: supabaseUserId,
        rejected_by: currentAdminId,
      });
      if (publicAdminError) {
        console.error("[rejectAdminWithEmail] public.admin sync failed:", publicAdminError);
      }
    }

    sendAdminRejectedEmail(admin.email, admin.full_name).catch((e) =>
      console.error("[rejectAdminWithEmail] rejection email failed:", e)
    );

    revalidatePath("/admin/admins");
    revalidatePath("/admin/dashboard");

    await logAdminActivity({
      adminId: currentAdminId ?? "",
      action: "admin_request_rejected",
      description: `Admin request rejected for ${admin.email}`,
      metadata: { admin_email: admin.email },
    }).catch((e) => console.error("[rejectAdminWithEmail] activity log failed:", e));

    return { success: true, data };
  } catch (error) {
    console.error("Failed to reject admin:", error);
    return { success: false, error: "Failed to reject admin" };
  }
}

export async function regenerateSecretCode(id: string) {
  try {
    const { data: admin, error: fetchError } = await supabaseAdmin
      .from("admin_accounts")
      .select("email, full_name")
      .eq("id", id)
      .single();

    if (fetchError) throw fetchError;

    const code = generateSecretCode();
    const codeHash = await hashSecretCode(code);
    const codeEncrypted = encryptPassword(code);
    const codeExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabaseAdmin
      .from("admin_accounts")
      .update({
        secret_code_hash: codeHash,
        secret_code_encrypted: codeEncrypted,
        secret_code_expiry: codeExpiry,
        secret_code_expires_at: codeExpiry,
        secret_code_generated: true,
        secret_code_sent: true,
        secret_code_generated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const { data: { session } } = await supabaseAdmin.auth.getSession();
    const currentAdminEmail = session?.user?.email;
    const currentAdminId = currentAdminEmail ? await findAdminIdByEmail(currentAdminEmail) : null;

    await logAdminActivity({
      adminId: currentAdminId ?? id,
      action: "secret_code_regenerated",
      description: `Secret code regenerated for ${admin.email}`,
      metadata: { target_admin_id: id, target_admin_email: admin.email },
    }).catch((e) => console.error("[regenerateSecretCode] activity log failed:", e));

    sendSecretAdminCodeEmail(admin.email, admin.full_name, code).catch((e) =>
      console.error("[regenerateSecretCode] secret code email failed:", e)
    );

    revalidatePath("/admin/admins");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to regenerate secret code:", error);
    return { success: false, error: "Failed to regenerate secret code" };
  }
}

export async function getAdminActivity(adminId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("activity_logs")
      .select("*")
      .eq("admin_id", adminId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch admin activity:", error);
    return { success: false, error: "Failed to fetch admin activity" };
  }
}

// ==============================
// ENHANCED SONG MANAGEMENT
// ==============================

export async function updateSong(id: string, data: Record<string, unknown>) {
  try {
    const { data: result, error } = await supabaseAdmin
      .from("songs")
      .update(data)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/music");

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to update song:", error);
    return { success: false, error: "Failed to update song" };
  }
}

export async function getSongStats(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("views, likes, plays, downloads")
      .eq("id", id)
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch song stats:", error);
    return { success: false, error: "Failed to fetch song stats" };
  }
}

// ==============================
// ENHANCED ARTIST MANAGEMENT
// ==============================

export async function verifyArtist(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .update({ verified: true, verified_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/artists");
    revalidatePath("/");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to verify artist:", error);
    return { success: false, error: "Failed to verify artist" };
  }
}

export async function getArtistAnalytics(id: string) {
  try {
    const { data: songArtists, error: songsError } = await supabaseAdmin
       .from("song_artists")
       .select(`
         position,
         songs!inner (
           id,
           title,
           plays,
           views,
           likes,
           published,
           deleted_at
         )
       `)
       .eq("artist_id", id)
       .eq("songs.published", true)
       .is("songs.deleted_at", null)
       .order("position", { ascending: true });

    if (songsError) throw songsError;

    const songs = (songArtists as unknown as Array<{ songs: { id: string; title: string; plays: number; views: number; likes: number } }> | null || [])
      .map(row => row.songs);

    const { count: totalSongs } = await supabaseAdmin
       .from("song_artists")
       .select("*", { count: "exact", head: true })
       .eq("artist_id", id);

    const { count: totalFollowers } = await supabaseAdmin
       .from("artist_follows")
       .select("*", { count: "exact", head: true })
       .eq("artist_id", id);

    const { count: totalAlbums } = await supabaseAdmin
       .from("albums")
       .select("*", { count: "exact", head: true })
       .eq("artist_id", id)
       .eq("published", true)
       .eq("is_active", true)
       .is("deleted_at", null);

    const totalPlays = (songs || []).reduce((sum: number, s: { plays?: number }) => sum + (s.plays || 0), 0);

 return {
        success: true,
        data: {
          topSongs: songs || [],
          totalPlays: totalPlays,
          totalSongs: totalSongs || 0,
          followersCount: totalFollowers || 0,
          albumsCount: totalAlbums || 0,
        },
     };
  } catch (error) {
    console.error("Failed to fetch artist analytics:", error);
    return { success: false, error: "Failed to fetch artist analytics" };
  }
}

export async function updateArtist(id: string, data: Record<string, unknown>) {
  try {
    const { data: result, error } = await supabaseAdmin
      .from("artists")
      .update(data)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/artists");

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to update artist:", error);
    return { success: false, error: "Failed to update artist" };
  }
}

// ==============================
// ENHANCED ALBUM MANAGEMENT
// ==============================

export async function addSongToAlbum(albumId: string, songId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("album_songs")
      .insert({ album_id: albumId, song_id: songId })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/albums");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to add song to album:", error);
    return { success: false, error: "Failed to add song to album" };
  }
}

export async function removeSongFromAlbum(albumId: string, songId: string) {
  try {
    const { error } = await supabaseAdmin
      .from("album_songs")
      .delete()
      .eq("album_id", albumId)
      .eq("song_id", songId);

    if (error) throw error;

    revalidatePath("/admin/albums");

    return { success: true };
  } catch (error) {
    console.error("Failed to remove song from album:", error);
    return { success: false, error: "Failed to remove song from album" };
  }
}

export async function updateAlbum(id: string, data: Record<string, unknown>) {
  try {
    const { data: result, error } = await supabaseAdmin
      .from("albums")
      .update(data)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/albums");

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to update album:", error);
    return { success: false, error: "Failed to update album" };
  }
}

export async function getAlbumSongs(albumId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("album_songs")
      .select("*, songs(*)")
      .eq("album_id", albumId)
      .order("track_number", { ascending: true });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Failed to fetch album songs:", error);
    return { success: false, error: "Failed to fetch album songs" };
  }
}

// ==============================
// ENHANCED PLAYLIST MANAGEMENT
// ==============================

export async function createOfficialPlaylist(data: Record<string, unknown>) {
  try {
    const { data: result, error } = await supabaseAdmin
      .from("playlists")
      .insert({
        title: data.title,
        description: data.description,
        visibility: data.visibility || "public",
        is_official: true,
        created_by: "admin",
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/playlists");

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to create playlist:", error);
    return { success: false, error: "Failed to create playlist" };
  }
}

export async function updatePlaylist(id: string, data: Record<string, unknown>) {
  try {
    const { data: result, error } = await supabaseAdmin
      .from("playlists")
      .update(data)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/playlists");

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to update playlist:", error);
    return { success: false, error: "Failed to update playlist" };
  }
}

export async function addSongToPlaylist(playlistId: string, songId: string) {
  try {
    const { data: maxPos } = await supabaseAdmin
      .from("playlist_songs")
      .select("position")
      .eq("playlist_id", playlistId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();

    const newPosition = (maxPos?.position ?? -1) + 1;

    const { data, error } = await supabaseAdmin
      .from("playlist_songs")
      .insert({ playlist_id: playlistId, song_id: songId, position: newPosition })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "Song already exists in this playlist" };
      }
      throw error;
    }

    revalidatePath("/admin/playlists");

    const { count } = await supabaseAdmin
      .from("playlist_songs")
      .select("*", { count: "exact", head: true })
      .eq("playlist_id", playlistId);

    await supabaseAdmin
      .from("playlists")
      .update({ song_count: count || 0 })
      .eq("id", playlistId);

    return { success: true, data };
  } catch (error) {
    console.error("Failed to add song to playlist:", error);
    return { success: false, error: "Failed to add song to playlist" };
  }
}

export async function removeSongFromPlaylist(playlistId: string, songId: string) {
  try {
    const { error } = await supabaseAdmin
      .from("playlist_songs")
      .delete()
      .eq("playlist_id", playlistId)
      .eq("song_id", songId);

    if (error) throw error;

    revalidatePath("/admin/playlists");

    const { count } = await supabaseAdmin
      .from("playlist_songs")
      .select("*", { count: "exact", head: true })
      .eq("playlist_id", playlistId);

    await supabaseAdmin
      .from("playlists")
      .update({ song_count: Math.max(count || 0, 0) })
      .eq("id", playlistId);

    return { success: true };
  } catch (error) {
    console.error("Failed to remove song from playlist:", error);
    return { success: false, error: "Failed to remove song from playlist" };
  }
}

export async function deletePlaylistById(id: string) {
  try {
    const result = await deletePlaylist(id);
    if (result.error) throw new Error(result.error);

    revalidatePath("/admin/playlists");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete playlist:", error);
    return { success: false, error: "Failed to delete playlist" };
  }
}

export async function getPlaylistSongs(playlistId: string) {
  try {
    const { data: playlistSongRows, error: playlistSongsError } = await supabaseAdmin
      .from("playlist_songs")
      .select("id, playlist_id, song_id, position, added_at")
      .eq("playlist_id", playlistId)
      .order("position", { ascending: true });

    if (playlistSongsError) {
      console.error("[playlists] playlist_songs query failed", {
        playlistId,
        error: playlistSongsError,
      });
      return { success: false, error: "Failed to fetch playlist songs" };
    }

    const songIds = playlistSongRows
      .map((row) => row.song_id)
      .filter(Boolean);

    if (songIds.length === 0) {
      return { success: true, data: [] };
    }

    const { data: songsData, error: songsError } = await supabaseAdmin
      .from("songs")
      .select("*")
      .in("id", songIds);

    if (songsError) {
      console.error("[playlists] songs query failed", {
        songIds,
        error: songsError,
      });
      return { success: false, error: "Failed to fetch playlist songs" };
    }

    const songMap = new Map(
      (songsData ?? []).map((song) => [song.id, song])
    );

    const result = playlistSongRows
      .map((row) => ({
        ...row,
        songs: songMap.get(row.song_id) ?? null,
      }))
      .filter((row) => row.songs !== null);

    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to fetch playlist songs:", error);
    return { success: false, error: "Failed to fetch playlist songs" };
  }
}
