import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";

export async function GET(request: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() || "";
    const limit = Math.min(parseInt(searchParams.get("limit") || "20", 10), 50);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    let dbQuery = supabaseAdmin
      .from("movies")
      .select("id, name, slug, poster_url, release_year, language, genre, published, is_active")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (query) {
      dbQuery = dbQuery.or(
        `name.ilike.%${query}%,genre.ilike.%${query}%,language.ilike.%${query}%,director.ilike.%${query}%`
      );
    }

    const { data, error, count } = await dbQuery;

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data: data || [],
      total: count || 0,
      limit,
      offset,
    });
  } catch (error) {
    console.error("[movie-search] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to search movies" },
      { status: 500 }
    );
  }
}
