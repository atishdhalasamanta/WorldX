"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { logSupabaseError } from "@/lib/supabase/error-handler";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";

export type User = {
  id: string;
  email: string;
  full_name?: string | null;
  role: "user" | "admin";
  status: "active" | "inactive" | "banned" | "none";
  is_online?: boolean;
  last_seen?: string;
  avatar_url?: string | null;
  clerk_user_id?: string | null;
  created_at: string;
  updated_at: string;
};

export type UserFilters = {
  search?: string;
  status?: "active" | "inactive" | "banned" | "none";
};

export async function getUsers(filters: UserFilters = {}) {
  try {
      // Query profiles table for user data
      let query = supabaseAdmin
       .from("profiles")
       .select("id, email, full_name, avatar_url, role, status, is_online, last_seen, created_at, updated_at, clerk_user_id")
       .eq("role", "user")
       .order("created_at", { ascending: false });

    if (filters.search) {
      query = query.or(`email.ilike.%${filters.search}%,full_name.ilike.%${filters.search}%,clerk_user_id.ilike.%${filters.search}%`);
    }

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    const { data: profilesData, error: profilesError } = await query;

    if (profilesError) {
      console.error("[Admin Users] Supabase query failed:", profilesError);
      throw profilesError;
    }

    const users = (profilesData || []) as User[];

    // Get online status from user_presence table for accurate real-time status
    if (users.length > 0) {
      const clerkUserIds = users.map(u => u.clerk_user_id).filter(Boolean) as string[];
      
      if (clerkUserIds.length > 0) {
        const { data: presenceData, error: presenceError } = await supabaseAdmin
          .from("user_presence")
          .select("clerk_user_id, is_online, last_seen_at")
          .in("clerk_user_id", clerkUserIds)
          .eq("is_online", true)
          .gt("last_seen_at", new Date(Date.now() - 90 * 1000).toISOString());

        if (!presenceError && presenceData) {
          // Create a map for quick lookup
          const presenceMap = new Map(
            presenceData.map(p => [p.clerk_user_id, { is_online: p.is_online, last_seen_at: p.last_seen_at }])
          );

          // Update users with accurate online status from user_presence
          users.forEach(user => {
            if (user.clerk_user_id && presenceMap.has(user.clerk_user_id)) {
              const presence = presenceMap.get(user.clerk_user_id)!;
              user.is_online = presence.is_online;
              user.last_seen = presence.last_seen_at;
            } else {
              user.is_online = false;
            }
          });
        }
      }
    }

    return users;
  } catch (error) {
    console.error("[Admin Users] Supabase query failed:", error);
    logSupabaseError({
      table: "profiles",
      operation: "getUsers",
      query: `select with filters search=${filters.search}, status=${filters.status}`,
      error,
    });
    return [];
  }
}

export async function getUserById(id: string) {
  try {
      const { data, error } = await supabaseAdmin
       .from("profiles")
       .select("id, email, full_name, avatar_url, role, status, is_online, last_seen, created_at, updated_at, clerk_user_id")
       .eq("role", "user")
       .eq("id", id)
       .single();

    if (error) throw error;

    return data as User;
  } catch (error) {
    console.error("[Admin Users] Supabase query failed:", error);
    logSupabaseError({
      table: "profiles",
      operation: "getUserById",
      query: `select single row where id = ${id}`,
      error,
    });
    throw error;
  }
}

export async function banUser(id: string) {
  try {
     const { data, error } = await supabaseAdmin
       .from("profiles")
       .update({
         status: "banned",
         updated_at: new Date().toISOString(),
       })
       .not("clerk_user_id", "is", null)
       .eq("id", id)
       .select()
       .single();

    if (error) throw error;

    revalidatePath("/admin/users");

    return data as User;
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "banUser",
      query: `update set status='banned' where id=${id}`,
      error,
    });
    throw error;
  }
}

export async function suspendUser(id: string) {
  try {
     const { data, error } = await supabaseAdmin
       .from("profiles")
       .update({
         status: "inactive",
         updated_at: new Date().toISOString(),
       })
       .not("clerk_user_id", "is", null)
       .eq("id", id)
       .select()
       .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "user_updated",
        description: `Suspended user "${id}"`,
        metadata: { id },
      });
    }

    revalidatePath("/admin/users");

    return data as User;
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "suspendUser",
      query: `update set status='inactive' where id=${id}`,
      error,
    });
    throw error;
  }
}

export async function unbanUser(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .update({
        status: "active",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "user_unbanned",
        description: `Unbanned user "${id}"`,
        metadata: { id },
      });
    }

    revalidatePath("/admin/users");

    return data as User;
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "unbanUser",
      query: `update set status='active' where id=${id}`,
      error,
    });
    throw error;
  }
}

