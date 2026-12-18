"use client";

import { useUserPresence } from "@/lib/hooks/useUserPresence";
import { useClerkUserSync } from "@/lib/hooks/useClerkUserSync";
import { useDeviceSession } from "@/lib/hooks/useDeviceSession";
import { usePlayerDeviceSync } from "@/lib/hooks/usePlayerDeviceSync";

/**
 * Component that tracks user presence, syncs Clerk users to Supabase,
 * manages device session tracking, and syncs player state with devices.
 * This should be included in the main layout to track all authenticated users.
 * It's invisible and runs the presence tracking logic in the background.
 */
export function UserPresenceTracker() {
  useUserPresence();
  useClerkUserSync();
  useDeviceSession();
  usePlayerDeviceSync();

  // This component doesn't render anything visible
  return null;
}
