"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldCheck, RefreshCw, WifiOff, AlertTriangle, Home, Lock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

export interface SessionVerificationIndicatorProps {
  label?: string;
  sublabel?: string;
  compact?: boolean;
  className?: string;
}

export function SessionVerificationIndicator({
  label = "Verifying TuneX Session",
  sublabel = "Synchronizing encrypted credentials...",
  compact = false,
  className,
}: SessionVerificationIndicatorProps) {
  if (compact) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "inline-flex items-center gap-2.5 rounded-full border border-[#263451] bg-[#111A32]/90 px-3.5 py-1.5 backdrop-blur-xl shadow-[0_0_24px_rgba(6,182,212,0.16)]",
          className
        )}
      >
        <span className="relative flex size-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#06B6D4] opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-[#06B6D4]" />
        </span>
        <span className="text-xs font-medium tracking-wide text-[#F8FAFC]">{label}</span>
        <Badge
          variant="outline"
          className="border-[#6366F1]/40 bg-[#6366F1]/15 text-[#c4b5fd] text-[10px] font-mono px-1.5 py-0"
        >
          SYNC
        </Badge>
      </div>
    );
  }

  return (
    <Card
      role="status"
      aria-live="polite"
      className={cn(
        "relative overflow-hidden border-[#263451] bg-[#111A32]/85 backdrop-blur-2xl shadow-[0_18px_50px_rgba(0,0,0,0.5)]",
        className
      )}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#06B6D4]/70 to-transparent"
        aria-hidden="true"
      />
      <CardContent className="flex items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative grid size-11 shrink-0 place-items-center rounded-2xl border border-[#06B6D4]/30 bg-gradient-to-br from-[#6366F1]/25 to-[#06B6D4]/20 text-[#06B6D4] shadow-[0_0_24px_rgba(6,182,212,0.22)]">
            <ShieldCheck className="size-5 animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-semibold text-[#F8FAFC] truncate">{label}</p>
              <Badge
                variant="outline"
                className="border-[#06B6D4]/35 bg-[#06B6D4]/10 text-[#06B6D4] text-[10px] font-mono"
              >
                SECURE
              </Badge>
            </div>
            <p className="text-xs text-[#8291AA] truncate mt-0.5">{sublabel}</p>
          </div>
        </div>

        {/* Futuristic audio equalizer pulse */}
        <div className="hidden sm:flex items-end gap-1 h-5 shrink-0" aria-hidden="true">
          <span className="w-1 h-3 rounded-full bg-[#06B6D4] animate-[bgEqualizerBar_0.9s_ease-in-out_infinite]" />
          <span className="w-1 h-5 rounded-full bg-[#6366F1] animate-[bgEqualizerBar_0.9s_ease-in-out_0.2s_infinite]" />
          <span className="w-1 h-4 rounded-full bg-[#22d3ee] animate-[bgEqualizerBar_0.9s_ease-in-out_0.4s_infinite]" />
          <span className="w-1 h-2.5 rounded-full bg-[#818cf8] animate-[bgEqualizerBar_0.9s_ease-in-out_0.15s_infinite]" />
        </div>
      </CardContent>
    </Card>
  );
}

export interface AuthLoadingSkeletonProps {
  title?: string;
  subtitle?: string;
  fullscreen?: boolean;
  className?: string;
}

