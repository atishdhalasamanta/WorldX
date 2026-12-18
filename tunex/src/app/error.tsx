"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, Home, AlertCircle } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[TuneX Error Boundary]", error);
  }, [error]);

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center bg-[#090b18] text-slate-100 px-4 py-12 select-none overflow-hidden">
      {/* Ambient background visual glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute top-1/4 left-1/3 size-96 rounded-full bg-rose-500/10 blur-[130px]" />
        <div className="absolute bottom-1/4 right-1/3 size-96 rounded-full bg-violet-600/15 blur-[140px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full">
        {/* TuneX Logo Badge */}
        <div className="relative mb-6 flex size-20 items-center justify-center rounded-3xl border border-rose-500/30 bg-[#111A32]/90 shadow-[0_0_35px_rgba(244,63,94,0.3)] backdrop-blur-xl">
          <Logo
            variant="icon"
            size={56}
            priority
            glow
            alt="TuneX Logo"
          />
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 font-mono font-semibold mb-4">
          <AlertCircle className="size-3.5" />
          <span>STREAM PIPELINE INTERRUPTED</span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-rose-100 to-violet-200 bg-clip-text text-transparent mb-3">
          Something went off-pitch
        </h1>

        <p className="font-sans text-xs sm:text-sm text-slate-400 leading-relaxed mb-6 max-w-sm">
          {error?.message || "An unexpected audio processing interruption occurred. Please re-synchronize."}
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          <Button
            onClick={() => reset()}
            className="h-10 px-5 gap-2 rounded-xl bg-gradient-to-r from-rose-600 via-violet-600 to-cyan-600 text-white font-display text-xs font-semibold shadow-[0_0_20px_rgba(244,63,94,0.35)] hover:shadow-[0_0_25px_rgba(244,63,94,0.5)] transition-all cursor-pointer"
          >
            <RefreshCw className="size-4" />
            <span>Try Again</span>
          </Button>

          <Link href="/">
            <Button
              variant="outline"
              className="h-10 px-5 gap-2 rounded-xl border-violet-500/30 bg-[#111A32]/80 text-violet-300 hover:bg-violet-500/15 hover:text-cyan-200 font-display text-xs font-semibold transition-all cursor-pointer"
            >
              <Home className="size-4 text-cyan-400" />
              <span>Return Home</span>
            </Button>
          </Link>
        </div>

        <p className="mt-10 font-mono text-[10px] text-violet-400/50">
          TuneX made by WorldX &bull; Powered by WorldX Team
        </p>
      </div>
    </div>
  );
}
