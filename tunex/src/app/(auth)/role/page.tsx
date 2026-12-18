"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { getSafeRedirectUrl } from "@/lib/auth/redirect";
import Link from "next/link";
import { Logo } from "@/components/shared/Logo";
import { SessionVerificationIndicator } from "@/components/auth/AuthLoadingUI";
import {
  Headphones,
  ShieldCheck,
  ArrowRight,
  Radio,
  Lock,
  ArrowLeft,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface RoleOption {
  id: "listener" | "admin";
  badge: string;
  name: string;
  subtitle: string;
  description: string;
  features: string[];
  cta: string;
  loginRoute: string;
  icon: React.ElementType;
  accent: "cyan" | "violet";
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: "listener",
    badge: "LISTENER PORTAL",
    name: "Music Explorer",
    subtitle: "High-Fidelity Personal Sanctuary",
    description: "Immerse in next-generation audio, explore trending artists, and shape your musical realm.",
    features: [
      "Music discovery and lossless 24-bit listening",
      "Personal library, custom playlists & mood mixes",
      "Liked songs, time capsule & listening history",
    ],
    cta: "Continue as Listener",
    loginRoute: "/user/login",
    icon: Headphones,
    accent: "cyan",
  },
  {
    id: "admin",
    badge: "COMMAND CENTER",
    name: "Studio Administrator",
    subtitle: "Management & Operational Workspace",
    description: "Access the TuneX Studio console to oversee catalogues, verify artists, and analyze streaming metrics.",
    features: [
      "Music catalogue management & audio releases",
      "Artists, playlists and movie soundtracks administration",
      "Real-time streaming analytics & operational audit logs",
    ],
    cta: "Enter Admin Portal",
    loginRoute: "/admin/login",
    icon: ShieldCheck,
    accent: "violet",
  },
];