export function AuthLoadingSkeleton({
  title = "Verifying TuneX Session",
  subtitle = "Restoring your workspace and audio preferences...",
  fullscreen = false,
  className,
}: AuthLoadingSkeletonProps) {
  return (
    <div
      className={cn(
        "relative w-full bg-[#080B16] text-[#F8FAFC]",
        fullscreen ? "min-h-dvh flex items-center justify-center px-4 py-10" : "px-4 sm:px-6 lg:px-8 py-8",
        className
      )}
    >
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 left-1/4 size-96 rounded-full bg-[#6366F1]/10 blur-[140px]" />
        <div className="absolute bottom-0 right-1/4 size-96 rounded-full bg-[#06B6D4]/10 blur-[140px]" />
      </div>

      <div className={cn("relative z-10 mx-auto w-full space-y-6", fullscreen ? "max-w-lg" : "max-w-6xl")}>
        <SessionVerificationIndicator label={title} sublabel={subtitle} />

        {!fullscreen && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card
                  key={i}
                  className="border-[#263451]/70 bg-[#111A32]/60 backdrop-blur-xl"
                >
                  <CardContent className="p-4 space-y-3">
                    <Skeleton className="h-4 w-24 rounded-md bg-[#6366F1]/15" />
                    <Skeleton className="h-7 w-20 rounded-lg bg-[#06B6D4]/15" />
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card
                  key={i}
                  className="border-[#263451]/70 bg-[#111A32]/50 backdrop-blur-xl"
                >
                  <CardContent className="p-3 space-y-3">
                    <Skeleton className="aspect-square w-full rounded-xl bg-gradient-to-br from-[#6366F1]/15 to-[#06B6D4]/15" />
                    <Skeleton className="h-4 w-3/4 rounded-md bg-[#06B6D4]/15" />
                    <Skeleton className="h-3 w-1/2 rounded-md bg-[#6366F1]/15" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export interface AuthSessionErrorStateProps {
  title?: string;
  description?: string;
  isOffline?: boolean;
  retrying?: boolean;
  onRetry?: () => void;
  loginHref?: string;
  homeHref?: string;
  className?: string;
}

export function AuthSessionErrorState({
  title = "Session Verification Interrupted",
  description = "A temporary network or server issue interrupted verification. Your session has been preserved — retry to continue.",
  isOffline = false,
  retrying = false,
  onRetry,
  loginHref,
  homeHref = "/",
  className,
}: AuthSessionErrorStateProps) {
  const Icon = isOffline ? WifiOff : AlertTriangle;

  return (
    <div className={cn("flex min-h-[60vh] w-full items-center justify-center px-4 py-12", className)}>
      <Card className="relative w-full max-w-md overflow-hidden border-[#263451] bg-[#111A32]/90 backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-[#6366F1] via-[#06B6D4] to-[#6366F1]"
          aria-hidden="true"
        />
        <CardHeader className="text-center pb-3">
          <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl border border-[#06B6D4]/30 bg-gradient-to-br from-[#6366F1]/20 to-[#06B6D4]/20 text-[#06B6D4] shadow-[0_0_24px_rgba(6,182,212,0.2)]">
            <Icon className="size-7" />
          </div>
          <CardTitle className="font-display text-xl text-[#F8FAFC]">{title}</CardTitle>
          <CardDescription className="text-xs text-[#B8C4D9] leading-relaxed">
            {description}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Alert className="border-[#263451] bg-[#080B16]/70 text-[#B8C4D9]">
            <Lock className="size-4 text-[#06B6D4]" />
            <AlertTitle className="text-xs font-semibold text-[#F8FAFC]">
              {isOffline ? "Offline Detected" : "Connection Recovery"}
            </AlertTitle>
            <AlertDescription className="text-[11px] text-[#8291AA]">
              {isOffline
                ? "Waiting for internet connectivity. Once back online, click Retry Verification."
                : "TuneX never logs you out during temporary server hiccups."}
            </AlertDescription>
          </Alert>

          <div className="flex flex-col gap-2.5">
            {onRetry && (
              <Button
                type="button"
                onClick={onRetry}
                disabled={retrying}
                className="w-full rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold text-xs shadow-[0_0_20px_rgba(99,102,241,0.3)] hover:opacity-90 cursor-pointer"
              >
                <RefreshCw className={cn("size-3.5 mr-2", retrying && "animate-spin")} />
                {retrying ? "Verifying Session..." : "Retry Verification"}
              </Button>
            )}

            {loginHref && (
              <Button
                asChild
                variant="outline"
                className="w-full rounded-xl border-[#263451] bg-[#080B16]/60 text-xs text-[#B8C4D9] hover:text-[#F8FAFC]"
              >
                <Link href={loginHref}>Switch Account / Sign In</Link>
              </Button>
            )}

            <Button
              asChild
              variant="ghost"
              className="w-full rounded-xl text-xs text-[#8291AA] hover:text-[#06B6D4]"
            >
              <Link href={homeHref} className="inline-flex items-center gap-1.5">
                <Home className="size-3.5" />
                Return to Home
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
