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

export async function GET(req: NextRequest) {
  try {
    const user = await getClerkUser(req);
    if (!user) return fail("Unauthorized. Please sign in.", 401);

    const supabase = await createClerkSupabaseClient();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "";
    const contentType = searchParams.get("contentType") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));

    let query = supabase
      .from("content_reports")
      .select("*", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }
    if (contentType) {
      query = query.eq("content_type", contentType);
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await query.range(from, to);

    if (error) {
      console.error("[api/reports] GET error:", error);
      return fail("Failed to fetch reports.", 500);
    }

    return ok({
      data: data || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: count ? Math.ceil(count / limit) : 0,
      },
    });
  } catch (error) {
    console.error("[api/reports] GET error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClerkSupabaseClient();

    const authHeader = req.headers.get("authorization");
    const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!bearer) {
      return fail("Unauthorized. Please sign in.", 401);
    }

    const { data: userData, error: authError } = await supabase.auth.getUser(bearer);

    if (authError || !userData.user) {
      return fail("Unauthorized. Invalid session.", 401);
    }

    const body = (await req.json()) as {
      contentType?: string;
      contentId?: string;
      reportType?: string;
      description?: string;
    };

    const { contentType, contentId, reportType, description } = body;

    if (!contentType || !contentId || !reportType) {
      return fail("Missing required fields: contentType, contentId, reportType");
    }

    const validContentTypes = ["song", "video", "artist", "album", "movie", "playlist"];
    if (!validContentTypes.includes(contentType)) {
      return fail("Invalid contentType");
    }

    const validReportTypes = ["broken_content", "wrong_metadata", "wrong_artist", "wrong_movie", "other"];
    if (!validReportTypes.includes(reportType)) {
      return fail("Invalid reportType");
    }

    const { data: report, error } = await supabase
      .from("content_reports")
      .insert({
        user_id: userData.user.id,
        content_type: contentType,
        content_id: contentId,
        report_type: reportType,
        description: description?.trim() || null,
        status: "pending",
      })
      .select()
      .single();

    if (error) {
      console.error("[api/reports] Insert error:", error);
      return fail("Failed to submit report.", 500);
    }

    return ok({ success: true, report }, 201);
  } catch (error) {
    console.error("[api/reports] POST error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
