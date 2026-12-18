"use client";

import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center bg-[#080B16] text-[#F8FAFC] px-4 py-12 select-none overflow-hidden">
      {/* Ambient background visual glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute top-1/4 left-1/3 size-96 rounded-full bg-[#06B6D4]/10 blur-[130px]" />
        <div className="absolute bottom-1/4 right-1/3 size-96 rounded-full bg-[#6366F1]/15 blur-[140px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full">
        {/* TuneX Logo Badge */}
        <div className="relative mb-6 flex size-20 items-center justify-center rounded-3xl border border-[#263451] bg-[#111A32]/90 shadow-[0_0_35px_rgba(6,182,212,0.35)] backdrop-blur-xl">
          <Logo
            variant="icon"
            size={56}
            priority
            glow
            alt="TuneX Logo"
          />
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#06B6D4]/10 border border-[#263451] text-xs text-[#06B6D4] font-mono font-semibold mb-4">
          <span>ERROR 404 • SIGNAL LOST</span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-cyan-100 to-violet-200 bg-clip-text text-transparent mb-3">
          Frequencies Not Found
        </h1>

        <p className="font-sans text-sm text-[#8291AA] leading-relaxed mb-8 max-w-sm">
          The track, playlist, or sound domain you are searching for has drifted beyond our broadcast reach.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          <Link href="/">
            <Button
              className="h-10 px-5 gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-display text-xs font-semibold shadow-[0_0_20px_rgba(6,182,212,0.35)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all cursor-pointer"
            >
              <Home className="size-4" />
              <span>Return Home</span>
            </Button>
          </Link>

          <Link href="/explore">
            <Button
              variant="outline"
              className="h-10 px-5 gap-2 rounded-xl border-[#263451] bg-[#111A32]/80 text-[#B8C4D9] hover:bg-[#17213B] hover:text-[#F8FAFC] font-display text-xs font-semibold transition-all cursor-pointer"
            >
              <Compass className="size-4" />
              <span>Explore Music</span>
            </Button>
          </Link>
        </div>

        <p className="mt-10 font-mono text-[10px] text-[#8291AA]">
          TuneX made by WorldX &bull; Powered by WorldX Team
        </p>
      </div>
    </div>
  );
}
