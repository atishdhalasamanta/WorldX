import { NextResponse } from "next/server";
import { getProviderSupportedLanguages } from "@/lib/lyrics/languageDiscovery";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const catalog = await getProviderSupportedLanguages();
    return NextResponse.json(
      {
        languages: catalog.languages.filter((l) => l.code !== "original"),
        source: catalog.source,
        total: catalog.languages.filter((l) => l.code !== "original").length,
        cachedAt: new Date(catalog.cachedAt).toISOString(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        },
      }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load languages";
    return NextResponse.json(
      { error: msg, code: "LANGUAGE_DISCOVERY_FAILED" },
      { status: 500 }
    );
  }
}
