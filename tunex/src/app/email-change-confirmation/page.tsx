"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/Logo";

export default function EmailChangeConfirmationPage() {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#080B16] px-4 py-12 text-[#F8FAFC]">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-cyan-600/10 blur-[140px]" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md rounded-2xl border border-emerald-500/25 bg-[#111A32]/95 p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
      >
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 shadow-[0_0_30px_rgba(34,197,94,0.25)]">
          <CheckCircle2 className="size-8" />
        </div>

        <div className="mb-2 flex items-center justify-center gap-2">
          <Logo variant="icon" size={24} glow alt="TuneX" />
          <span className="font-display text-lg font-bold tracking-tight bg-gradient-to-r from-emerald-400 via-cyan-300 to-indigo-300 bg-clip-text text-transparent">
            TuneX Security
          </span>
        </div>

        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
          Email Verified
        </h1>
        <p className="mt-2 text-sm text-[#B8C4D9] leading-relaxed font-sans">
          Your email address has been successfully verified and updated across your TuneX profile and security credentials.
        </p>

        <div className="mt-6 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.04] p-4 text-xs text-[#8291AA] flex items-center gap-3 text-left">
          <ShieldCheck className="size-5 shrink-0 text-emerald-400" />
          <span>Your account is fully secured. You can now use your new email for authentication and notifications.</span>
        </div>

        <div className="mt-8 flex flex-col gap-3">
          <Button asChild variant="default" className="w-full">
            <Link href="/" className="inline-flex items-center justify-center gap-2">
              Continue to TuneX
              <ArrowRight className="size-4" />
            </Link>
          </Button>

          <Button asChild variant="secondary" className="w-full">
            <Link href="/profile" className="inline-flex items-center justify-center gap-2">
              View Profile Settings
            </Link>
          </Button>
        </div>

        <div className="mt-8 border-t border-[#263451] pt-4 text-center">
          <p className="text-[11px] text-[#8291AA]">
            Powered by WorldX Team • TuneX made by WorldX
          </p>
        </div>
      </motion.div>
    </div>
  );
}
