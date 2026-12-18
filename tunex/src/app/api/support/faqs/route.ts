import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const category = request.nextUrl.searchParams.get("category");
    const limitRaw = request.nextUrl.searchParams.get("limit");
    const limitParsed = limitRaw ? parseInt(limitRaw, 10) : 20;
    const limit = Math.min(Number.isNaN(limitParsed) ? 20 : limitParsed, 50);
    const search = request.nextUrl.searchParams.get("search");

    let query = supabase
      .from("support_faqs")
      .select("id,category,question,answer,tags,view_count,helpful_count")
      .eq("is_published", true)
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (category && category !== "all") query = query.eq("category", category);
    if (search) query = query.or(`question.ilike.%${search}%,answer.ilike.%${search}%`);

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    console.error("FAQ API error:", error);
    return NextResponse.json({ error: "Failed to load FAQs" }, { status: 500 });
  }
}
