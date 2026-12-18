"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClerkLoaded, ClerkLoading, SignUp, useAuth } from "@clerk/nextjs";
import { clerkAppearanceSignup } from "@/lib/clerk-theme";
import { UserAuthLayout } from "@/components/tunex-auth/UserAuthLayout";
import Link from "next/link";
import { getSafeRedirectUrl } from "@/lib/auth/redirect";
import {
  clearPendingPlayback,
  markLoginPageVisited,
} from "@/lib/stores/playbackAuthStore";
import { SessionVerificationIndicator } from "@/components/auth/AuthLoadingUI";
import "@/app/admin/auth.css";

function SignUpContent() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect_url");
  const targetUrl = getSafeRedirectUrl(rawRedirect);

  const signInHref = rawRedirect
    ? `/user/login?redirect_url=${encodeURIComponent(targetUrl)}`
    : "/user/login";

  useEffect(() => {
    markLoginPageVisited();
  }, []);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace(targetUrl);
    }
  }, [isLoaded, isSignedIn, router, targetUrl]);

  if (!isLoaded) {
    return (
      <div className="py-8">
        <SessionVerificationIndicator
          label="Verifying Session"
          sublabel="Checking your active TuneX credentials..."
        />
      </div>
    );
  }

  if (isSignedIn) {
    return (
      <div className="py-8">
        <SessionVerificationIndicator
          label="Session Active"
          sublabel="Taking you to your TuneX destination..."
        />
      </div>
    );
  }

  return (
    <>
      <ClerkLoading>
        <div className="py-6">
          <SessionVerificationIndicator
            label="Loading Registration"
            sublabel="Initializing secure sign-up..."
          />
        </div>
      </ClerkLoading>

      <ClerkLoaded>
        <SignUp
          appearance={clerkAppearanceSignup}
          routing="hash"
          forceRedirectUrl={targetUrl}
          signInUrl={signInHref}
        />
      </ClerkLoaded>

      <p className="mt-5 text-center text-xs text-sky-200/70">
        Already have a TuneX account?{" "}
        <Link href={signInHref} className="tx-link font-semibold hover:underline text-sky-300">
          Sign in
        </Link>
      </p>
    </>
  );
}

function SignUpLayoutWrapper() {
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect_url");
  const backHref = rawRedirect ? getSafeRedirectUrl(rawRedirect) : "/role";

  return (
    <UserAuthLayout
      title="Your Sound Starts Here"
      subtitle="Create your TuneX account and discover your next favorite track."
      backHref={backHref}
      backLabel="Back"
      theme="user-signup"
      onBackClick={() => clearPendingPlayback()}
    >
      <SignUpContent />
    </UserAuthLayout>
  );
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-[#080B16] px-4">
          <SessionVerificationIndicator
            label="Initializing TuneX Sign Up"
            sublabel="Preparing secure session check..."
          />
        </div>
      }
    >
      <SignUpLayoutWrapper />
    </Suspense>
  );
}
