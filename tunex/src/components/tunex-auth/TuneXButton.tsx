"use client";

import * as React from "react";
import { AuthTheme, authThemes } from "./auth-themes";

interface TuneXButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  theme?: AuthTheme | "admin";
}

/**
 * Music-Themed Primary Button
 * - Animated gradient tailored to the flow's theme
 * - Smooth mini-equalizer loading indicator
 * - Internal waveform light sweep
 * - Soft neon illumination and gentle press animation
 */
export const TuneXButton = React.forwardRef<
  HTMLButtonElement,
  TuneXButtonProps
>(({ loading, theme = "admin-login", children, className, disabled, ...props }, ref) => {
  const resolvedTheme: AuthTheme =
    theme === "admin" ? "admin-login" : (theme as AuthTheme);
  const themeConfig = authThemes[resolvedTheme] || authThemes["admin-login"];

  return (
    <button
      ref={ref}
      className={`tx-btn ${className ?? ""}`}
      disabled={disabled || loading}
      style={
        {
          "--button-gradient": themeConfig.buttonGradient,
          "--primary-accent": themeConfig.primaryAccent,
          "--secondary-accent": themeConfig.secondaryAccent,
          "--glow-color": themeConfig.glowColor,
          "--hover-shadow": themeConfig.buttonHoverShadow,
        } as React.CSSProperties
      }
      {...props}
    >
      {loading ? (
        <span className="inline-flex items-end gap-1 h-4 mr-2" aria-hidden="true">
          <span className="w-1 bg-current rounded-full h-full animate-[emblemEq_0.8s_ease-in-out_infinite]" />
          <span className="w-1 bg-current rounded-full h-3/5 animate-[emblemEq_0.8s_ease-in-out_0.2s_infinite]" />
          <span className="w-1 bg-current rounded-full h-4/5 animate-[emblemEq_0.8s_ease-in-out_0.4s_infinite]" />
          <span className="w-1 bg-current rounded-full h-2/5 animate-[emblemEq_0.8s_ease-in-out_0.15s_infinite]" />
        </span>
      ) : null}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      <span className="tx-btn__shine" aria-hidden />
    </button>
  );
});

TuneXButton.displayName = "TuneXButton";
