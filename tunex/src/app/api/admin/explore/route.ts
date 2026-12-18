import { NextRequest, NextResponse } from "next/server";
import { getExploreSections, createExploreSection, updateExploreSection, deleteExploreSection } from "@/app/admin/actions/explore";
import { withAdminAuth, withRateLimit, handleApiError, validateRequired } from "@/lib/api/middleware";

export async function GET(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 100 }
    );
    
    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const sections = await getExploreSections();
    return NextResponse.json({ sections });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 20 }
    );
    
    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const body = await request.json();

    const validation = validateRequired(body, ["title"]);
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Bad Request", message: validation.error },
        { status: 400 }
      );
    }

    const section = await createExploreSection(body);
    return NextResponse.json(section, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 20 }
    );
    
    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const body = await request.json();

    const validation = validateRequired(body, ["id"]);
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Bad Request", message: validation.error },
        { status: 400 }
      );
    }

    const { id, ...sectionData } = body;
    const section = await updateExploreSection(id, sectionData);
    return NextResponse.json(section);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 20 }
    );
    
    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Bad Request", message: "Missing section id" },
        { status: 400 }
      );
    }

    const result = await deleteExploreSection(id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
