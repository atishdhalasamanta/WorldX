"use client";

import Link from "next/link";
import { TuneXIcon } from "@/components/ui/TuneXBrand";

export function SigninPrompt() {
  return (
    <div className="relative min-h-[60vh] bg-[#090b18] flex items-center justify-center px-4">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      <div className="relative z-10 text-center max-w-md mx-auto">
        <div className="mx-auto mb-6 grid size-20 place-items-center">
          <TuneXIcon size="lg" className="size-16 rounded-2xl" />
        </div>

        <h1 className="text-2xl md:text-3xl font-black tracking-tight bg-gradient-to-r from-cyan-200 via-violet-200 to-indigo-200 bg-clip-text text-transparent mb-3">
          Unlock Your Library
        </h1>
        <p className="text-sm text-cyan-200/60 mb-6 leading-relaxed">
          Your favorites, listening history, and custom playlists are saved to your account.
          Sign in to pick up where you left off.
        </p>

        <Link
          href="/role"
          className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-white font-semibold text-sm transition-all duration-300 hover:shadow-[0_0_25px_rgba(6,182,212,0.4)] focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-[#090b18]"
        >
          Sign In to TuneX
        </Link>
      </div>
    </div>
  );
}
