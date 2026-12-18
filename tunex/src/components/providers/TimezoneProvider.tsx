import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getUserTimezone } from "@/lib/timezone/getUserTimezone";
import { isValidTimezone } from "@/lib/timezone";

interface TimezoneData {
  timezone: string;
  source: "profile" | "browser" | "fallback";
  persisted: boolean;
  userId: string | null;
  userName: string | null;
}

function renderTimezoneScript(data: TimezoneData): React.ReactElement {
  return (
    <script
      id="tunex-timezone-data"
      type="application/json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data),
      }}
    />
  );
}

async function tryGetClerkUserId(): Promise<string | null> {
  try {
    const { userId } = await auth();
    return userId ?? null;
  } catch {
    return null;
  }
}

/**
 * Server component that resolves the user's timezone BEFORE any client-side code runs.
 * Uses Clerk auth to get the user ID, then queries Supabase for the saved profile timezone.
 * Falls back to UTC (the client hook will detect the browser timezone on the client).
 *
 * This eliminates the client-side flash of UTC before the profile query resolves.
 */
async function TimezoneDataLoader(): Promise<React.ReactElement> {
  const clerkUserId = await tryGetClerkUserId();

  if (clerkUserId) {
    // Clerk user — query their saved profile timezone
    let data: TimezoneData;
    try {
      const resolved = await getUserTimezone({ clerkUserId });
      data = {
        timezone: resolved.timezone,
        source: resolved.source,
        persisted: resolved.persisted,
        userId: clerkUserId,
        userName: null,
      };

      // Fetch user name for the greeting
      try {
        const { data: profile } = await supabaseAdmin
          .from("profiles")
          .select("full_name, name")
          .eq("clerk_user_id", clerkUserId)
          .maybeSingle();

        if (profile && (profile.full_name || profile.name)) {
          data.userName = profile.full_name || profile.name || null;
        }
      } catch {
        // ignore
      }
    } catch {
      data = {
        timezone: "UTC",
        source: "fallback",
        persisted: false,
        userId: clerkUserId,
        userName: null,
      };
    }

    if (!isValidTimezone(data.timezone)) {
      data.timezone = "UTC";
      data.source = "fallback";
    }

    return renderTimezoneScript(data);
  }

  // Not authenticated — the client hook will detect the browser timezone.
  // We inject a minimal payload so the client knows there's no persisted profile yet.
  return renderTimezoneScript({
    timezone: "UTC",
    source: "fallback",
    persisted: false,
    userId: null,
    userName: null,
  });
}

/**
 * Wraps the app (or page) to inject server-resolved timezone data as JSON.
 * Client components can read this via `useTimezone()`.
 */
export async function TimezoneProvider(): Promise<React.ReactElement> {
  return (
    <Suspense fallback={null}>
      <TimezoneDataLoader />
    </Suspense>
  );
}
