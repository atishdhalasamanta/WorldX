import { NextRequest, NextResponse } from "next/server";
import { getAllMovies, createMovie, updateMovie, deleteMovie } from "@/app/admin/actions/movies";
import { withAdminAuth, withRateLimit, handleApiError, validateRequired } from "@/lib/api/middleware";
import { logAdminActivity } from "@/lib/admin-activity";

export async function GET(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 100 }
    );

    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const result = await getAllMovies();
    return NextResponse.json(result);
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

    const formData = await request.formData();

    const validation = validateRequired(
      Object.fromEntries(formData.entries()) as Record<string, unknown>,
      ["name"],
    );
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Bad Request", message: validation.error },
        { status: 400 }
      );
    }

    const movie = await createMovie(formData);

    if (movie && authResult.admin) {
      await logAdminActivity({
        adminId: authResult.admin.id,
        action: "movie_created",
        description: `Movie created: ${movie.data?.name}`,
        metadata: { movie_id: movie.data?.id, name: movie.data?.name },
      });
    }

    return NextResponse.json(movie, { status: movie.success ? 201 : 400 });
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

    const formData = await request.formData();
    const id = formData.get("id") as string;

    if (!id) {
      return NextResponse.json(
        { error: "Bad Request", message: "Missing movie id" },
        { status: 400 }
      );
    }

    const movie = await updateMovie(id, formData);

    if (movie && authResult.admin) {
      await logAdminActivity({
        adminId: authResult.admin.id,
        action: "movie_updated",
        description: `Movie updated: ${movie.data?.name || id}`,
        metadata: { movie_id: id, name: movie.data?.name },
      });
    }

    return NextResponse.json(movie);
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
        { error: "Bad Request", message: "Missing movie id" },
        { status: 400 }
      );
    }

    const result = await deleteMovie(id);

    if (result && authResult.admin) {
      await logAdminActivity({
        adminId: authResult.admin.id,
        action: "movie_deleted",
        description: `Movie deleted: ${id}`,
        metadata: { movie_id: id },
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
