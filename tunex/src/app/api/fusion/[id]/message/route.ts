import { NextRequest, NextResponse } from "next/server";

import { createClerkSupabaseClient } from "@/lib/supabase/clerk-server";

export const runtime = "nodejs";

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

async function getClerkUser(req: NextRequest) {
  const supabase = await createClerkSupabaseClient();
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!bearer) return null;
  const { data: userData, error: authError } = await supabase.auth.getUser(bearer);
  if (authError || !userData.user) return null;
  return userData.user;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getClerkUser(req);
    if (!user) return fail("Unauthorized. Please sign in.", 401);

    const { id } = await params;
    const supabase = await createClerkSupabaseClient();

    const { data: member } = await supabase
      .from("fusion_members")
      .select("id")
      .eq("fusion_id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!member) {
      return fail("You must be a member to send messages.", 403);
    }

    const body = (await req.json()) as {
      message?: string;
      message_type?: string;
    };

    const { message, message_type } = body;

    if (!message || !message.trim()) {
      return fail("Message is required.");
    }

    const validTypes = ["text", "emoji", "song_reaction"];
    const type = validTypes.includes(message_type || "") ? message_type : "text";

    const { data: newMessage, error } = await supabase
      .from("fusion_messages")
      .insert({
        fusion_id: id,
        user_id: user.id,
        message: message.trim(),
        message_type: type,
      })
      .select()
      .single();

    if (error) {
      console.error("[api/fusion/[id]/message] POST error:", error);
      return fail("Failed to send message.", 500);
    }

    return ok(newMessage, 201);
  } catch (error) {
    console.error("[api/fusion/[id]/message] POST error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
