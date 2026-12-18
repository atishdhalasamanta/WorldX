"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClerkLoaded, ClerkLoading, SignIn, useAuth } from "@clerk/nextjs";
import { clerkAppearanceLogin } from "@/lib/clerk-theme";
import { UserAuthLayout } from "@/components/tunex-auth/UserAuthLayout";
import Link from "next/link";
import { getSafeRedirectUrl } from "@/lib/auth/redirect";
import {
  clearPendingPlayback,
  markLoginPageVisited,
  readPendingPlayback,
} from "@/lib/stores/playbackAuthStore";
import { SessionVerificationIndicator } from "@/components/auth/AuthLoadingUI";
import "@/app/admin/auth.css";

function SignInForm({
  redirectUrl,
  signUpUrl,
}: {
  redirectUrl: string;
  signUpUrl: string;
}) {
  return (
    <SignIn
      appearance={clerkAppearanceLogin}
      routing="hash"
      forceRedirectUrl={redirectUrl}
      signUpUrl={signUpUrl}
    />
  );
}

function LoginContent() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect_url");
  const reason = searchParams.get("reason");
  const targetUrl = getSafeRedirectUrl(rawRedirect);
  const [pendingTitle, setPendingTitle] = useState<string | null>(null);

  const signUpHref = rawRedirect
    ? `/user/signup?redirect_url=${encodeURIComponent(targetUrl)}`
    : "/user/signup";

  useEffect(() => {
    markLoginPageVisited();
    const pending = readPendingPlayback();
    if (pending) {
      queueMicrotask(() => {
        setPendingTitle(pending.songTitle || "your selected track");
      });
    }
  }, []);

  // If Clerk already holds a valid session, never force sign-out — redirect cleanly to destination.
  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace(targetUrl);
    }
  }, [isLoaded, isSignedIn, targetUrl, router]);

  // Prevent login-page flash while Clerk auth status is still loading
  if (!isLoaded) {
    return (
      <div className="py-8 flex flex-col items-center justify-center gap-4">
        <SessionVerificationIndicator
          label="Verifying Session"
          sublabel="Checking your active TuneX credentials..."
        />
      </div>
    );
  }

  if (isSignedIn) {
    return (
      <div className="py-8 flex flex-col items-center justify-center gap-4">
        <SessionVerificationIndicator
          label="Session Active"
          sublabel="Taking you back to your TuneX destination..."
        />
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 text-center space-y-2">
        {reason === "session_expired" && (
          <div className="mb-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-medium">
            Your session has expired. Please sign in to continue.
          </div>
        )}
        {pendingTitle && (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 text-xs font-medium">
            <span className="size-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="truncate max-w-[260px]">
              Sign in to play {pendingTitle}
            </span>
          </div>
        )}
        <p className="text-xs uppercase tracking-widest font-semibold text-cyan-300/80">
          Sign in and continue your listening journey.
        </p>
      </div>

      <ClerkLoading>
        <div className="py-6">
          <SessionVerificationIndicator
            label="Loading Sign-In Portal"
            sublabel="Initializing secure authentication..."
          />
        </div>
      </ClerkLoading>

      <ClerkLoaded>
        <SignInForm redirectUrl={targetUrl} signUpUrl={signUpHref} />
      </ClerkLoaded>

      <p className="mt-5 text-center text-xs text-cyan-200/70">
        New to TuneX?{" "}
        <Link href={signUpHref} className="tx-link font-semibold hover:underline text-cyan-300">
          Create an account
        </Link>
      </p>
    </>
  );
}

function LoginLayoutWrapper() {
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect_url");
  const backHref = rawRedirect ? getSafeRedirectUrl(rawRedirect) : "/role";

  return (
    <UserAuthLayout
      title="Welcome Back to TuneX"
      subtitle="Your music. Your mood. Your world."
      backHref={backHref}
      backLabel="Back"
      theme="user-login"
      onBackClick={() => clearPendingPlayback()}
    >
      <LoginContent />
    </UserAuthLayout>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-[#080B16] px-4">
          <SessionVerificationIndicator
            label="Initializing TuneX Login"
            sublabel="Preparing secure session check..."
          />
        </div>
      }
    >
      <LoginLayoutWrapper />
    </Suspense>
  );
}
