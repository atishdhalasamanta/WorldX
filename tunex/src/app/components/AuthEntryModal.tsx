"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SignInButton } from "@clerk/nextjs";
import { X, Headphones, ShieldCheck, ChevronRight, Sparkles } from "lucide-react";
import { Logo } from "@/components/shared/Logo";

interface AuthEntryModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * "Enter TuneX" entry modal.
 *
 * Presents two paths:
 *   1. Continue as User  -> opens the existing Clerk Sign In modal.
 *   2. Continue as Admin -> navigates to the custom /admin/login page.
 */
export default function AuthEntryModal({ open, onClose }: AuthEntryModalProps) {
  const router = useRouter();

  // Close on Escape
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const goToAdmin = () => {
    onClose();
    router.push("/admin/login");
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-entry-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-[#090b18]/80 backdrop-blur-md animate-in fade-in-0"
      />

      {/* Modal card */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-[30px] border border-[#c084fc]/12 bg-[#111A32]/90 p-6 shadow-[0_24px_90px_rgba(76,5,25,0.55)] backdrop-blur-2xl animate-in fade-in-0 zoom-in-95 sm:p-8">
        {/* Ambient glow */}
        <div className="pointer-events-none absolute -right-16 -top-16 size-52 rounded-full bg-[#7c3aed]/20 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-20 -left-16 size-52 rounded-full bg-[#06B6D4]/10 blur-[90px]" />

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-xl text-[#8B5CF6] transition hover:bg-[#7c3aed]/10 hover:text-[#7c3aed]"
        >
          <X className="size-5" />
        </button>

        {/* Header */}
        <div className="relative mb-7 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#090e1f] border border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.3)] p-1.5">
            <Logo variant="icon" size={36} priority glow alt="TuneX Logo" />
          </div>

          <div className="mx-auto mb-4 flex w-fit items-center gap-2 rounded-full border border-[#7c3aed]/20 bg-[#7c3aed]/10 px-4 py-1.5">
            <Sparkles className="size-3.5 text-[#06B6D4]" />
            <span className="bg-gradient-to-r from-[#7c3aed] via-[#8B5CF6] to-[#06B6D4] bg-clip-text text-[11px] font-semibold uppercase tracking-[0.22em] text-transparent">
              Welcome to TuneX
            </span>
          </div>

          <h2
            id="auth-entry-title"
            className="text-2xl font-semibold tracking-tight text-[#e0f2fe] sm:text-3xl"
          >
            How would you like to enter?
          </h2>
          <p className="mt-2 text-sm text-[#94a3b8]">
            Choose an experience to continue into your sound.
          </p>
        </div>

        {/* Options */}
        <div className="relative space-y-4">
          {/* Continue as User -> Clerk */}
          <SignInButton mode="modal">
            <button
              type="button"
              onClick={onClose}
              className="group flex w-full items-center gap-4 rounded-3xl border border-[#c084fc]/12 bg-[#0f0f2a]/70 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#7c3aed]/40 hover:bg-[#0f0f2a]/90 hover:shadow-[0_0_30px_rgba(124, 56, 237,0.18)] sm:p-5"
            >
              <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#7c3aed] via-[#0ea5e9] to-[#06B6D4] text-tx-primary shadow-[0_0_24px_rgba(124, 56, 237,0.35)]">
                <Headphones className="size-6" />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-[#e0f2fe]">
                  Continue as User
                </span>
                <span className="mt-0.5 block text-sm text-[#94a3b8]">
                  Stream, like and build your playlists.
                </span>
              </span>

              <ChevronRight className="size-5 shrink-0 text-[#8B5CF6] transition-transform group-hover:translate-x-1 group-hover:text-[#7c3aed]" />
            </button>
          </SignInButton>

          {/* Continue as Admin -> custom page */}
          <button
            type="button"
            onClick={goToAdmin}
            className="group flex w-full items-center gap-4 rounded-3xl border border-[#c084fc]/12 bg-[#0f0f2a]/70 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#06B6D4]/40 hover:bg-[#0f0f2a]/90 hover:shadow-[0_0_30px_(rgba(10,218,219),0.15)] sm:p-5"
          >
            <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#06B6D4] via-[#0ea5e9] to-[#7c3aed] text-tx-primary shadow-[0_0_24px_(rgba(10,218,219),0.3)]">
              <ShieldCheck className="size-6" />
            </span>

            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold text-[#e0f2fe]">
                Continue as Admin
              </span>
              <span className="mt-0.5 block text-sm text-[#94a3b8]">
                Manage the TuneX catalog and platform.
              </span>
            </span>

            <ChevronRight className="size-5 shrink-0 text-[#8B5CF6] transition-transform group-hover:translate-x-1 group-hover:text-[#06B6D4]" />
          </button>
        </div>

        <p className="relative mt-6 text-center text-xs text-[#64748b]">
          Secured entry to your TuneX experience.
        </p>
      </div>
    </div>
  );
}

