"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { useToast } from "@/components/ui/use-toast";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COUNTRY_CODES } from "@/lib/constants/countries";
import { registerAdmin } from "@/lib/admin-approval/client";
import { supabase } from "@/lib/supabase/client";

import {
  FloatingField,
  FloatingPasswordField,
} from "@/components/tunex-auth/FloatingField";
import { TuneXButton } from "@/components/tunex-auth/TuneXButton";
import { AdminAuthLayout } from "@/components/tunex-auth/AdminAuthLayout";
import { GoogleIcon } from "@/components/tunex-auth/GoogleIcon";

import "@/app/admin/auth.css";

export default function AdminRegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [country, setCountry] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (name.trim().length < 2) {
      toast({ title: "Name required", description: "Please enter your full name.", variant: "destructive" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast({ title: "Invalid email", description: "Please enter a valid email address.", variant: "destructive" });
      return;
    }
    if (password.length < 8) {
      toast({ title: "Weak password", description: "Password must be at least 8 characters long.", variant: "destructive" });
      return;
    }
    if (password !== confirm) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const res = await registerAdmin({
        full_name: name.trim(),
        email: email.trim(),
        password,
        country: country || undefined,
        phone: phone.trim() || undefined,
        role: "admin",
      });

      if (res.success) {
        toast({
          title: "Registration Submitted",
          description: res.message ?? "Your request has been submitted successfully.",
          variant: res.emailWarning ? "destructive" : "default",
        });

        if (!res.data?.id) {
          throw new Error("Registration request id was not returned.");
        }
        router.replace(`/admin/request?id=${encodeURIComponent(res.data.id)}`);
        return;
      }

      toast({
        title: "Registration failed",
        description: res.error ?? "Unable to submit registration.",
        variant: "destructive",
      });
    } catch {
      toast({
        title: "Something went wrong",
        description: "Please try again later.",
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
        },
      });

      if (error) {
        console.error("[admin/register] Google OAuth error:", error);
        toast({
          title: "Google Sign-In failed",
          description: error.message ?? "Please try again later.",
          variant: "destructive",
        });
        setGoogleLoading(false);
      }
    } catch {
      toast({
        title: "Something went wrong",
        description: "Please try again later.",
        variant: "destructive",
      });
      setGoogleLoading(false);
    }
  }

  return (
    <AdminAuthLayout
      title="Join the TuneX Control Room"
      subtitle="Register for authorized access to the TuneX music platform."
      backHref="/role"
      backLabel="Back"
      theme="admin-register"
    >
      <form onSubmit={handleSubmit} className="tx-auth-form text-left">
        <FloatingField
          id="tx-register-name"
          label="Full Name"
          value={name}
          onChange={setName}
          placeholder="Jane Doe"
          autoComplete="name"
          theme="admin-register"
        />

        <FloatingField
          id="tx-register-email"
          label="Admin Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@tunex.io"
          autoComplete="email"
          theme="admin-register"
        />

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-cyan-200/80">
            Region / Studio Jurisdiction
          </span>
          <Select value={country} onValueChange={setCountry}>
            <SelectTrigger className="h-12 w-full rounded-xl border border-cyan-500/25 bg-black/60 px-4 text-sm text-foreground outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40">
              <SelectValue placeholder="Select your country" />
            </SelectTrigger>
            <SelectContent className="border-cyan-500/30 bg-[#090e1f] text-cyan-100">
              <SelectGroup>
                {COUNTRY_CODES.map((c) => (
                  <SelectItem key={c.value} value={c.label.split(" (")[0]}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </label>

        <FloatingField
          id="tx-register-phone"
          label="Direct Phone Number"
          type="tel"
          value={phone}
          onChange={setPhone}
          placeholder="+1 (555) 000-0000"
          autoComplete="tel"
          theme="admin-register"
        />

        <FloatingPasswordField
          id="tx-register-password"
          label="Master Password"
          value={password}
          onChange={setPassword}
          show={showPassword}
          onToggle={() => setShowPassword((v) => !v)}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          theme="admin-register"
        />

        <FloatingPasswordField
          id="tx-register-confirm"
          label="Confirm Master Password"
          value={confirm}
          onChange={setConfirm}
          show={showConfirm}
          onToggle={() => setShowConfirm((v) => !v)}
          placeholder="Re-enter password"
          autoComplete="new-password"
          theme="admin-register"
        />

        <TuneXButton
          type="submit"
          theme="admin-register"
          className="mt-3 h-12 w-full"
          disabled={loading || googleLoading}
          loading={loading}
        >
          <ShieldCheck className="size-4" />
          <span>{loading ? "Registering Control Room Access…" : "Request Control Room Access"}</span>
        </TuneXButton>
      </form>

      <div className="my-4 sm:my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-violet-500/30 to-transparent" />
        <span className="text-[11px] font-semibold uppercase tracking-widest text-violet-300/40">or</span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-violet-500/30 to-transparent" />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={googleLoading || loading}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-violet-500/25 bg-[#090b1c]/90 px-4 py-3 text-xs font-semibold text-slate-100 transition-all duration-300 hover:border-cyan-400/50 hover:bg-[#0f142c] hover:shadow-[0_0_25px_rgba(6,182,212,0.2)] active:scale-[0.985] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60"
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
        <span>{googleLoading ? "Connecting to Google…" : "Continue with Google Admin"}</span>
      </button>

      <p className="mt-5 text-center text-xs text-slate-400">
        Already approved for Studio Access?{" "}
        <Link href="/admin/login" className="font-semibold text-cyan-300 hover:text-cyan-200 hover:underline transition-colors">
          Sign in to Studio
        </Link>
      </p>
    </AdminAuthLayout>
  );
}
