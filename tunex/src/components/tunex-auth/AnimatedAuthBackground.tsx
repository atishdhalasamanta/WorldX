"use client";

import * as React from "react";
import { AuthTheme, authThemes } from "./auth-themes";
import "./AnimatedAuthBackground.css";

interface AnimatedAuthBackgroundProps {
  theme: AuthTheme;
}

/**
 * Music-Inspired Futuristic Authentication Background
 * - Flowing audio waveforms with smooth vector drift
 * - Subtle sound-wave rings radiating through the ambient space
 * - Equalizer spectrum bars oscillating rhythmically
 * - Animated frequency lines & rhythmic light trails
 * - Floating neon particles synchronized with gentle animation cycles
 * - Layered gradients inspired by next-generation music players
 * - Subtle album-art & vinyl-inspired geometric vector accents (no external images)
 * - Distinct, unmistakable visual identity for each of the 7 auth flows
 */
export function AnimatedAuthBackground({ theme }: AnimatedAuthBackgroundProps) {
  const themeConfig = authThemes[theme] || authThemes["user-login"];

  // Deterministic particle set so SSR and client markup match perfectly
  const particles = React.useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const seed = (i * 9301 + 49297) % 233280;
        const rnd = seed / 233280;
        return {
          left: `${(rnd * 100).toFixed(2)}%`,
          size: `${(2 + rnd * 3.5).toFixed(1)}px`,
          duration: `${(8 + rnd * 10).toFixed(1)}s`,
          delay: `${(rnd * 12).toFixed(1)}s`,
        };
      }),
    []
  );

  // Equalizer spectrum bar heights (deterministic)
  const eqBars = React.useMemo(
    () => [
      { height: 42, delay: "0s", duration: "1.4s" },
      { height: 68, delay: "0.2s", duration: "1.1s" },
      { height: 85, delay: "0.45s", duration: "1.6s" },
      { height: 54, delay: "0.15s", duration: "1.3s" },
      { height: 92, delay: "0.6s", duration: "1.5s" },
      { height: 60, delay: "0.3s", duration: "1.2s" },
      { height: 78, delay: "0.75s", duration: "1.7s" },
      { height: 48, delay: "0.1s", duration: "1.4s" },
      { height: 88, delay: "0.5s", duration: "1.3s" },
      { height: 65, delay: "0.35s", duration: "1.6s" },
      { height: 95, delay: "0.7s", duration: "1.2s" },
      { height: 52, delay: "0.25s", duration: "1.5s" },
      { height: 74, delay: "0.4s", duration: "1.4s" },
      { height: 40, delay: "0.05s", duration: "1.1s" },
      { height: 82, delay: "0.65s", duration: "1.7s" },
      { height: 58, delay: "0.2s", duration: "1.3s" },
    ],
    []
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      style={{ backgroundColor: themeConfig.bgBase }}
    >
      {/* 1. Base Layered Music Player Gradients */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 90% 60% at 20% 0%, ${themeConfig.bgGradient1}, transparent 60%),
            radial-gradient(ellipse 80% 60% at 80% 100%, ${themeConfig.bgGradient2}, transparent 65%),
            radial-gradient(circle at 50% 50%, ${themeConfig.bgGradient3}, transparent 70%),
            linear-gradient(180deg, ${themeConfig.bgBase} 0%, #000000 100%)
          `,
        }}
      />

      {/* 2. Animated Conic Gradient Drift Overlay */}
      <div
        className="absolute inset-[-30%]"
        style={{
          background: `conic-gradient(
            from 160deg at 50% 40%,
            transparent 0deg,
            ${themeConfig.bgGradient1} 55deg,
            ${themeConfig.bgGradient2} 140deg,
            ${themeConfig.bgGradient3} 210deg,
            ${themeConfig.bgGradient1} 300deg,
            transparent 360deg
          )`,
          filter: "blur(75px) saturate(160%)",
          animation: `bgDrift ${themeConfig.animationSpeed} ease-in-out infinite alternate`,
          opacity: 0.85,
        }}
      />

      {/* 3. Floating Glow Orbs (Soft Audio-Reactive Illumination) */}
      <div
        className="absolute rounded-full blur-[80px] opacity-45 mix-blend-screen"
        style={{
          width: "48vmax",
          height: "48vmax",
          left: "-14vmax",
          top: "-12vmax",
          background: `radial-gradient(circle, ${themeConfig.primaryAccent}, transparent 65%)`,
          animation: `float ${themeConfig.animationSpeed} ease-in-out infinite alternate`,
        }}
      />
      <div
        className="absolute rounded-full blur-[80px] opacity-40 mix-blend-screen"
        style={{
          width: "44vmax",
          height: "44vmax",
          right: "-16vmax",
          top: "6vmax",
          background: `radial-gradient(circle, ${themeConfig.secondaryAccent}, transparent 65%)`,
          animation: `float ${themeConfig.animationSpeed} ease-in-out infinite alternate`,
          animationDelay: "-5s",
        }}
      />
      <div
        className="absolute rounded-full blur-[70px] opacity-30 mix-blend-screen"
        style={{
          width: "38vmax",
          height: "38vmax",
          left: "22vmax",
          bottom: "-15vmax",
          background: `radial-gradient(circle, ${themeConfig.tertiaryAccent}, transparent 65%)`,
          animation: `float ${themeConfig.animationSpeed} ease-in-out infinite alternate`,
          animationDelay: "-9s",
        }}
      />

      {/* 4. Subtle Sound-Wave Rings (Radiating Acoustic Transducer Waves) */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-25">
        <div
          className="rounded-full border"
          style={{
            width: "55vmax",
            height: "55vmax",
            borderColor: themeConfig.primaryAccent,
            animation: "soundWaveRings 10s cubic-bezier(0.1, 0.7, 0.1, 1) infinite",
            animationDelay: "0s",
          }}
        />
        <div
          className="absolute inset-0 rounded-full border"
          style={{
            borderColor: themeConfig.secondaryAccent,
            animation: "soundWaveRings 10s cubic-bezier(0.1, 0.7, 0.1, 1) infinite",
            animationDelay: "3.3s",
          }}
        />
        <div
          className="absolute inset-0 rounded-full border"
          style={{
            borderColor: themeConfig.primaryAccent,
            animation: "soundWaveRings 10s cubic-bezier(0.1, 0.7, 0.1, 1) infinite",
            animationDelay: "6.6s",
          }}
        />
      </div>

      {/* 5. Flowing Audio Waveforms (Smooth SVG sine visualizer) */}
      <svg
        className="absolute inset-x-0 bottom-0 w-full h-[45vh] opacity-35"
        viewBox="0 0 1440 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`grad-primary-${theme}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={themeConfig.primaryAccent} stopOpacity="0.1" />
            <stop offset="35%" stopColor={themeConfig.primaryAccent} stopOpacity="0.85" />
            <stop offset="70%" stopColor={themeConfig.secondaryAccent} stopOpacity="0.9" />
            <stop offset="100%" stopColor={themeConfig.tertiaryAccent} stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id={`grad-secondary-${theme}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={themeConfig.secondaryAccent} stopOpacity="0.05" />
            <stop offset="40%" stopColor={themeConfig.secondaryAccent} stopOpacity="0.75" />
            <stop offset="80%" stopColor={themeConfig.primaryAccent} stopOpacity="0.7" />
            <stop offset="100%" stopColor={themeConfig.secondaryAccent} stopOpacity="0.05" />
          </linearGradient>
          <filter id={`glow-${theme}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Primary Flowing Waveform */}
        <path
          d="M0 260 C 240 160, 480 340, 720 230 C 960 120, 1200 300, 1440 210"
          stroke={`url(#grad-primary-${theme})`}
          strokeWidth="2.5"
          filter={`url(#glow-${theme})`}
          fill="none"
          style={{
            animation: "waveFlowPrimary 13s ease-in-out infinite alternate",
            transformOrigin: "50% 50%",
          }}
        />

        {/* Secondary Harmonizing Waveform */}
        <path
          d="M0 210 C 200 310, 500 130, 740 260 C 980 390, 1240 170, 1440 270"
          stroke={`url(#grad-secondary-${theme})`}
          strokeWidth="1.8"
          strokeDasharray="6 4"
          filter={`url(#glow-${theme})`}
          fill="none"
          style={{
            animation: "waveFlowSecondary 16s ease-in-out infinite alternate",
            transformOrigin: "50% 50%",
          }}
        />

        {/* Third subtle baseline frequency wave */}
        <path
          d="M0 320 C 320 260, 640 370, 960 300 C 1200 240, 1360 320, 1440 290"
          stroke={themeConfig.primaryAccent}
          strokeWidth="1"
          strokeOpacity="0.3"
          fill="none"
        />
      </svg>

      {/* 6. Subtle Vinyl / Album-Art Geometric Motifs (Pure CSS & SVG, no external images) */}
      <div
        className="absolute -right-32 -top-32 w-[600px] h-[600px] pointer-events-none opacity-[0.045]"
        style={{ animation: "vinylGrooveRotate 90s linear infinite" }}
      >
        <svg viewBox="0 0 600 600" width="100%" height="100%">
          <circle cx="300" cy="300" r="280" stroke={themeConfig.primaryAccent} strokeWidth="1" fill="none" />
          <circle cx="300" cy="300" r="240" stroke={themeConfig.secondaryAccent} strokeWidth="1" strokeDasharray="8 6" fill="none" />
          <circle cx="300" cy="300" r="200" stroke={themeConfig.primaryAccent} strokeWidth="1" fill="none" />
          <circle cx="300" cy="300" r="160" stroke={themeConfig.secondaryAccent} strokeWidth="1" strokeDasharray="4 8" fill="none" />
          <circle cx="300" cy="300" r="120" stroke={themeConfig.primaryAccent} strokeWidth="1" fill="none" />
          <circle cx="300" cy="300" r="80" stroke={themeConfig.secondaryAccent} strokeWidth="1.5" fill="none" />
          <circle cx="300" cy="300" r="30" stroke={themeConfig.primaryAccent} strokeWidth="2" fill="none" />
        </svg>
      </div>

      {/* 7. Theme-Specific Visualizer Patterns */}
      {theme === "user-login" && (
        // Midnight Blue + Electric Cyan + Neon Violet: Frequency sweep lines
        <div className="absolute inset-0 opacity-[0.06]">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `
                linear-gradient(to right, ${themeConfig.primaryAccent} 1px, transparent 1px),
                linear-gradient(to bottom, ${themeConfig.secondaryAccent} 1px, transparent 1px)
              `,
              backgroundSize: "80px 80px",
            }}
          />
        </div>
      )}

      {theme === "user-signup" && (
        // Deep Indigo + Luminous Aqua: Radial sound dispersion nodes
        <div className="absolute inset-0 opacity-[0.06]">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `
                radial-gradient(circle at 20% 30%, ${themeConfig.primaryAccent} 2px, transparent 2px),
                radial-gradient(circle at 80% 70%, ${themeConfig.secondaryAccent} 2px, transparent 2px)
              `,
              backgroundSize: "60px 60px",
            }}
          />
        </div>
      )}

      {theme === "admin-login" && (
        // Dark Violet + Electric Purple + Magenta: Studio console frequency matrix
        <div className="absolute inset-0 opacity-[0.07]">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `
                linear-gradient(90deg, ${themeConfig.primaryAccent} 1px, transparent 1px),
                linear-gradient(0deg, ${themeConfig.secondaryAccent} 1px, transparent 1px)
              `,
              backgroundSize: "44px 44px",
            }}
          />
        </div>
      )}

      {theme === "admin-register" && (
        // Deep Plum + Neon Magenta + Ultraviolet: Diagonal acoustic wave guides
        <div className="absolute inset-0 opacity-[0.06]">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `
                repeating-linear-gradient(45deg, ${themeConfig.primaryAccent} 0, ${themeConfig.primaryAccent} 1px, transparent 0, transparent 40px)
              `,
            }}
          />
        </div>
      )}

      {theme === "secret-code" && (
        // Midnight Purple + Animated Violet/Magenta Waveforms
        <div className="absolute inset-0 opacity-[0.07]">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `
                radial-gradient(circle at 50% 50%, ${themeConfig.primaryAccent} 2px, transparent 2px),
                linear-gradient(90deg, ${themeConfig.secondaryAccent} 1px, transparent 1px)
              `,
              backgroundSize: "50px 50px",
            }}
          />
        </div>
      )}

      {theme === "forgot-password" && (
        // Deep Ocean Blue + Cyan Frequency Lines + Blue Lighting
        <div className="absolute inset-0 opacity-[0.08]">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `
                linear-gradient(180deg, ${themeConfig.primaryAccent} 1px, transparent 1px)
              `,
              backgroundSize: "100% 32px",
            }}
          />
          {/* Cyan frequency scan trail */}
          <div
            className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-cyan-400/10 to-transparent"
            style={{ animation: "freqLineSweep 8s ease-in-out infinite" }}
          />
        </div>
      )}

      {theme === "forgot-secret-code" && (
        // Deep Emerald + Teal Waveforms + Green Ambient Lighting
        <div className="absolute inset-0 opacity-[0.07]">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `
                radial-gradient(circle at 30% 40%, ${themeConfig.primaryAccent} 1.5px, transparent 1.5px),
                radial-gradient(circle at 70% 60%, ${themeConfig.secondaryAccent} 1.5px, transparent 1.5px)
              `,
              backgroundSize: "52px 52px",
            }}
          />
        </div>
      )}

      {/* 8. Ambient Equalizer Spectrum Bars (Bottom Visualizer) */}
      <div className="absolute bottom-0 inset-x-0 flex items-end justify-center gap-2 px-6 pb-2 opacity-20 pointer-events-none">
        {eqBars.map((bar, index) => (
          <div
            key={index}
            className="w-1.5 rounded-t-full"
            style={{
              height: `${bar.height}px`,
              background: `linear-gradient(to top, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})`,
              transformOrigin: "bottom",
              animation: `bgEqualizerBar ${bar.duration} ease-in-out infinite alternate`,
              animationDelay: bar.delay,
            }}
          />
        ))}
      </div>

      {/* 9. Floating Neon Particles Field (Synchronized Acoustic Dust) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {particles.map((p, i) => (
          <span
            key={i}
            className="absolute bottom-[-10px] rounded-full"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              background: `linear-gradient(180deg, ${themeConfig.primaryAccent}, ${themeConfig.secondaryAccent})`,
              boxShadow: `0 0 10px ${themeConfig.primaryAccent}90`,
              opacity: 0,
              animation: `rise ${p.duration} linear infinite`,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* 10. Film-Grain Noise Overlay for Tactile Depth */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.04]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}
