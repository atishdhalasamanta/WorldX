"use client";

import * as React from "react";
import { AuthTheme, authThemes } from "./auth-themes";
import "./FuturisticAuthCard.css";

interface FuturisticAuthCardProps {
  theme: AuthTheme;
  children: React.ReactNode;
  className?: string;
  showEqualizerEmblem?: boolean;
}

/**
 * Music-Inspired Futuristic Authentication Card
 * Designed like a premium TuneX high-fidelity player interface:
 * - Glassmorphism with a deep, translucent background
 * - Subtle animated equalizer sound-wave emblem near the top
 * - Animated gradient borders with slow, smooth color movement
 * - Layered shadows that resemble soft audio-reactive illumination
 * - Small decorative waveform accents on card edges (non-interfering)
 * - Clean typography and balanced form control spacing
 */
export function FuturisticAuthCard({
  theme,
  children,
  className = "",
  showEqualizerEmblem = true,
}: FuturisticAuthCardProps) {
  const themeConfig = authThemes[theme] || authThemes["user-login"];

  return (
    <div
      className={`futuristic-card ${className}`}
      style={
        {
          "--border-color": themeConfig.borderColor,
          "--glow-color": themeConfig.glowColor,
          "--primary-accent": themeConfig.primaryAccent,
          "--secondary-accent": themeConfig.secondaryAccent,
          "--tertiary-accent": themeConfig.tertiaryAccent,
          "--animation-speed": themeConfig.animationSpeed,
        } as React.CSSProperties
      }
    >
      {/* Animated gradient border */}
      <div className="futuristic-card__border" aria-hidden="true" />

      {/* Decorative top waveform edge accents */}
      <div className="futuristic-card__waveform-track" aria-hidden="true">
        <svg
          viewBox="0 0 160 12"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="futuristic-card__waveform-svg"
        >
          <path
            d="M2 6 Q 20 1, 40 6 T 80 6 T 120 6 T 158 6"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            className="text-[var(--primary-accent)] opacity-40"
          />
          <path
            d="M10 6 Q 30 11, 50 6 T 90 6 T 130 6 T 150 6"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="2 3"
            strokeLinecap="round"
            className="text-[var(--secondary-accent)] opacity-35"
          />
        </svg>
      </div>

      {/* Subtle animated mini-equalizer emblem */}
      {showEqualizerEmblem && (
        <div className="futuristic-card__equalizer-emblem" aria-hidden="true">
          <span className="eq-bar eq-bar--1" />
          <span className="eq-bar eq-bar--2" />
          <span className="eq-bar eq-bar--3" />
          <span className="eq-bar eq-bar--4" />
          <span className="eq-bar eq-bar--5" />
        </div>
      )}

      {/* Main card content */}
      <div className="futuristic-card__content">{children}</div>
    </div>
  );
}
