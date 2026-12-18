"use client";

import * as React from "react";
import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AuthLoadingSkeleton } from "@/components/auth/AuthLoadingUI";
import { buildLoginRedirectUrl } from "@/lib/auth/route-protection";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

export interface AuthGuardProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

/**
 * Centralized Client Authentication Guard
 *
 * - Never flashes login UI or redirects while Clerk is still loading (`!isLoaded`).
 * - Stabilizes authenticated views across route transitions.
 * - Redirects genuinely unauthenticated users while preserving their full destination.
 */
function AuthGuardInner({
  children,
  title = "Verifying TuneX Session",
  subtitle = "Checking your authentication status...",
}: AuthGuardProps) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const redirectedRef = useRef(false);

  const search = searchParams?.toString() ?? "";
  const fullDestination = search ? `${pathname}?${search}` : pathname || "/";

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && userId) {
      redirectedRef.current = false;
      return;
    }

    if (!isSignedIn && !redirectedRef.current) {
      redirectedRef.current = true;
      logAuthDiagnostic({
        event: "unexpected_redirect",
        layer: "client",
        route: fullDestination,
        reason: "Unauthenticated access to protected route — redirecting to login with destination",
      });
      router.replace(buildLoginRedirectUrl(fullDestination));
    }
  }, [isLoaded, isSignedIn, userId, fullDestination, router]);

  if (!isLoaded) {
    return <AuthLoadingSkeleton title={title} subtitle={subtitle} />;
  }

  if (!isSignedIn) {
    return (
      <AuthLoadingSkeleton
        title="Authentication Required"
        subtitle="Redirecting you to TuneX Sign In..."
      />
    );
  }

  return <>{children}</>;
}

export function AuthGuard(props: AuthGuardProps) {
  return (
    <React.Suspense
      fallback={
        <AuthLoadingSkeleton
          title={props.title ?? "Verifying TuneX Session"}
          subtitle={props.subtitle ?? "Preparing protected workspace..."}
        />
      }
    >
      <AuthGuardInner {...props} />
    </React.Suspense>
  );
}

export default AuthGuard;
