"use client";

import * as React from "react";
import Link from "next/link";
import { Logo } from "@/components/shared/Logo";
import { ArrowLeft } from "lucide-react";
import { AnimatedAuthBackground } from "./AnimatedAuthBackground";
import { AuthTheme, authThemes } from "./auth-themes";

export function AdminAuthLayout({
  children,
  title,
  subtitle,
  backHref = "/role",
  backLabel = "Back",
  theme = "admin-login",
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  theme?: AuthTheme;
}) {
  const themeConfig = authThemes[theme] || authThemes["admin-login"];

  return (
    <main
      className="tx-portal-root"
      suppressHydrationWarning
      style={
        {
          "--primary-accent": themeConfig.primaryAccent,
          "--secondary-accent": themeConfig.secondaryAccent,
          "--tertiary-accent": themeConfig.tertiaryAccent,
          "--border-color": themeConfig.borderColor,
          "--glow-color": themeConfig.glowColor,
          "--button-gradient": themeConfig.buttonGradient,
          "--hover-shadow": themeConfig.buttonHoverShadow,
        } as React.CSSProperties
      }
    >
      {/* Sophisticated Animated Music Visualizer Background */}
      <AnimatedAuthBackground theme={theme} />

      <div className="relative z-10 flex w-full flex-col lg:flex-row min-h-screen">
        {/* Left Desktop Music-Inspired Visual Panel */}
        <div className="hidden lg:flex lg:w-1/2 xl:w-5/12 relative flex-col items-center justify-center px-10 xl:px-12 py-10 overflow-hidden">
          {/* Animated Equalizer Bars */}
          <div className="tx-equalizer mb-8" aria-hidden="true">
            <span style={{ background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})` }} />
            <span style={{ background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})` }} />
            <span style={{ background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})` }} />
            <span style={{ background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})` }} />
            <span style={{ background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})` }} />
          </div>

          <div className="tx-logo mb-5 relative z-10 size-20 rounded-2xl border border-purple-500/30 shadow-[0_0_30px_rgba(168,85,247,0.35)] bg-gradient-to-br from-[#09051d] via-[#04020f] to-[#020b18] p-2 flex items-center justify-center">
            <Logo
              variant="icon"
              size={64}
              priority
              glow
              alt="TuneX Logo"
            />
          </div>
          <div className="tx-wordmark relative z-10">TuneX</div>
          <div className="tx-submark mt-1.5 relative z-10">
            {theme === "admin-register" ? "TuneX Control Room" : "TuneX Studio Access"}
          </div>

          <p className="mt-6 max-w-[260px] text-center text-sm text-purple-100/75 relative z-10 leading-relaxed font-light">
            Manage your music universe from one secure workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2 relative z-10">
            <span className="tx-security-badge" style={{ borderColor: `${themeConfig.primaryAccent}40`, color: themeConfig.primaryAccent }}>
              Studio Master Control
            </span>
            <span className="tx-security-badge" style={{ borderColor: `${themeConfig.secondaryAccent}40`, color: themeConfig.secondaryAccent }}>
              AES-256 Encrypted
            </span>
          </div>

          <p className="mt-8 text-xs text-violet-300/40 relative z-10">
            Powered by WorldX Team
          </p>
        </div>

        {/* Right Form Card Section */}
        <div className="flex w-full items-center justify-center px-4 py-8 sm:px-6 sm:py-12 lg:w-1/2 xl:w-7/12">
          <div className="tx-card w-full max-w-[28rem]">
            {/* Top Waveform Accent */}
            <div className="absolute top-3 right-6 pointer-events-none opacity-50" aria-hidden="true">
              <svg width="70" height="12" viewBox="0 0 70 12" fill="none">
                <path d="M1 6 Q 9 1, 17 6 T 35 6 T 53 6 T 69 6" stroke={themeConfig.primaryAccent} strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </div>

            {/* Mobile Branding Header */}
            <div className="mb-6 flex flex-col items-center text-center lg:hidden">
              <div className="tx-equalizer mb-3 scale-75 origin-center" aria-hidden="true">
                <span style={{ background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})` }} />
                <span style={{ background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})` }} />
                <span style={{ background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})` }} />
                <span style={{ background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})` }} />
                <span style={{ background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})` }} />
              </div>
              <div className="tx-logo mb-2.5 size-14 rounded-xl border border-purple-500/30 shadow-[0_0_20px_rgba(168,85,247,0.3)] bg-gradient-to-br from-[#09051d] via-[#04020f] to-[#020b18] p-1.5 flex items-center justify-center">
                <Logo
                  variant="icon"
                  size={42}
                  priority
                  glow
                  alt="TuneX Logo"
                />
              </div>
              <div className="tx-wordmark text-lg sm:text-xl">TuneX</div>
              <div className="tx-submark mt-1 text-[0.65rem]">
                {theme === "admin-register" ? "Control Room" : "Studio Access"}
              </div>
            </div>

            {/* Back Button */}
            {backHref && (
              <div className="mb-6 flex justify-start">
                <Link
                  href={backHref}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border bg-black/50 px-4 py-2 text-sm font-medium backdrop-blur-xl transition hover:text-tx-hover"
                  style={{
                    borderColor: `${themeConfig.primaryAccent}25`,
                    color: themeConfig.textSecondary,
                  }}
                >
                  <ArrowLeft className="size-4" />
                  <span className="hidden sm:inline">{backLabel}</span>
                </Link>
              </div>
            )}

            {/* Titles */}
            {title && (
              <div className="mb-2 text-center">
                <h1 className="tx-fade-up text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-white via-purple-100 to-white bg-clip-text text-transparent">
                  {title}
                </h1>
              </div>
            )}
            {subtitle && (
              <p
                className="tx-fade-up tx-fade-up--2 mb-6 text-center text-sm font-light leading-relaxed"
                style={{ color: themeConfig.textSecondary }}
              >
                {subtitle}
              </p>
            )}

            {/* Child content / Form */}
            <div className="tx-fade-up tx-fade-up--3">
              {children}
            </div>

            <div className="mt-8 border-t border-white/5 pt-4 text-center">
              <p className="text-[11px] text-slate-500 font-sans">
                TuneX made by WorldX &bull; Powered by WorldX Team
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