function AudioEqualizerWaves({ active }: { active: boolean }) {
  const bars = [8, 16, 24, 14, 20, 10];
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="flex items-end gap-1 h-6" aria-hidden="true">
      {bars.map((height, i) => (
        <motion.span
          key={i}
          className={cn(
            "w-1 rounded-full",
            active ? "bg-cyan-400" : "bg-cyan-500/40"
          )}
          initial={{ height: 4 }}
          animate={
            shouldReduceMotion
              ? { height }
              : {
                  height: [4, height, 6, height + 4, 4],
                }
          }
          transition={{
            duration: 1.4 + i * 0.15,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

function RoleCard({
  role,
  index,
  redirectUrl,
}: {
  role: RoleOption;
  index: number;
  redirectUrl: string | null;
}) {
  const router = useRouter();
  const Icon = role.icon;
  const isListener = role.id === "listener";
  const shouldReduceMotion = useReducedMotion();

  const handleNavigate = () => {
    const target = redirectUrl
      ? `${role.loginRoute}?redirect_url=${encodeURIComponent(redirectUrl)}`
      : role.loginRoute;
    router.push(target);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.15 + index * 0.1 }}
      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
      className={cn(
        "group relative flex flex-col justify-between rounded-3xl p-6 sm:p-8 cursor-pointer transition-all duration-300 select-none",
        "border backdrop-blur-2xl shadow-xl",
        isListener
          ? "border-[#263451] bg-[#111A32]/80 hover:border-[#06B6D4]/60 hover:shadow-[0_0_40px_rgba(6,182,212,0.18)]"
          : "border-[#263451] bg-[#111A32]/80 hover:border-[#6366F1]/60 hover:shadow-[0_0_40px_rgba(99,102,241,0.18)]"
      )}
      tabIndex={0}
      role="button"
      aria-label={`Select ${role.name} portal`}
      onClick={handleNavigate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleNavigate();
        }
      }}
    >
      {/* Background ambient lighting */}
      <div
        className={cn(
          "absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none",
          isListener
            ? "bg-gradient-to-br from-cyan-500/[0.08] via-transparent to-transparent"
            : "bg-gradient-to-br from-violet-500/[0.08] via-transparent to-transparent"
        )}
      />

      <div className="relative z-10">
        {/* Top Header Badge & Icon */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border",
                isListener
                  ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
                  : "bg-violet-500/15 text-violet-300 border-violet-500/30"
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full animate-ping",
                  isListener ? "bg-cyan-400" : "bg-violet-400"
                )}
              />
              {role.badge}
            </span>
          </div>

          <div
            className={cn(
              "grid size-12 place-items-center rounded-2xl border transition-transform duration-300 group-hover:scale-110",
              isListener
                ? "border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.25)]"
                : "border-violet-500/30 bg-gradient-to-br from-violet-500/20 to-fuchsia-600/20 text-violet-300 shadow-[0_0_20px_rgba(139,92,246,0.25)]"
            )}
          >
            <Icon className="size-6" />
          </div>
        </div>

        {/* Title and descriptions */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-100 font-display">
            {role.name}
          </h2>
          <p
            className={cn(
              "text-xs font-semibold uppercase tracking-wider mt-1",
              isListener ? "text-cyan-300/80" : "text-violet-300/80"
            )}
          >
            {role.subtitle}
          </p>
          <p className="mt-3 text-sm text-slate-400 leading-relaxed font-sans">
            {role.description}
          </p>
        </div>

        {/* Feature list */}
        <div className="space-y-2.5 mb-8">
          {role.features.map((feature, idx) => (
            <div key={idx} className="flex items-center gap-2.5 text-xs text-slate-300 font-medium">
              <span
                className={cn(
                  "grid size-4 place-items-center rounded-full shrink-0",
                  isListener
                    ? "bg-cyan-500/20 text-cyan-400"
                    : "bg-violet-500/20 text-violet-400"
                )}
              >
                ✓
              </span>
              <span>{feature}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Action CTA Button */}
      <div className="relative z-10 pt-4 border-t border-slate-800/80 flex items-center justify-between">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleNavigate();
          }}
          className={cn(
            "group/btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display text-sm font-semibold tracking-wide transition-all duration-300 outline-none",
            "focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090b18]",
            isListener
              ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 hover:brightness-110 shadow-[0_0_20px_rgba(6,182,212,0.35)] focus-visible:ring-cyan-400"
              : "bg-gradient-to-r from-violet-500 to-indigo-600 text-white hover:brightness-110 shadow-[0_0_20px_rgba(139,92,246,0.35)] focus-visible:ring-violet-400"
          )}
        >
          <span>{role.cta}</span>
          <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" />
        </button>

        {isListener ? (
          <AudioEqualizerWaves active={true} />
        ) : (
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-violet-300/70">
            <Lock className="size-3 text-violet-400" />
            <span>2FA Guarded</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function RoleContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect_url");
  const { isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace(getSafeRedirectUrl(redirectUrl));
    }
  }, [isLoaded, isSignedIn, redirectUrl, router]);

  if (!isLoaded || isSignedIn) {
    return (
      <div className="max-w-md mx-auto w-full py-10">
        <SessionVerificationIndicator
          label={isSignedIn ? "Session Verified" : "Checking TuneX Session"}
          sublabel={isSignedIn ? "Redirecting to your destination..." : "Verifying authentication state..."}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-4xl mx-auto w-full">
      {ROLE_OPTIONS.map((role, idx) => (
        <RoleCard
          key={role.id}
          role={role}
          index={idx}
          redirectUrl={redirectUrl}
        />
      ))}
    </div>
  );
}

export default function RoleSelectionPage() {
  return (
    <main className="relative flex min-h-screen w-full flex-col justify-between bg-[#080B16] text-[#F8FAFC] overflow-x-hidden selection:bg-[#06B6D4]/30 selection:text-[#06B6D4]">
      {/* Ambient background visual glows */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-40 left-1/4 h-[550px] w-[550px] rounded-full bg-[#06B6D4]/[0.05] blur-[140px]" />
        <div className="absolute top-1/3 right-1/4 h-[600px] w-[600px] rounded-full bg-[#6366F1]/[0.06] blur-[160px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_#050e20_0%,_transparent_70%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(38,52,81,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(38,52,81,0.15)_1px,transparent_1px)] bg-[size:40px_40px]" />
      </div>

      {/* Top Header */}
      <header className="relative z-20 flex items-center justify-between p-4 sm:p-6 lg:px-10">
        <Link
          href="/"
          className="group flex items-center gap-2 rounded-xl border border-[#263451] bg-[#111A32]/80 px-3.5 py-1.5 text-xs font-semibold text-[#B8C4D9] backdrop-blur-md transition-all hover:border-[#06B6D4]/40 hover:text-[#F8FAFC]"
        >
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5 text-[#06B6D4]" />
          <span>Return to TuneX</span>
        </Link>

        {/* Powered by WorldX Team Branding Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#263451] bg-[#111A32]/80 px-3 py-1 backdrop-blur-md">
          <span className="size-1.5 rounded-full bg-[#06B6D4] animate-pulse" />
          <span className="text-[11px] font-medium tracking-wide text-[#06B6D4] font-display">
            Powered by WorldX Team
          </span>
        </div>
      </header>

      {/* Center Role Cards Container */}
      <section className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
        {/* Brand Hero */}
        <div className="mb-10 text-center max-w-xl">
          <div className="inline-flex items-center justify-center mb-4">
            <div className="relative size-16 rounded-2xl border border-[#263451] shadow-[0_0_24px_rgba(6,182,212,0.3)] bg-gradient-to-br from-[#17213B] to-[#0D1224] flex items-center justify-center">
              <Logo
                variant="icon"
                size={48}
                priority
                glow
                alt="TuneX Logo"
              />
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight font-display text-[#F8FAFC]">
            Enter Your{" "}
            <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-violet-400 bg-clip-text text-transparent">
              Sound Domain
            </span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#8291AA] leading-relaxed font-sans">
            Select your portal to proceed. Destination authorization is verified securely on the server.
          </p>
        </div>

        {/* Dynamic Suspense Wrapped Cards */}
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-20 text-cyan-400 font-mono text-xs">
              Initializing TuneX portals...
            </div>
          }
        >
          <RoleContent />
        </Suspense>

        {/* Security Notice */}
        <div className="mt-10 flex items-center gap-2 text-center text-xs text-[#8291AA]">
          <Radio className="size-3 text-[#06B6D4] shrink-0" />
          <span>Role access is verified cryptographically by the platform server after authentication.</span>
        </div>
      </section>

      {/* Footer Branding */}
      <footer className="relative z-20 p-4 text-center border-t border-[#263451] text-xs text-[#8291AA] font-sans">
        TuneX made by WorldX &bull; Powered by WorldX Team &bull; Lossless Futuristic Music Ecosystem
      </footer>
    </main>
  );
}
