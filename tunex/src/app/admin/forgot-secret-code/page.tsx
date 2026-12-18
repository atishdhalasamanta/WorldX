"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Logo } from "@/components/shared/Logo";

import { AnimatedAuthBackground } from "@/components/tunex-auth/AnimatedAuthBackground";
import { FuturisticAuthCard } from "@/components/tunex-auth/FuturisticAuthCard";
import { AuthRecoveryInput, AuthRecoveryPasswordField } from "@/components/tunex-auth/AuthRecoveryInput";
import { AuthActionButton } from "@/components/tunex-auth/AuthActionButton";
import { VerificationStatus } from "@/components/tunex-auth/VerificationStatus";
import { forgotSecretCode } from "@/lib/admin-approval/client";

type Stage = "form" | "success" | "error";

export default function AdminForgotSecretCodePage() {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [stage, setStage] = React.useState<Stage>("form");
  const [errorMessage, setErrorMessage] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setErrorMessage("Please enter a valid administrator email address.");
      return;
    }

    if (!password) {
      setErrorMessage("Please enter your administrator account password.");
      return;
    }

    setLoading(true);
    try {
      const res = await forgotSecretCode(email.trim(), password);

      if (res.success) {
        setStage("success");
        return;
      }

      if (res.error) {
        setErrorMessage(res.error);
      } else {
        setErrorMessage(res.message ?? "Something went wrong. Please try again.");
      }
      setStage("error");
    } catch {
      setErrorMessage("Network error. Please check your connection and try again.");
      setStage("error");
    } finally {
      setLoading(false);
    }
  }

  function handleTryAgain() {
    setStage("form");
    setErrorMessage("");
    setEmail("");
    setPassword("");
  }

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-y-auto px-4 py-10 scrollbar-hidden">
      {/* Deep emerald with teal waveforms and green ambient lighting */}
      <AnimatedAuthBackground theme="forgot-secret-code" />

      <div className="relative z-10 w-full max-w-md">
        <FuturisticAuthCard theme="forgot-secret-code">
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <div className="flex size-18 items-center justify-center rounded-2xl bg-[#090e1f] border border-teal-500/35 shadow-[0_0_30px_-5px_rgba(45,212,191,0.4)] p-2">
              <Logo variant="icon" size={48} priority glow alt="TuneX Logo" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-300 via-emerald-300 to-green-200 bg-clip-text text-transparent">
              {stage === "success" ? "Studio Code Dispatched" : "Recover Your Studio Access"}
            </h1>

            {stage === "form" && (
              <p className="text-xs sm:text-sm text-teal-200/70 max-w-xs leading-relaxed">
                Follow the secure recovery process to regain access to your TuneX administration account.
              </p>
            )}
          </div>

          {stage === "success" && (
            <VerificationStatus
              type="success"
              message="If an authorized administrator account with that email and password exists, a fresh secret code has been dispatched."
              subMessage="Check your inbox to retrieve your 6-digit studio verification code."
              theme="forgot-secret-code"
            />
          )}

          {stage === "error" && (
            <VerificationStatus
              type="error"
              message={errorMessage}
              theme="forgot-secret-code"
            />
          )}

          {stage === "form" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <AuthRecoveryInput
                id="forgot-secret-email"
                label="Administrator Email"
                type="email"
                value={email}
                onChange={setEmail}
                autoComplete="email"
                icon={<KeyRound className="size-4" />}
                error={errorMessage}
                theme="forgot-secret-code"
              />

              <AuthRecoveryPasswordField
                id="forgot-secret-password"
                label="Account Password"
                value={password}
                onChange={setPassword}
                show={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
                autoComplete="current-password"
                theme="forgot-secret-code"
              />

              <AuthActionButton
                type="submit"
                theme="forgot-secret-code"
                loading={loading}
              >
                Request Recovery Code
              </AuthActionButton>
            </form>
          )}

          {(stage === "success" || stage === "error") && (
            <div className="mt-6 flex flex-col items-center gap-3">
              {stage === "error" && (
                <AuthActionButton
                  type="button"
                  theme="forgot-secret-code"
                  onClick={handleTryAgain}
                >
                  Try Again
                </AuthActionButton>
              )}

              <Link href="/admin/verify-secret" className="block w-full">
                <AuthActionButton
                  type="button"
                  theme="forgot-secret-code"
                >
                  Complete Your Studio Access (Enter Code)
                </AuthActionButton>
              </Link>

              <Link href="/admin/login" className="block w-full">
                <AuthActionButton
                  type="button"
                  theme="forgot-secret-code"
                  variant="secondary"
                >
                  <ArrowLeft className="size-4" />
                  Return to Studio Login
                </AuthActionButton>
              </Link>
            </div>
          )}

          {stage === "form" && (
            <p className="mt-6 text-center text-xs text-teal-200/70">
              Remember your secret code?{" "}
              <Link
                href="/admin/verify-secret"
                className="text-teal-300 font-semibold hover:text-teal-200 hover:underline transition-colors"
              >
                Enter secret code
              </Link>
            </p>
          )}
        </FuturisticAuthCard>
      </div>
    </main>
  );
}