export async function unsuspendUser(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .update({
        status: "active",
        updated_at: new Date().toISOString(),
      })
      .not("clerk_user_id", "is", null)
        .eq("id", id)
        .select()
        .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "user_updated",
        description: `Unsuspended user "${id}"`,
        metadata: { id },
      });
    }

    revalidatePath("/admin/users");

    return data as User;
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "unsuspendUser",
      query: `update set status='active' where id=${id}`,
      error,
    });
    throw error;
  }
}

export async function updateUserProfile(
  id: string,
  updates: {
    full_name?: string | null;
    email?: string | null;
    role?: "user" | "admin";
    status?: "active" | "inactive" | "banned" | "none";
  }
) {
  try {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.full_name !== undefined) payload.full_name = updates.full_name?.trim() || null;
    if (updates.email !== undefined) payload.email = updates.email?.trim() || null;
    if (updates.role !== undefined) payload.role = updates.role;
    if (updates.status !== undefined) payload.status = updates.status;

    const { data, error } = await supabaseAdmin
      .from("profiles")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "user_updated",
        description: `Updated profile details for user "${id}"`,
        metadata: { id, updates },
      });
    }

    revalidatePath("/admin/users");
    return { success: true, data: data as User };
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "updateUserProfile",
      query: `update profiles where id=${id}`,
      error,
    });
    const message = error instanceof Error ? error.message : "Failed to update user profile";
    return { success: false, error: message };
  }
}

export async function deleteUser(id: string) {
  try {
    await supabaseAdmin.from("profiles").delete().not("clerk_user_id", "is", null).eq("id", id);
    await supabaseAdmin.from("login_activity").delete().eq("user_id", id);

    revalidatePath("/admin/users");

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "deleteUser",
      query: `delete from profiles where id=${id}; delete from login_activity where user_id=${id}`,
      error,
    });
    throw error;
  }
}

export async function getUserHistory(userId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("activity_logs")
      .select("*")
      .eq("entity_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    return data || [];
  } catch (error) {
    logSupabaseError({
      table: "activity_logs",
      operation: "getUserHistory",
      query: `select * where entity_id = ${userId} order by created_at desc limit 50`,
      error,
    });
    return [];
  }
}

export async function getUserLikes(userId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("likes")
      .select(`
        *,
        songs (id, title, artist, cover_url),
        video_songs (id, title, artist, thumbnail_url)
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    return data || [];
  } catch (error) {
    logSupabaseError({
      table: "likes",
      operation: "getUserLikes",
      query: `select with joins where user_id = ${userId}`,
      error,
    });
    return [];
  }
}

export async function getUserPlaylists(userId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("playlists")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data || [];
  } catch (error) {
    logSupabaseError({
      table: "playlists",
      operation: "getUserPlaylists",
      query: `select * where user_id = ${userId} order by created_at desc`,
      error,
    });
    return [];
  }
}

export async function getUserSessions(userId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("user_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data || [];
  } catch (error) {
    logSupabaseError({
      table: "user_sessions",
      operation: "getUserSessions",
      query: `select * where user_id = ${userId} order by created_at desc`,
      error,
    });
    return [];
  }
}

export async function terminateSession(sessionId: string) {
  try {
    const { error } = await supabaseAdmin
      .from("user_sessions")
      .delete()
      .eq("id", sessionId);

    if (error) throw error;

    revalidatePath("/admin/users");

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "user_sessions",
      operation: "terminateSession",
      query: `delete where id = ${sessionId}`,
      error,
    });
    throw error;
  }
}

export async function terminateAllUserSessions(userId: string) {
  try {
    const { error } = await supabaseAdmin
      .from("user_sessions")
      .delete()
      .eq("user_id", userId);

    if (error) throw error;

    revalidatePath("/admin/users");

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "user_sessions",
      operation: "terminateAllUserSessions",
      query: `delete where user_id = ${userId}`,
      error,
    });
    throw error;
  }
}

export async function getUserStats() {
  try {
     // Active count should be based on real-time online status from user_presence table
     const [active, banned, suspended] = await Promise.all([
       // Count users who are currently online (within last 90 seconds)
       supabaseAdmin.from("user_presence").select("*", { count: "exact", head: true }).eq("is_online", true).gt("last_seen_at", new Date(Date.now() - 90 * 1000).toISOString()),
       supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user").eq("status", "banned"),
       supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user").eq("status", "inactive"),
     ]);

    return {
      active: active.count || 0,
      banned: banned.count || 0,
      suspended: suspended.count || 0,
      total: (active.count || 0) + (banned.count || 0) + (suspended.count || 0),
    };
  } catch (error) {
    console.error("[Admin Users] Supabase query failed:", error);
    logSupabaseError({
      table: "profiles",
      operation: "getUserStats",
      query: `Promise.all(count queries for status, is_online)`,
      error,
    });
    return {
      active: 0,
      banned: 0,
      suspended: 0,
      total: 0,
    };
  }
}
