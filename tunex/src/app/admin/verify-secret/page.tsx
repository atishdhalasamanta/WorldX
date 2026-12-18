"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, ShieldCheck, Mail, ArrowLeft } from "lucide-react";
import { Logo } from "@/components/shared/Logo";

import { verifySecretCode, resendSecretCode } from "@/lib/admin-approval/client";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/lib/supabase/client";
import { AnimatedAuthBackground } from "@/components/tunex-auth/AnimatedAuthBackground";
import { FuturisticAuthCard } from "@/components/tunex-auth/FuturisticAuthCard";
import { AuthRecoveryInput } from "@/components/tunex-auth/AuthRecoveryInput";
import { AuthActionButton } from "@/components/tunex-auth/AuthActionButton";

function VerifySecretContent() {
  const router = useRouter();
  const { toast } = useToast();

  const [email] = React.useState<string>(() => {
    if (typeof window === "undefined") return "";
    return sessionStorage.getItem("wx_admin_login_email") || "";
  });
  const [secretCode, setSecretCode] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [attemptsLeft, setAttemptsLeft] = React.useState(5);
  const [resendCountdown, setResendCountdown] = React.useState(60);

  React.useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setInterval(() => {
      setResendCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCountdown]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !secretCode.trim()) {
      toast({ title: "Missing fields", description: "Please enter the 6-digit secret code.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const res = await verifySecretCode(email.trim(), secretCode.trim());

      if (res.success && res.session) {
        const { error } = await supabase.auth.setSession(res.session);
        if (error) throw error;
        sessionStorage.removeItem("wx_admin_login_email");
        toast({ title: "Studio Access Unlocked", description: "Secret code verified. Welcome to TuneX Studio." });
        router.push("/admin/dashboard");
        return;
      }

      setAttemptsLeft((prev) => Math.max(0, prev - 1));

      toast({
        title: res.expired ? "Code Expired" : "Invalid Secret Code",
        description: res.message ?? "Please verify your code and try again.",
        variant: "destructive",
      });

      if (res.attemptsRemaining !== undefined) {
        setAttemptsLeft(res.attemptsRemaining);
      }

      if (res.expired || attemptsLeft <= 1) {
        setSecretCode("");
      }
    } catch {
      toast({
        title: "Connection Error",
        description: "Unable to verify secret code. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!email.trim()) {
      toast({ title: "Email required", description: "Please log in again to provide your email.", variant: "destructive" });
      return;
    }
    setResending(true);
    try {
      const res = await resendSecretCode(email.trim());
      if (res.success) {
        setAttemptsLeft(5);
        setSecretCode("");
        setResendCountdown(60);
        toast({
          title: "Studio Code Dispatched",
          description: "A fresh secret code has been dispatched to your email.",
        });
      } else {
        toast({
          title: "Failed to resend",
          description: res.error ?? "Please try again later.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Connection Error",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-y-auto px-4 py-10 scrollbar-hidden bg-[#080B16]">
      {/* Animated cyan and violet waveforms on midnight dark background */}
      <AnimatedAuthBackground theme="secret-code" />

      <div className="relative z-10 w-full max-w-md">
        <FuturisticAuthCard theme="secret-code">
          {/* Header section with music-inspired typography */}
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <div className="flex size-18 items-center justify-center rounded-2xl bg-[#111A32] border border-[#263451] shadow-[0_0_30px_-5px_rgba(6,182,212,0.3)] p-2">
              <Logo variant="icon" size={48} priority glow alt="TuneX Logo" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">
              Complete Studio Authentication
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xs leading-relaxed">
              Verify your one-time secret code to access the TuneX administrative workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-xl border border-[#263451] bg-[#111A32]/60 p-3 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Mail className="size-4 text-cyan-400 shrink-0" />
                <span className="truncate font-mono">{email || "No studio email in session"}</span>
              </div>
            </div>

            <AuthRecoveryInput
              id="secret-code"
              label="6-Digit Secret Studio Code"
              type="text"
              value={secretCode}
              onChange={(v) => setSecretCode(v.replace(/\D/g, "").slice(0, 6))}
              placeholder="583921"
              inputMode="numeric"
              maxLength={6}
              autoComplete="off"
              icon={<KeyRound className="size-4 text-cyan-400" />}
              theme="secret-code"
            />

            <div className="flex items-center justify-between rounded-xl border border-[#263451] bg-[#111A32]/60 px-3.5 py-2.5 text-xs">
              <span className="text-slate-400">Security Verification</span>
              <span className={`font-mono font-semibold ${attemptsLeft <= 1 ? "text-rose-400" : "text-cyan-400"}`}>
                {attemptsLeft} Attempt{attemptsLeft !== 1 ? "s" : ""} Remaining
              </span>
            </div>

            <AuthActionButton
              type="submit"
              theme="secret-code"
              loading={loading}
              disabled={attemptsLeft <= 0}
            >
              Verify Studio Access
            </AuthActionButton>
          </form>

          <div className="mt-4 space-y-2">
            <AuthActionButton
              type="button"
              theme="secret-code"
              variant="secondary"
              loading={resending}
              disabled={resending || resendCountdown > 0}
              onClick={handleResend}
            >
              <Mail className="size-4" />
              {resendCountdown > 0 ? `Resend Code in ${resendCountdown}s` : "Resend Secret Code"}
            </AuthActionButton>

            <Link href="/admin/forgot-secret-code" className="block">
              <AuthActionButton
                type="button"
                theme="secret-code"
                variant="secondary"
              >
                <ArrowLeft className="size-4" />
                Recover Studio Access
              </AuthActionButton>
            </Link>
          </div>

          <div className="mt-6 space-y-2 rounded-xl border border-[#263451] bg-[#111A32]/60 p-3.5 text-xs text-slate-300">
            <p className="font-semibold flex items-center gap-2 text-cyan-400">
              <ShieldCheck className="size-4" />
              Security Protocol Notice
            </p>
            <ul className="space-y-1 text-slate-400 list-disc pl-4 text-[11px] leading-relaxed">
              <li>Never share your secret access code with anyone.</li>
              <li>TuneX system administrators will never solicit your code.</li>
              <li>After 5 failed attempts, this authorization window expires.</li>
            </ul>
          </div>
        </FuturisticAuthCard>
      </div>
    </main>
  );
}

export default function AdminVerifySecretPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080B16]">
          <div className="flex items-center gap-1.5" aria-label="Loading verification...">
            <span className="w-1.5 h-6 bg-cyan-400 rounded-full animate-[bgEqualizerBar_0.9s_ease-in-out_infinite]" />
            <span className="w-1.5 h-10 bg-blue-400 rounded-full animate-[bgEqualizerBar_0.9s_ease-in-out_0.2s_infinite]" />
            <span className="w-1.5 h-8 bg-violet-400 rounded-full animate-[bgEqualizerBar_0.9s_ease-in-out_0.4s_infinite]" />
          </div>
        </div>
      }
    >
      <VerifySecretContent />
    </Suspense>
  );
}
