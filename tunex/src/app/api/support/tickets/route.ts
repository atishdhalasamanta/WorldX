import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const status = request.nextUrl.searchParams.get("status");
    const category = request.nextUrl.searchParams.get("category");
    const limit = Math.min(parseInt(request.nextUrl.searchParams.get("limit") || "20"), 50);
    const offset = parseInt(request.nextUrl.searchParams.get("offset") || "0");

    let query = supabase
      .from("support_tickets")
      .select("*, support_messages(count)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (status && status !== "all") query = query.eq("status", status);
    if (category && category !== "all") query = query.eq("category", category);

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Support tickets API error:", error);
    return NextResponse.json({ error: "Failed to load tickets" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { category, subject, message, priority, contact_method, customer_name, customer_email, customer_phone } = body;

    if (!category || !subject || !message) {
      return NextResponse.json({ error: "Category, subject and message are required" }, { status: 400 });
    }

    const ticketNumber = `TX-${Date.now().toString(36).toUpperCase()}`;

    const { data, error } = await supabase
      .from("support_tickets")
      .insert({
        user_id: user.id,
        ticket_number: ticketNumber,
        category,
        subject,
        message,
        priority: priority || "Normal",
        status: "Open",
        contact_method: contact_method || "Support Ticket",
        customer_name: customer_name || null,
        customer_email: customer_email || null,
        customer_phone: customer_phone || null,
      })
      .select()
      .single();

    if (error) throw error;

    if (message) {
      await supabase.from("support_messages").insert({
        ticket_id: data.id,
        sender_id: user.id,
        sender_type: "user",
        message,
      });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Create ticket error:", error);
    return NextResponse.json({ error: "Failed to create ticket" }, { status: 500 });
  }
}
