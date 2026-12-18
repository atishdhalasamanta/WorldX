"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle, Shield } from "lucide-react";
import { AuthTheme, authThemes } from "./auth-themes";

interface VerificationStatusProps {
  type: "success" | "error" | "info";
  message: string;
  subMessage?: string;
  theme: AuthTheme;
  icon?: React.ReactNode;
}

/**
 * Themed status message component for displaying success, error, or info states
 * - Theme-specific background and text colors
 * - Appropriate icons for each state
 * - Clear, accessible messaging
 */
export function VerificationStatus({
  type,
  message,
  subMessage,
  theme,
  icon,
}: VerificationStatusProps) {
  const themeConfig = authThemes[theme];

  const defaultIcon = type === "success" ? <CheckCircle2 className="size-8" /> :
                     type === "error" ? <AlertCircle className="size-8" /> :
                     <Shield className="size-8" />;

  const bgColor = type === "success" ? themeConfig.successBg :
                  type === "error" ? themeConfig.errorBg :
                  `${themeConfig.primaryAccent}15`;

  const textColor = type === "success" ? themeConfig.successText :
                   type === "error" ? themeConfig.errorText :
                   themeConfig.textSecondary;

  return (
    <div
      className="flex flex-col items-center gap-3 text-center"
      style={{
        backgroundColor: bgColor,
        borderRadius: "1rem",
        padding: "1.5rem",
        width: "100%",
      }}
    >
      <div
        className="flex size-14 items-center justify-center rounded-full"
        style={{
          backgroundColor: `${themeConfig.primaryAccent}20`,
        }}
      >
        <span style={{ color: textColor }}>{icon || defaultIcon}</span>
      </div>
      <p className="text-sm" style={{ color: themeConfig.textSecondary }}>
        {message}
      </p>
      {subMessage && (
        <p className="text-xs" style={{ color: themeConfig.textMuted }}>
          {subMessage}
        </p>
      )}
    </div>
  );
}
