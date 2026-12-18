"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { usePlayerStore } from "@/lib/playerStore";

/**
 * Determines whether the global MusicPlayer should be rendered.
 *
 * Rules:
 * - Never render when auth is not loaded or user is signed out (guest visitors)
 * - Hide on admin routes (/admin/*)
 * - Hide on auth routes (/user/login, /user/signup, /sign-in, /sign-up, /login, /register, /role, etc.)
 * - Hide when no song is selected (currentSong === null)
 */
export function useShouldShowMusicPlayer(): boolean {
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useAuth();
  const currentSong = usePlayerStore((state) => state.currentSong);

  const isExcludedRoute =
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/tv") ||
    pathname?.startsWith("/cast") ||
    pathname?.startsWith("/connect/pair") ||
    pathname?.startsWith("/user/login") ||
    pathname?.startsWith("/user/signup") ||
    pathname?.startsWith("/sign-in") ||
    pathname?.startsWith("/sign-up") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register") ||
    pathname?.startsWith("/role") ||
    pathname?.startsWith("/forgot-password") ||
    pathname?.startsWith("/forgot-secret-code");

  return Boolean(isLoaded && isSignedIn && !isExcludedRoute && currentSong !== null);
}
