"use client";

import { type ReactNode } from "react";

export type MediaSource = "upload" | "url";

export type ValidationState = "idle" | "checking" | "ready" | "error";

export interface MediaSourceSelectorProps {
  label: string;
  source: MediaSource;
  onSourceChange: (source: MediaSource) => void;
  children: ReactNode;
  required?: boolean;
  className?: string;
}

export function MediaSourceSelector({
  label,
  source,
  onSourceChange,
  children,
  required = false,
  className = "",
}: MediaSourceSelectorProps) {
  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-violet-200/90">{label}</span>
        {required && <span className="text-xs text-cyan-400">*</span>}
        <div className="ml-auto flex rounded-lg border border-violet-500/20 bg-violet-950/40 p-0.5">
          <button
            type="button"
            onClick={() => onSourceChange("upload")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              source === "upload"
                ? "bg-gradient-to-r from-cyan-500 to-violet-600 text-tx-primary shadow-sm"
                : "text-violet-300/70 hover:text-tx-hover"
            }`}
          >
            Upload
          </button>
          <button
            type="button"
            onClick={() => onSourceChange("url")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              source === "url"
                ? "bg-gradient-to-r from-cyan-500 to-violet-600 text-tx-primary shadow-sm"
                : "text-violet-300/70 hover:text-tx-hover"
            }`}
          >
            URL
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
