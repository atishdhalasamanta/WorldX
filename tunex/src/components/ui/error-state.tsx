"use client";

import * as React from "react";
import { AlertCircle, RefreshCw, Home, WifiOff } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface ErrorStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  code?: string | number;
  onRetry?: () => void;
  retryLabel?: string;
  showHomeLink?: boolean;
  isNetworkError?: boolean;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  description = "An unexpected error occurred while processing your request. Please try again.",
  code,
  onRetry,
  retryLabel = "Try Again",
  showHomeLink = true,
  isNetworkError = false,
  className,
  ...props
}: ErrorStateProps) {
  const [retrying, setRetrying] = React.useState(false);

  const handleRetry = async () => {
    if (!onRetry) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  const Icon = isNetworkError ? WifiOff : AlertCircle;

  return (
    <div
      role="alert"
      className={cn(
        "flex min-h-[16rem] w-full flex-col items-center justify-center rounded-2xl border border-rose-500/25 bg-[#111A32]/90 p-8 text-center shadow-[0_8px_32px_rgba(244,63,94,0.12)] backdrop-blur-xl animate-in fade-in-50",
        className
      )}
      {...props}
    >
      <div className="relative mb-4 flex size-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400 shadow-[0_0_24px_rgba(244,63,94,0.3)]">
        <Icon className="size-7" />
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-rose-600/20 via-transparent to-transparent pointer-events-none" />
      </div>

      {code && (
        <span className="mb-2 font-mono text-[11px] font-bold tracking-wider text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-md uppercase">
          Error {code}
        </span>
      )}

      <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#f8fafc]">
        {title}
      </h3>

      {description && (
        <p className="mt-1.5 max-w-md text-xs sm:text-sm text-[#c4b5fd]/80 leading-relaxed font-sans">
          {description}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <Button
            onClick={handleRetry}
            disabled={retrying}
            className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs shadow-[0_0_15px_rgba(244,63,94,0.4)] transition-all cursor-pointer"
          >
            <RefreshCw className={cn("size-3.5 mr-1.5", retrying && "animate-spin")} />
            {retrying ? "Retrying..." : retryLabel}
          </Button>
        )}

        {showHomeLink && (
          <Link href="/">
            <Button
              variant="outline"
              className="h-9 px-4 rounded-xl border-violet-500/25 bg-white/[0.03] text-[#c4b5fd] hover:text-[#f8fafc] hover:bg-violet-500/15 font-medium text-xs transition-all"
            >
              <Home className="size-3.5 mr-1.5 text-cyan-400" />
              Return Home
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}

export interface InlineErrorProps {
  message?: string | null;
  className?: string;
  onDismiss?: () => void;
}

export function InlineError({ message, className, onDismiss }: InlineErrorProps) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={cn(
        "flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300 backdrop-blur-md shadow-[0_0_12px_rgba(244,63,94,0.15)]",
        className
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        <AlertCircle className="size-4 shrink-0 text-rose-400" />
        <span className="truncate">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-rose-400 hover:text-rose-200 transition-colors ml-2 cursor-pointer"
          aria-label="Dismiss error"
        >
          ✕
        </button>
      )}
    </div>
  );
}
