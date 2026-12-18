"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { motion } from "framer-motion";
import { Clock, RefreshCw, KeyRound, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/Logo";
import { SessionVerificationIndicator } from "@/components/auth/AuthLoadingUI";
import { getSafeRedirectUrl } from "@/lib/auth/redirect";

function SessionExpiredContent() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const portal = searchParams.get("portal");
  const redirectUrl = getSafeRedirectUrl(searchParams.get("redirect_url"));
  const signInHref =
    portal === "admin"
      ? "/admin/login"
      : redirectUrl !== "/"
        ? `/user/login?redirect_url=${encodeURIComponent(redirectUrl)}`
        : "/user/login";

  useEffect(() => {
    if (portal !== "admin" && isLoaded && isSignedIn) {
      router.replace(redirectUrl);
    }
  }, [portal, isLoaded, isSignedIn, router, redirectUrl]);

  if (portal !== "admin" && (!isLoaded || isSignedIn)) {
    return (
      <div className="w-full max-w-md">
        <SessionVerificationIndicator
          label={isSignedIn ? "Session Active" : "Verifying Session"}
          sublabel={isSignedIn ? "Restoring your TuneX workspace..." : "Checking authentication status..."}
        />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 15 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="relative z-10 w-full max-w-md rounded-2xl border border-[#263451] bg-[#111A32]/95 p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
    >
      <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 shadow-[0_0_30px_rgba(6,182,212,0.25)]">
        <Clock className="size-8" />
      </div>

      <div className="mb-2 flex items-center justify-center gap-2">
        <Logo variant="icon" size={24} glow alt="TuneX" />
        <span className="font-display text-lg font-bold tracking-tight bg-gradient-to-r from-cyan-400 via-indigo-300 to-violet-300 bg-clip-text text-transparent">
          TuneX Security
        </span>
      </div>

      <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
        Session Expired
      </h1>
      <p className="mt-2 text-sm text-[#B8C4D9] leading-relaxed font-sans">
        Your authentication session has timed out or been signed out. Please sign in again to continue.
      </p>

      <div className="mt-8 flex flex-col gap-3">
        <Button asChild variant="default" className="w-full">
          <Link href={signInHref} className="inline-flex items-center justify-center gap-2">
            <KeyRound className="size-4" />
            Sign In Again
          </Link>
        </Button>

        <Button asChild variant="secondary" className="w-full">
          <Link href="/role" className="inline-flex items-center justify-center gap-2">
            <RefreshCw className="size-4" />
            Switch Portal or Role
          </Link>
        </Button>

        <Button asChild variant="outline" className="w-full">
          <Link href="/" className="inline-flex items-center justify-center gap-2">
            <Home className="size-4" />
            Go to Home Page
          </Link>
        </Button>
      </div>

      <div className="mt-8 border-t border-[#263451] pt-4 text-center">
        <p className="text-[11px] text-[#8291AA]">
          Powered by WorldX Team • TuneX made by WorldX
        </p>
      </div>
    </motion.div>
  );
}

export default function SessionExpiredPage() {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#080B16] px-4 py-12 text-[#F8FAFC]">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#6366F1]/10 blur-[140px]" />
      <Suspense fallback={<SessionVerificationIndicator />}>
        <SessionExpiredContent />
      </Suspense>
    </div>
  );
}
