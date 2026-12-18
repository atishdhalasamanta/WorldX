"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, Mail, ShieldCheck } from "lucide-react";

import { useToast } from "@/components/ui/use-toast";
import {
  FloatingField,
  FloatingPasswordField,
} from "@/components/tunex-auth/FloatingField";
import { TuneXButton } from "@/components/tunex-auth/TuneXButton";
import { AdminAuthLayout } from "@/components/tunex-auth/AdminAuthLayout";
import { GoogleIcon } from "@/components/tunex-auth/GoogleIcon";
import { loginAdmin } from "@/lib/admin-approval/client";
import { supabase } from "@/lib/supabase/client";

import "@/app/admin/auth.css";

export default function AdminLoginPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast({ title: "Missing fields", description: "Please enter both email and password.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const res = await loginAdmin(email.trim(), password);

      if (res.success) {
        if (res.session) {
          try {
            await supabase.auth.setSession({
              access_token: res.session.access_token,
              refresh_token: res.session.refresh_token,
            });
          } catch {
            // Browser SSR session sync is best-effort alongside wx_admin_session
          }
        }
        toast({
          title: "Studio Access Granted",
          description: "Welcome back to the TuneX Management Workspace.",
        });
        router.push("/admin/dashboard");
        return;
      }

      toast({
        title: "Authentication Failed",
        description: res.message ?? "Invalid email or password.",
        variant: "destructive",
      });
    } catch {
      toast({
        title: "Connection Error",
        description: "Unable to verify credentials. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    if (googleLoading) return;

    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/admin/auth/callback`,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        console.error("[admin/google] OAuth start failed:", error);

        const errorMessage =
          typeof error === "string"
            ? error
            : typeof error === "object" &&
              error !== null &&
              typeof (error as { message?: unknown }).message === "string"
              ? (error as { message: string }).message
              : "Please try again later.";

        toast({
          title: "Google Sign-In Failed",
          description: errorMessage,
          variant: "destructive",
        });
        setGoogleLoading(false);
      }
    } catch {
      toast({
        title: "Connection Error",
        description: "Please try again later.",
        variant: "destructive",
      });
      setGoogleLoading(false);
    }
  }

  return (
    <AdminAuthLayout
      title="TuneX Studio Access"
      subtitle="Manage your music universe from one secure workspace."
      backHref="/role"
      backLabel="Back"
      theme="admin-login"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FloatingField
          id="tx-admin-login-email"
          label="Administrator Email"
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
          theme="admin-login"
          icon={<Mail className="size-4" />}
        />

        <FloatingPasswordField
          id="tx-admin-login-password"
          label="Secure Password"
          value={password}
          onChange={setPassword}
          show={showPassword}
          onToggle={() => setShowPassword((v) => !v)}
          autoComplete="current-password"
          theme="admin-login"
        />

        <TuneXButton type="submit" loading={loading} theme="admin-login" className="mt-2">
          {!loading && <LogIn className="size-4" />}
          {loading ? "Verifying Studio Credentials…" : "Sign In to Studio Workspace"}
        </TuneXButton>
      </form>

      {/* Divider */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
        <span className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/40">
          or
        </span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
      </div>

      {/* Google OAuth Button */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={googleLoading || loading}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-cyan-500/25 bg-[#090e1f]/90 px-4 py-3 text-xs font-semibold text-slate-100 transition-all duration-300 hover:border-cyan-400/50 hover:bg-[#0e1630] hover:shadow-[0_0_25px_rgba(6,182,212,0.25)] active:scale-[0.985] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 cursor-pointer"
      >
        {googleLoading ? (
          <span className="inline-flex items-end gap-1 h-3.5" aria-hidden="true">
            <span className="w-1 bg-cyan-400 rounded-full h-full animate-[emblemEq_0.8s_ease-in-out_infinite]" />
            <span className="w-1 bg-cyan-400 rounded-full h-3/5 animate-[emblemEq_0.8s_ease-in-out_0.2s_infinite]" />
            <span className="w-1 bg-cyan-400 rounded-full h-4/5 animate-[emblemEq_0.8s_ease-in-out_0.4s_infinite]" />
          </span>
        ) : (
          <GoogleIcon />
        )}
        <span>{googleLoading ? "Connecting to Google Studio…" : "Continue with Google Studio"}</span>
      </button>

      {/* Navigation Links */}
      <div className="mt-6 space-y-2 text-center text-xs">
        <p className="text-slate-400">
          Need administrator access?{" "}
          <Link
            href="/admin/register"
            className="text-cyan-300 font-semibold hover:text-cyan-200 hover:underline transition-colors"
          >
            Join the Control Room
          </Link>
        </p>

        <p>
          <Link
            href="/admin/forgot-password"
            className="text-violet-300/80 hover:text-violet-200 hover:underline transition-colors text-[11px]"
          >
            Find your way back to the music (Reset Password)
          </Link>
        </p>
      </div>

      {/* Studio Security Notice Badge */}
      <div className="mt-6 pt-4 border-t border-cyan-500/15 flex items-center justify-center gap-2 text-[10px] text-cyan-300/60 uppercase tracking-widest font-mono">
        <ShieldCheck className="size-3 text-cyan-400" />
        <span>STUDIO MASTER • AES-256 ENCRYPTED</span>
      </div>
    </AdminAuthLayout>
  );
}
