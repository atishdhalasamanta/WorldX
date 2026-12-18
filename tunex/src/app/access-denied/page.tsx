"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldAlert, Headphones, KeyRound, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/Logo";

export default function AccessDeniedPage() {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#080B16] px-4 py-12 text-[#F8FAFC]">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-rose-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#6366F1]/10 blur-[130px]" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md rounded-2xl border border-rose-500/25 bg-[#111A32]/95 p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
      >
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400 shadow-[0_0_30px_rgba(239,68,68,0.25)]">
          <ShieldAlert className="size-8" />
        </div>

        <div className="mb-2 flex items-center justify-center gap-2">
          <Logo variant="icon" size={24} glow alt="TuneX" />
          <span className="font-display text-lg font-bold tracking-tight bg-gradient-to-r from-rose-400 via-indigo-300 to-cyan-300 bg-clip-text text-transparent">
            TuneX Security
          </span>
        </div>

        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-[#B8C4D9] leading-relaxed font-sans">
          You don&apos;t have authorization to view this area. Only verified TuneX administrators have access to this portal.
        </p>

        <div className="mt-6 rounded-xl border border-[#263451] bg-[#17213B]/70 p-4 text-xs text-[#8291AA] text-left space-y-1.5">
          <p className="font-medium text-[#B8C4D9]">Possible reasons:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Your account role is currently set to standard Listener</li>
            <li>Your admin application is pending approval</li>
            <li>Your session token has expired or is invalid</li>
          </ul>
        </div>

        <div className="mt-8 flex flex-col gap-3">
          <Button asChild variant="default" className="w-full">
            <Link href="/" className="inline-flex items-center justify-center gap-2">
              <Home className="size-4" />
              Return to TuneX Homepage
            </Link>
          </Button>

          <Button asChild variant="secondary" className="w-full">
            <Link href="/role" className="inline-flex items-center justify-center gap-2">
              <Headphones className="size-4" />
              Switch Account or Role
            </Link>
          </Button>

          <Button asChild variant="outline" className="w-full">
            <Link href="/admin/login" className="inline-flex items-center justify-center gap-2">
              <KeyRound className="size-4" />
              Log In as Administrator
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
