"use client";

import Link from "next/link";
import { ArrowLeft, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SupportPageHeader() {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-violet-500/20/[0.06] bg-[#090b18]">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 h-14 sm:h-16">
        <Link
          href="/"
          aria-label="TuneX Support Center home"
          className="flex items-center gap-2.5 group"
        >
          <span className="grid size-8 sm:size-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-600/30 to-cyan-500/20 border border-cyan-500/20 shadow-lg shadow-cyan-900/20">
            <Headphones className="size-4 sm:size-5 text-cyan-300" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm sm:text-base font-bold text-tx-primary tracking-tight">
              TuneX
            </span>
            <span className="text-[10px] sm:text-xs text-violet-300/70 -mt-0.5">
              Support Center
            </span>
          </span>
        </Link>

        <Button
          asChild
          variant="ghost"
          size="sm"
          className="rounded-xl border border-violet-500/20 text-violet-200/90 hover:text-tx-hover hover:bg-violet-950/40 h-9 sm:h-10 px-3 sm:px-4 text-xs sm:text-sm"
        >
          <Link href="/">
            <ArrowLeft className="size-3.5 sm:size-4 mr-1.5 sm:mr-2" />
            <span className="hidden xs:inline">Back to TuneX</span>
            <span className="xs:hidden">Back</span>
          </Link>
        </Button>
      </div>
    </header>
  );
}

