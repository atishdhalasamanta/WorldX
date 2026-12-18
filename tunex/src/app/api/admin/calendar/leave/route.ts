import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";
import type { LeaveRequest, LeaveStatus } from "@/types";

async function getAdmin() {
  const admin = await getServerAdmin();
  if (!admin || admin.role !== "admin" || admin.status !== "approved") {
    return null;
  }
  return admin;
}

const ALLOWED_LEAVE_STATUSES: LeaveStatus[] = ["pending", "approved", "rejected", "cancelled"];

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");
    const employeeId = searchParams.get("employee_id");
    const startDate = searchParams.get("start_date");
    const endDate = searchParams.get("end_date");

    let query = supabaseAdmin
      .from("employee_leave_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    if (employeeId) {
      query = query.eq("employee_id", employeeId);
    }

    if (startDate) {
      query = query.gte("start_date", startDate);
    }

    if (endDate) {
      query = query.lte("end_date", endDate);
    }

    const { data, error } = await query;

    if (error) {
      console.error("[leave] GET error:", error);
      return NextResponse.json({ success: false, error: "Failed to load leave requests" }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: data || [] });
  } catch (error) {
    console.error("[leave] GET unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to load leave requests" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { employee_id, leave_type, start_date, end_date, reason } = body;

    if (!employee_id || !leave_type || !start_date || !end_date) {
      return NextResponse.json(
        { success: false, error: "employee_id, leave_type, start_date, and end_date are required" },
        { status: 400 }
      );
    }

    if (end_date < start_date) {
      return NextResponse.json(
        { success: false, error: "End date cannot be before start date" },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("employee_leave_requests")
      .insert({
        employee_id,
        leave_type,
        start_date,
        end_date,
        reason: reason?.trim() || null,
        status: "pending" as LeaveStatus,
      })
      .select("*")
      .single();

    if (error) {
      console.error("[leave] POST error:", error);
      return NextResponse.json({ success: false, error: "Failed to create leave request" }, { status: 500 });
    }

    await supabaseAdmin.from("admin_activity_log").insert({
      admin_id: admin.id,
      activity_type: "leave_request_created",
      activity_description: `Created leave request for employee ${employee_id}: ${leave_type} from ${start_date} to ${end_date}`,
      metadata: { leaveId: (data as LeaveRequest).id, employeeId: employee_id, leaveType: leave_type },
    });

    return NextResponse.json({ success: true, data: data as LeaveRequest }, { status: 201 });
  } catch (error) {
    console.error("[leave] POST unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to create leave request" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, status, approved_by } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Leave request ID is required" }, { status: 400 });
    }

    if (status && !ALLOWED_LEAVE_STATUSES.includes(status)) {
      return NextResponse.json({ success: false, error: "Invalid status" }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (status !== undefined) {
      updatePayload.status = status;
      if (status === "approved" || status === "rejected") {
        updatePayload.approved_by = approved_by ?? admin.id;
        updatePayload.approved_at = new Date().toISOString();
      }
    }

    const { data, error } = await supabaseAdmin
      .from("employee_leave_requests")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      console.error("[leave] PATCH error:", error);
      return NextResponse.json({ success: false, error: "Failed to update leave request" }, { status: 500 });
    }

    await supabaseAdmin.from("admin_activity_log").insert({
      admin_id: admin.id,
      activity_type: "leave_status_updated",
      activity_description: `Updated leave request status to ${status ?? "updated"}`,
      metadata: { leaveId: id, newStatus: status, approvedBy: admin.id },
    });

    return NextResponse.json({ success: true, data: data as LeaveRequest });
  } catch (error) {
    console.error("[leave] PATCH unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to update leave request" }, { status: 500 });
  }
}
