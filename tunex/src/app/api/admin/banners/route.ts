import { NextRequest, NextResponse } from "next/server";
import { getBanners, createBanner, updateBanner, deleteBanner } from "@/app/admin/actions/banners";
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

    const searchParams = request.nextUrl.searchParams;
    const filters = {
      status: (searchParams.get("status") as "active" | "inactive" | "scheduled" | "expired" | undefined) || undefined,
      position: (searchParams.get("position") as "hero" | "sidebar" | "footer" | "modal" | undefined) || undefined,
      search: searchParams.get("search") || undefined,
    };

    const banners = await getBanners(filters);
    return NextResponse.json({ banners });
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

    const validation = validateRequired(body, ["title", "position"]);
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Bad Request", message: validation.error },
        { status: 400 }
      );
    }

    const banner = await createBanner(body);
    return NextResponse.json(banner, { status: 201 });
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

    const { id, ...bannerData } = body;
    const banner = await updateBanner(id, bannerData);
    return NextResponse.json(banner);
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
        { error: "Bad Request", message: "Missing banner id" },
        { status: 400 }
      );
    }

    const result = await deleteBanner(id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
