import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";
import type { Announcement } from "@/types";

async function getAdmin() {
  const admin = await getServerAdmin();
  if (!admin || admin.role !== "admin" || admin.status !== "approved") {
    return null;
  }
  return admin;
}

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const date = searchParams.get("date");
    const activeOnly = searchParams.get("active_only") === "true";

    let query = supabaseAdmin
      .from("company_calendar_announcements")
      .select("*")
      .order("announcement_date", { ascending: false });

    if (activeOnly) {
      query = query.eq("is_active", true);
    }

    if (date) {
      query = query.eq("announcement_date", date);
    }

    const { data, error } = await query;

    if (error) {
      console.error("[announcements] GET error:", error);
      return NextResponse.json({ success: false, error: "Failed to load announcements" }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: data || [] });
  } catch (error) {
    console.error("[announcements] GET unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to load announcements" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { title, message, announcement_date, priority, is_active } = body;

    if (!title || !announcement_date || !message) {
      return NextResponse.json({ success: false, error: "Title, message, and date are required" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("company_calendar_announcements")
      .insert({
        title: title.trim(),
        message: message.trim(),
        announcement_date,
        priority: priority ?? "normal",
        is_active: is_active ?? true,
        created_by: admin.id,
      })
      .select("*")
      .single();

    if (error) {
      console.error("[announcements] POST error:", error);
      return NextResponse.json({ success: false, error: "Failed to create announcement" }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: data as Announcement }, { status: 201 });
  } catch (error) {
    console.error("[announcements] POST unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to create announcement" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Announcement ID is required" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("company_calendar_announcements")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      console.error("[announcements] PATCH error:", error);
      return NextResponse.json({ success: false, error: "Failed to update announcement" }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: data as Announcement });
  } catch (error) {
    console.error("[announcements] PATCH unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to update announcement" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Announcement ID is required" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("company_calendar_announcements")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("[announcements] DELETE error:", error);
      return NextResponse.json({ success: false, error: "Failed to delete announcement" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[announcements] DELETE unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to delete announcement" }, { status: 500 });
  }
}
