import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getUserIdFromRequest } from "@/lib/auth/redirect";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const USER_PRESENCE_TIMEOUT_MS = 90_000;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action = "heartbeat" } = body;

    // Logout can be requested after the user's session has already been
    // invalidated by Clerk, so it must not require an authenticated session.
    // The userId is provided in the request body for logout actions.
    const { userId: clerkUserId } = await auth();
    const fallbackUserId = getUserIdFromRequest(request);
    const resolvedAuthUserId = clerkUserId || fallbackUserId;

    if (action !== "logout") {
      if (!resolvedAuthUserId) {
        return NextResponse.json(
          { success: false, error: "Unauthorized" },
          { status: 401 }
        );
      }
    }

    const userId = body.userId ?? resolvedAuthUserId;

    const now = new Date().toISOString();

    if (action === "login") {
      const { error: presenceError } = await supabaseAdmin
        .from("user_presence")
        .upsert(
          {
            clerk_user_id: userId,
            is_online: true,
            logged_in_at: now,
            last_seen_at: now,
            logged_out_at: null,
            updated_at: now,
          },
          {
            onConflict: "clerk_user_id",
            ignoreDuplicates: false,
          }
        );

      if (presenceError) {
        console.error("[PRESENCE] Login upsert error:", presenceError);
        if (
          typeof presenceError === "object" &&
          presenceError !== null &&
          "code" in presenceError &&
          presenceError.code === "42P01"
        ) {
          return NextResponse.json(
            { success: false, error: "user_presence table does not exist" },
            { status: 500 }
          );
        }
        const errorMessage =
          typeof presenceError === "object" &&
          presenceError !== null &&
          "message" in presenceError
            ? (presenceError as { message: string }).message
            : String(presenceError);
        return NextResponse.json(
          { success: false, error: "Failed to record user login presence", details: errorMessage },
          { status: 500 }
        );
      }

      try {
        const { error: profilesError } = await supabaseAdmin
          .from("profiles")
          .update({
            is_online: true,
            last_seen: now,
            login_at: now,
            status: "active",
            updated_at: now,
          })
          .eq("clerk_user_id", userId);

        if (profilesError) {
          console.warn("[PRESENCE] Profiles sync failed (non-critical):", profilesError);
        }
      } catch (profilesErr) {
        console.warn("[PRESENCE] Profiles sync exception (non-critical):", profilesErr);
      }

      console.log("[PRESENCE] User online:", userId);
      return NextResponse.json({ success: true, action: "login" });
    }

    if (action === "heartbeat") {
      // User is verified via Clerk auth() above.
      // Update or upsert user presence row, ensuring logged_out_at is cleared
      const { error: heartbeatError } = await supabaseAdmin
        .from("user_presence")
        .upsert(
          {
            clerk_user_id: userId,
            is_online: true,
            last_seen_at: now,
            logged_out_at: null,
            updated_at: now,
          },
          {
            onConflict: "clerk_user_id",
            ignoreDuplicates: false,
          }
        );

      if (heartbeatError) {
        console.error("[PRESENCE] Heartbeat update error:", heartbeatError);
        const errorMessage =
          typeof heartbeatError === "object" &&
          heartbeatError !== null &&
          "message" in heartbeatError
            ? (heartbeatError as { message: string }).message
            : String(heartbeatError);
        return NextResponse.json(
          { success: false, error: "Failed to update user presence heartbeat", details: errorMessage },
          { status: 500 }
        );
      }

      try {
        await supabaseAdmin
          .from("profiles")
          .update({
            is_online: true,
            last_seen: now,
            updated_at: now,
          })
          .eq("clerk_user_id", userId);
      } catch (profilesErr) {
        console.warn("[PRESENCE] Profiles heartbeat sync failed (non-critical):", profilesErr);
      }

      console.log("[PRESENCE] Heartbeat updated for:", userId);
      return NextResponse.json({ success: true, action: "heartbeat" });
    }

    if (action === "logout") {
      const { error: logoutError } = await supabaseAdmin
        .from("user_presence")
        .update({
          is_online: false,
          logged_out_at: now,
          updated_at: now,
        })
        .eq("clerk_user_id", userId);

      if (logoutError) {
        console.error("[PRESENCE] Logout sync failed:", logoutError);
        const errorMessage =
          typeof logoutError === "object" &&
          logoutError !== null &&
          "message" in logoutError
            ? (logoutError as { message: string }).message
            : String(logoutError);
        return NextResponse.json(
          { success: false, error: "Failed to record user logout presence", details: errorMessage },
          { status: 500 }
        );
      }

      try {
        const { error: profilesError } = await supabaseAdmin
          .from("profiles")
          .update({
            is_online: false,
            last_seen: now,
            updated_at: now,
          })
          .eq("clerk_user_id", userId);

        if (profilesError) {
          console.warn("[PRESENCE] Profiles logout sync failed (non-critical):", profilesError);
        }
      } catch (profilesErr) {
        console.warn("[PRESENCE] Profiles logout sync exception (non-critical):", profilesErr);
      }

      console.log("[PRESENCE] User offline:", userId);
      return NextResponse.json({ success: true, action: "logout" });
    }

    return NextResponse.json(
      { success: false, error: "Invalid action. Must be 'login', 'heartbeat', or 'logout'" },
      { status: 400 }
    );
  } catch (error) {
    console.error("[User Presence] Unexpected error:", error);
    console.error("[User Presence] Error details:", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined,
    });
    return NextResponse.json(
      { success: false, error: "Internal server error", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { data: presence, error: presenceError } = await supabaseAdmin
      .from("user_presence")
      .select("id, clerk_user_id, is_online, last_seen_at, logged_in_at, logged_out_at")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    if (presenceError) {
      return NextResponse.json({ success: false, error: presenceError.message }, { status: 500 });
    }

    if (!presence) {
      return NextResponse.json({
        success: true,
        is_online: false,
        last_seen_at: null,
        logged_in_at: null,
      });
    }

    const lastSeenTs = presence.last_seen_at ? new Date(presence.last_seen_at).getTime() : 0;
    const isOnline =
      Boolean(presence.is_online) &&
      !presence.logged_out_at &&
      Date.now() - lastSeenTs <= USER_PRESENCE_TIMEOUT_MS;

    // If marked online in DB but heartbeat is older than 90s, reconcile to offline
    if (presence.is_online && !isOnline) {
      const now = new Date().toISOString();
      await supabaseAdmin
        .from("user_presence")
        .update({ is_online: false, updated_at: now })
        .eq("clerk_user_id", userId);

      await supabaseAdmin
        .from("profiles")
        .update({ is_online: false, updated_at: now })
        .eq("clerk_user_id", userId);
    }

    return NextResponse.json({
      success: true,
      is_online: isOnline,
      last_seen_at: presence.last_seen_at,
      logged_in_at: presence.logged_in_at,
    });
  } catch (error) {
    console.error("[User Presence GET] Error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
