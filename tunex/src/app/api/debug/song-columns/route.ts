import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  try {
    // Try calling a hypothetical exec_sql function
    const { data, error } = await supabaseAdmin.rpc("exec_sql", {
      query: "SELECT column_name FROM information_schema.columns WHERE table_name = 'songs' ORDER BY ordinal_position"
    });

    if (error) {
      return NextResponse.json({ error: error.message, details: error });
    }

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
