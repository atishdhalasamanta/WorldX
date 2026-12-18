
"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Shield,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";
import { AnimatedAuthBackground } from "@/components/tunex-auth/AnimatedAuthBackground";
import { FloatingField } from "@/components/tunex-auth/FloatingField";
import { TuneXButton } from "@/components/tunex-auth/TuneXButton";
import { Logo } from "@/components/shared/Logo";

import "@/app/admin/auth.css";

type PageState =
  | "checking"
  | "ready"
  | "success"
  | "error";

export default function AdminResetPasswordPage() {
  const [state, setState] = React.useState<PageState>("checking");
  const [errorMessage, setErrorMessage] = React.useState("");

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");

  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const recoveryHandled = React.useRef(false);

  React.useEffect(() => {
    let mounted = true;

    async function initializeRecovery() {
      if (recoveryHandled.current) {
        return;
      }

      recoveryHandled.current = true;

      try {
        const url = new URL(window.location.href);

        /*
         * Supabase implicit recovery links use the URL hash:
         *
         * #access_token=...
         * &refresh_token=...
         * &expires_at=...
         * &expires_in=...
         * &type=recovery
         *
         * Hash fragments are intentionally NOT sent to the server,
         * so they must be processed in the browser.
         */
        const hash = new URLSearchParams(
          url.hash.startsWith("#") ? url.hash.slice(1) : url.hash
        );

        const accessToken = hash.get("access_token");
        const refreshToken = hash.get("refresh_token");
        const recoveryType = hash.get("type");

        if (accessToken && refreshToken) {
          if (recoveryType && recoveryType !== "recovery") {
            throw new Error("This link is not a password recovery link.");
          }

          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (error) {
            console.error(
              "[admin/reset-password] Failed to establish recovery session:",
              error
            );

            throw new Error(
              "This password reset link is invalid or has expired."
            );
          }

          /*
           * Remove sensitive tokens from the visible URL immediately.
           * The Supabase session remains managed by the browser client.
           */
          window.history.replaceState(
            {},
            document.title,
            `${url.pathname}${url.search}`
          );

          if (mounted) {
            setState("ready");
          }

          return;
        }

        /*
         * Support a session that may already have been established
         * by Supabase auth state handling.
         */
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          console.error(
            "[admin/reset-password] getSession failed:",
            sessionError
          );
        }

        if (session) {
          if (mounted) {
            setState("ready");
          }

          return;
        }

        /*
         * Also listen for PASSWORD_RECOVERY in case Supabase processes
         * the recovery session asynchronously.
         */
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
          if (!mounted) {
            return;
          }

          if (event === "PASSWORD_RECOVERY" && session) {
            setState("ready");
          }
        });

        /*
         * Give the auth listener a short window to establish the session.
         */
        window.setTimeout(async () => {
          if (!mounted) {
            subscription.unsubscribe();
            return;
          }

          const {
            data: { session: latestSession },
          } = await supabase.auth.getSession();

          subscription.unsubscribe();

          if (latestSession) {
            setState("ready");
          } else {
            setErrorMessage(
              "This password reset link is invalid or has expired. Please request a new link."
            );
            setState("error");
          }
        }, 2500);
      } catch (error) {
        console.error(
          "[admin/reset-password] Recovery initialization failed:",
          error
        );

        if (!mounted) {
          return;
        }

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "This password reset link is invalid or has expired."
        );
        setState("error");
      }
    }

    void initializeRecovery();

    return () => {
      mounted = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setErrorMessage("");

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        setErrorMessage(
          "Your reset session is no longer valid. Please request a new reset link."
        );
        setState("error");
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        console.error(
          "[admin/reset-password] Password update failed:",
          error
        );

        setErrorMessage(
          error.message || "Unable to update your password. Please try again."
        );
        return;
      }

      setState("success");

      /*
       * Do not immediately sign out here.
       *
       * Supabase needs to finish the password update and the user
       * should see the success state before returning to admin login.
       */
    } catch (error) {
      console.error(
        "[admin/reset-password] Unexpected password reset error:",
        error
      );

      setErrorMessage(
        "Something went wrong while updating your password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleBackToLogin() {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error(
        "[admin/reset-password] Sign-out after reset failed:",
        error
      );
    }

    window.location.href = "/admin/login";
  }

  if (state === "checking") {
    return (
      <main className="tx-portal-root">
        <AnimatedAuthBackground theme="forgot-password" />

        <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-4">
          <div className="tx-card">
            <div className="flex flex-col items-center text-center">
              <div className="tx-logo mb-4">
                <Logo variant="icon" size={48} priority glow alt="TuneX Logo" />
              </div>

              <div className="tx-wordmark">TuneX</div>
              <div className="tx-submark mt-1">Admin Portal</div>

              <h1 className="mt-7 text-xl font-semibold text-tx-heading">
                Verifying reset link
              </h1>

              <p className="mt-2 text-sm text-tx-heading/55">
                Securely validating your password reset session…
              </p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (state === "success") {
    return (
      <main className="tx-portal-root">
        <AnimatedAuthBackground theme="forgot-password" />

        <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-4">
          <div className="tx-card">
            <div className="flex flex-col items-center text-center">
              <div className="tx-logo mb-4">
                <Logo variant="icon" size={48} priority glow alt="TuneX Logo" />
              </div>

              <div className="tx-wordmark">TuneX</div>
              <div className="tx-submark mt-1">Admin Portal</div>

              <h1 className="mt-7 text-xl font-semibold text-tx-heading">
                Password Updated
              </h1>

              <p className="mt-3 text-sm leading-6 text-tx-heading/60">
                Your admin password has been updated successfully.
                You can now sign in with your new password.
              </p>

              <div className="mt-7 w-full">
                <TuneXButton onClick={handleBackToLogin} loading={false}>
                  Continue to Login
                </TuneXButton>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (state === "error") {
    return (
      <main className="tx-portal-root">
        <AnimatedAuthBackground theme="forgot-password" />

        <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-4">
          <div className="tx-card">
            <div className="flex flex-col items-center text-center">
              <div className="tx-logo mb-4">
                <Logo variant="icon" size={48} priority glow alt="TuneX Logo" />
              </div>

              <div className="tx-wordmark">TuneX</div>
              <div className="tx-submark mt-1">Admin Portal</div>

              <h1 className="mt-7 text-xl font-semibold text-tx-heading">
                Invalid or Expired Link
              </h1>

              <p className="mt-3 text-sm leading-6 text-tx-heading/60">
                {errorMessage ||
                  "This password reset link is invalid or has expired."}
              </p>

              <div className="mt-7 flex w-full flex-col gap-3">
                <Link
                  href="/admin/forgot-password"
                  className="tx-link flex h-11 items-center justify-center rounded-xl text-sm font-medium"
                >
                  Request New Link
                </Link>

                <Link
                  href="/admin/login"
                  className="tx-link flex items-center justify-center gap-1.5 text-sm font-medium hover:underline"
                >
                  <ArrowLeft className="size-3.5" />
                  Back to Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="tx-portal-root">
      <AnimatedAuthBackground theme="forgot-password" />

      <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-4 py-10">
        <div className="tx-card">
          <div className="mb-7 flex flex-col items-center text-center">
            <div className="tx-logo mb-4">
              <Logo variant="icon" size={48} priority glow alt="TuneX Logo" />
            </div>

            <div className="tx-wordmark">TuneX</div>
            <div className="tx-submark mt-1">Admin Portal</div>
          </div>

          <h1 className="text-center text-xl font-semibold text-tx-heading">
            Create New Password
          </h1>

          <p className="mt-2 mb-7 text-center text-sm text-tx-heading/55">
            Choose a new secure password for your TuneX admin account.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <FloatingField
                id="tx-reset-password"
                label="New Password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                icon={<KeyRound className="size-4" />}
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3 top-1/2 z-20 -translate-y-1/2 text-tx-primary/45 transition hover:text-tx-hover/80"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>

            <div className="relative">
              <FloatingField
                id="tx-reset-confirm-password"
                label="Confirm Password"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                icon={<Shield className="size-4" />}
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword((value) => !value)}
                className="absolute right-3 top-1/2 z-20 -translate-y-1/2 text-tx-primary/45 transition hover:text-tx-hover/80"
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>

            {errorMessage && (
              <p className="text-center text-xs text-cyan-400" role="alert">
                {errorMessage}
              </p>
            )}

            <TuneXButton type="submit" loading={loading}>
              {loading ? "Updating Password…" : "Update Password"}
            </TuneXButton>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/admin/login"
              className="tx-link inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
            >
              <ArrowLeft className="size-3.5" />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

