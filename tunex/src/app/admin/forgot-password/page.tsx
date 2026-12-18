"use client";

import * as React from "react";
import Link from "next/link";
import { Mail, ArrowLeft } from "lucide-react";
import { Logo } from "@/components/shared/Logo";

import { AnimatedAuthBackground } from "@/components/tunex-auth/AnimatedAuthBackground";
import { FuturisticAuthCard } from "@/components/tunex-auth/FuturisticAuthCard";
import { AuthRecoveryInput } from "@/components/tunex-auth/AuthRecoveryInput";
import { AuthActionButton } from "@/components/tunex-auth/AuthActionButton";
import { VerificationStatus } from "@/components/tunex-auth/VerificationStatus";

type Stage = "form" | "success" | "error";

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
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

    setLoading(true);
    try {
      const res = await fetch("/api/admin/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
        credentials: "include",
      });

      const data = (await res.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };

      if (res.ok && data.success) {
        setStage("success");
        return;
      }

      if (res.status === 429) {
        setErrorMessage("Too many recovery attempts. Please wait a moment and try again.");
        setStage("error");
        return;
      }

      const fallbackMessage = "Unable to process recovery request. Please try again.";
      const serverMessage = data.message?.trim();
      const errorCode = data.error?.trim();

      if (errorCode === "EMAIL_PROVIDER_ERROR" || errorCode === "RESET_EMAIL_FAILED") {
        setErrorMessage(
          "Password reset email could not be sent right now. Please contact support or try again later."
        );
      } else if (serverMessage) {
        setErrorMessage(serverMessage);
      } else {
        setErrorMessage(fallbackMessage);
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
  }

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-y-auto px-4 py-10 scrollbar-hidden">
      {/* Deep ocean blue with cyan frequency lines and blue lighting */}
      <AnimatedAuthBackground theme="forgot-password" />

      <div className="relative z-10 w-full max-w-md">
        <FuturisticAuthCard theme="forgot-password">
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <div className="flex size-18 items-center justify-center rounded-2xl bg-[#090e1f] border border-cyan-500/35 shadow-[0_0_30px_-5px_rgba(6,212,223,0.4)] p-2">
              <Logo variant="icon" size={48} priority glow alt="TuneX Logo" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-300 via-sky-300 to-blue-200 bg-clip-text text-transparent">
              {stage === "success" ? "Check Your Studio Inbox" : "Find Your Way Back to the Music"}
            </h1>

            {stage === "form" && (
              <p className="text-xs sm:text-sm text-cyan-200/70 max-w-xs leading-relaxed">
                Reset your password and get back to your TuneX experience.
              </p>
            )}
          </div>

          {stage === "success" && (
            <VerificationStatus
              type="success"
              message="If an eligible administrator account exists for this email, a secure password reset link has been dispatched."
              subMessage="No email in your inbox? Check your spam filter or contact TuneX platform operations."
              theme="forgot-password"
            />
          )}

          {stage === "error" && (
            <VerificationStatus
              type="error"
              message={errorMessage}
              theme="forgot-password"
            />
          )}

          {stage === "form" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <AuthRecoveryInput
                id="forgot-email"
                label="Registered Admin Email"
                type="email"
                value={email}
                onChange={setEmail}
                autoComplete="email"
                icon={<Mail className="size-4" />}
                error={errorMessage}
                theme="forgot-password"
              />

              <AuthActionButton
                type="submit"
                theme="forgot-password"
                loading={loading}
              >
                Send Password Reset Link
              </AuthActionButton>
            </form>
          )}

          {(stage === "success" || stage === "error") && (
            <div className="mt-6 flex flex-col items-center gap-3">
              {stage === "error" && (
                <AuthActionButton
                  type="button"
                  theme="forgot-password"
                  onClick={handleTryAgain}
                >
                  Try Again
                </AuthActionButton>
              )}

              <Link href="/admin/login" className="block w-full">
                <AuthActionButton
                  type="button"
                  theme="forgot-password"
                  variant="secondary"
                >
                  <ArrowLeft className="size-4" />
                  Return to Studio Login
                </AuthActionButton>
              </Link>
            </div>
          )}

          {stage === "form" && (
            <p className="mt-6 text-center text-xs text-cyan-200/70">
              Remember your administrator password?{" "}
              <Link
                href="/admin/login"
                className="text-cyan-300 font-semibold hover:text-cyan-200 hover:underline transition-colors"
              >
                Sign in to Studio
              </Link>
            </p>
          )}
        </FuturisticAuthCard>
      </div>
    </main>
  );
}