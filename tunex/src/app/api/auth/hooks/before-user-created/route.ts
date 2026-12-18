import { NextRequest, NextResponse } from "next/server";

import { assertCountryAccess } from "@/lib/security/country-access";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    await assertCountryAccess(request);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    if (error instanceof Error && error.message === "REGION_RESTRICTED") {
      return NextResponse.json(
        {
          success: false,
          error: "Region restricted",
          message: "This service is not available in your region.",
        },
        { status: 403 }
      );
    }

    console.error("[auth/hooks/before-user-created] Unexpected error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
