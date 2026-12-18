"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { AuthTheme, authThemes } from "./auth-themes";

interface BaseProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  placeholder?: string;
  theme?: AuthTheme | "admin";
}

/**
 * Music-Themed Floating Field
 * - Animated frequency-inspired glow on focus
 * - Gradient icon tint & smooth label transitions
 * - Fully accessible keyboard navigation
 */
function FieldShell({
  id,
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  icon,
  disabled,
  placeholder,
  theme = "admin-login",
  children,
}: BaseProps & { children?: React.ReactNode }) {
  const resolvedTheme: AuthTheme =
    theme === "admin" ? "admin-login" : (theme as AuthTheme);
  const themeConfig = authThemes[resolvedTheme] || authThemes["admin-login"];

  return (
    <div
      className="tx-field"
      style={
        {
          "--primary-accent": themeConfig.primaryAccent,
          "--secondary-accent": themeConfig.secondaryAccent,
          "--border-color": themeConfig.borderColor,
          "--icon-color": themeConfig.iconColor,
          "--glow-color": themeConfig.glowColor,
        } as React.CSSProperties
      }
    >
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder ?? " "}
        disabled={disabled}
        className="tx-field__control peer"
      />
      <span className="tx-field__bg" aria-hidden />
      <label htmlFor={id} className="tx-field__label">
        {label}
      </label>
      {icon && (
        <span className="tx-field__icon" aria-hidden>
          {icon}
        </span>
      )}
      {children}
    </div>
  );
}

export function FloatingField(props: BaseProps) {
  return <FieldShell {...props} />;
}

export function FloatingPasswordField({
  show,
  onToggle,
  ...props
}: BaseProps & { show: boolean; onToggle: () => void }) {
  return (
    <FieldShell {...props} type={show ? "text" : "password"}>
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="tx-field__toggle"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </FieldShell>
  );
}
