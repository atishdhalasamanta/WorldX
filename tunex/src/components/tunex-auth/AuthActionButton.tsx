"use client";

import * as React from "react";
import { AuthTheme, authThemes } from "./auth-themes";
import "./AuthActionButton.css";

interface AuthActionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  theme: AuthTheme;
  variant?: "primary" | "secondary";
}

/**
 * Music-Themed Button with Micro-Interactions
 * - Animated gradients tailored to each page's theme
 * - Waveform light sweep and subtle internal audio movement
 * - Soft neon illumination on hover
 * - Gentle press feedback on click
 * - Loading indicator styled as a smooth mini-equalizer
 * - Accessible focus rings & disabled handling
 */
export const AuthActionButton = React.forwardRef<
  HTMLButtonElement,
  AuthActionButtonProps
>(({ loading, theme, variant = "primary", className, disabled, children, ...props }, ref) => {
  const themeConfig = authThemes[theme] || authThemes["user-login"];

  return (
    <button
      ref={ref}
      className={`auth-action-button auth-action-button--${variant} ${className ?? ""}`}
      disabled={disabled || loading}
      style={
        {
          "--primary-accent": themeConfig.primaryAccent,
          "--secondary-accent": themeConfig.secondaryAccent,
          "--tertiary-accent": themeConfig.tertiaryAccent,
          "--button-gradient": themeConfig.buttonGradient,
          "--glow-color": themeConfig.glowColor,
          "--hover-shadow": themeConfig.buttonHoverShadow,
          "--border-color": themeConfig.borderColor,
        } as React.CSSProperties
      }
      {...props}
    >
      {/* Waveform-inspired internal sweep light */}
      <span className="auth-action-button__waveform-sweep" aria-hidden="true" />

      {/* Button content or Smooth Mini-Equalizer Loading state */}
      {loading ? (
        <span className="auth-action-button__eq-loader" aria-label="Loading...">
          <span className="eq-dot eq-dot--1" />
          <span className="eq-dot eq-dot--2" />
          <span className="eq-dot eq-dot--3" />
          <span className="eq-dot eq-dot--4" />
        </span>
      ) : (
        <span className="auth-action-button__text">{children}</span>
      )}
    </button>
  );
});

AuthActionButton.displayName = "AuthActionButton";
