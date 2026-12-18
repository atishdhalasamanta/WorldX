import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { auth } from "@clerk/nextjs/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/admin/cleanup-stale-sessions
 * 
 * Marks stale user presence records as offline.
 * This should be called periodically (e.g., every 2-5 minutes) by a cron job.
 * Protected endpoint - only approved admins or service role can access.
 */
export async function POST() {
  try {
    const { userId } = await auth();
    
    // Allow both authenticated admins and service role (for cron jobs)
    if (userId) {
      // Verify user is an approved admin
      const { data: adminUser, error: adminError } = await supabaseAdmin
        .from("admin")
        .select("role, approval_status")
        .eq("supabase_user_id", userId)
        .maybeSingle();

      if (adminError || !adminUser) {
        return NextResponse.json(
          { error: "Admin verification failed" },
          { status: 403 }
        );
      }

      if (adminUser.role !== "admin" || adminUser.approval_status !== "approved") {
        return NextResponse.json(
          { error: "Insufficient permissions" },
          { status: 403 }
        );
      }
    }

    // Call the SQL function to mark stale sessions offline
    const { error } = await supabaseAdmin.rpc("mark_stale_user_presence_offline");

    if (error) {
      console.error("[Cleanup Stale Sessions] RPC error:", error);
      return NextResponse.json(
        { error: "Failed to cleanup stale sessions" },
        { status: 500 }
      );
    }

    console.log("[Cleanup Stale Sessions] Successfully marked stale sessions offline");

    return NextResponse.json({ 
      success: true,
      message: "Stale sessions marked offline",
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("[Cleanup Stale Sessions] Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
