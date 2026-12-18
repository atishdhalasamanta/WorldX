"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { AuthTheme, authThemes } from "./auth-themes";
import "./AuthRecoveryInput.css";

interface BaseProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  icon?: React.ReactNode;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
  error?: string;
  theme: AuthTheme;
}

/**
 * Themed floating-label input with page-specific accent colors
 * - Persistent labels
 * - Dark themed input surfaces
 * - Animated focus borders
 * - Clear validation feedback
 * - Accessible error messages
 * - Appropriate autocomplete attributes
 * - Keyboard navigation
 */
function FieldShell({
  id,
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  inputMode,
  icon,
  disabled,
  placeholder,
  maxLength,
  error,
  theme,
  children,
}: BaseProps & { children?: React.ReactNode }) {
  const themeConfig = authThemes[theme];

  return (
    <div className="auth-recovery-field">
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder ?? " "}
        disabled={disabled}
        maxLength={maxLength}
        className="auth-recovery-field__control peer"
        style={
          {
            "--border-color": themeConfig.borderColor,
            "--primary-accent": themeConfig.primaryAccent,
            "--secondary-accent": themeConfig.secondaryAccent,
            "--icon-color": themeConfig.iconColor,
          } as React.CSSProperties
        }
      />
      <span className="auth-recovery-field__bg" aria-hidden />
      <label htmlFor={id} className="auth-recovery-field__label">
        {label}
      </label>
      {icon && (
        <span className="auth-recovery-field__icon" aria-hidden>
          {icon}
        </span>
      )}
      {children}
      {error && (
        <p className="auth-recovery-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function AuthRecoveryInput(props: BaseProps) {
  return <FieldShell {...props} />;
}

export function AuthRecoveryPasswordField({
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
        className="auth-recovery-field__toggle"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </FieldShell>
  );
}
