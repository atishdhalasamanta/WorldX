import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getUserIdFromRequest } from "@/lib/auth/redirect";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    const fallbackUserId = getUserIdFromRequest(request);
    const userId = clerkUserId || fallbackUserId;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { email, fullName, avatarUrl } = body;

    const timestamp = new Date().toISOString();

    const { data: existingUser, error: lookupError } = await supabaseAdmin
      .from("profiles")
      .select("id, clerk_user_id, email, full_name, role, status, avatar_url, image_url")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    if (lookupError) {
      console.error("[CLERK SYNC] Error checking existing user:", lookupError);
      return NextResponse.json(
        { success: false, error: "Failed to check existing user" },
        { status: 500 }
      );
    }

    if (existingUser) {
      const updatePayload: Record<string, string | boolean> = {
        updated_at: timestamp,
      };
      if (email) updatePayload.email = email;
      if (fullName) updatePayload.full_name = fullName;
      if (avatarUrl) {
        updatePayload.avatar_url = avatarUrl;
        updatePayload.image_url = avatarUrl;
      }

      const { error: updateError } = await supabaseAdmin
        .from("profiles")
        .update(updatePayload)
        .eq("clerk_user_id", userId);

      if (updateError) {
        console.error("[CLERK SYNC] Error updating user:", updateError);
        return NextResponse.json(
          { success: false, error: "Failed to update user" },
          { status: 500 }
        );
      }

      console.log("[CLERK SYNC] User updated successfully:", existingUser.id);
      return NextResponse.json({
        success: true,
        action: "updated",
        user: {
          id: existingUser.id,
          clerk_user_id: userId,
          email: existingUser.email,
          full_name: existingUser.full_name,
          avatar_url: existingUser.avatar_url,
          role: existingUser.role,
        },
      });
    } else {
      const { data: newUser, error: insertError } = await supabaseAdmin
        .from("profiles")
        .insert({
          clerk_user_id: userId,
          email: email || "",
          full_name: fullName || "User",
          avatar_url: avatarUrl || "",
          image_url: avatarUrl || "",
          role: "user",
          status: "active",
          is_online: false,
          is_verified: false,
          created_at: timestamp,
          updated_at: timestamp,
        })
        .select("id, clerk_user_id, email, full_name, role, status, avatar_url")
        .single();

      if (insertError) {
        console.error("[CLERK SYNC] Error creating user:", insertError);
        return NextResponse.json(
          { success: false, error: "Failed to create user" },
          { status: 500 }
        );
      }

      console.log("[CLERK SYNC] User created successfully:", newUser.id);
      return NextResponse.json({
        success: true,
        action: "created",
        user: newUser,
      });
    }
  } catch (error) {
    console.error("[CLERK SYNC] Unexpected error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
