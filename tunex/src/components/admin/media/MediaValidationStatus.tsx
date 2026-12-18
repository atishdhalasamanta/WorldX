"use client";

import { CheckCircle2, Loader2, AlertCircle, Circle } from "lucide-react";
import { ValidationState } from "./MediaSourceSelector";

export interface MediaValidationStatusProps {
  state: ValidationState;
  message?: string;
  className?: string;
}

export function MediaValidationStatus({ state, message, className = "" }: MediaValidationStatusProps) {
  const config = {
    idle: { icon: Circle, color: "text-violet-300/50", label: "" },
    checking: { icon: Loader2, color: "text-amber-400", label: message || "Checking..." },
    ready: { icon: CheckCircle2, color: "text-emerald-400", label: message || "Ready" },
    error: { icon: AlertCircle, color: "text-red-400", label: message || "Error" },
  }[state];

  if (state === "idle") return null;

  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${config.color} ${className}`}>
      <Icon className={`size-3.5 ${state === "checking" ? "animate-spin" : ""}`} />
      {config.label}
    </span>
  );
}
