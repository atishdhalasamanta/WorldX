import { NextRequest, NextResponse } from "next/server";

import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));
    const status = searchParams.get("status") || "active";
    const featured = searchParams.get("featured");
    const search = searchParams.get("search") || "";

    let query = supabaseAdmin
      .from("artists")
      .select("id, name, display_name, photo_url, is_featured, is_active, bio, country, genres, social_links, instagram_url, facebook_url, twitter_url, threads_url, youtube_url, website_url, created_at", { count: "exact" })
      .eq("published", true)
      .is("deleted_at", null);

    if (status === "active") {
      query = query.eq("is_active", true);
    }

    if (featured === "true") {
      query = query.eq("is_featured", true);
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,display_name.ilike.%${search}%`);
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await query
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data: data || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: count ? Math.ceil(count / limit) : 0,
      },
    });
  } catch (error) {
    console.error("Failed to fetch artists:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch artists" },
      { status: 500 }
    );
  }
}
