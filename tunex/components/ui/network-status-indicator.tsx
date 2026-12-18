"use client";

import * as React from "react";
import { WifiOff, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return typeof navigator !== "undefined" && typeof navigator.onLine === "boolean"
    ? navigator.onLine
    : true;
}

function getServerOnlineSnapshot() {
  return true;
}

export function useNetworkStatus() {
  const isOnline = React.useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerOnlineSnapshot
  );
  const [latency, setLatency] = React.useState<number | null>(null);
  const [checking, setChecking] = React.useState<boolean>(false);

  const checkLatency = React.useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setLatency(null);
      return;
    }
    setChecking(true);
    const start = Date.now();
    try {
      // Lightweight heartbeat ping
      const res = await fetch("/api/heartbeat", {
        method: "HEAD",
        cache: "no-store",
      }).catch(() => null);

      const elapsed = Date.now() - start;
      if (res && res.ok) {
        setLatency(elapsed);
      } else {
        setLatency(elapsed);
      }
    } catch {
      // ignore
    } finally {
      setChecking(false);
    }
  }, []);

  React.useEffect(() => {
    if (!isOnline) return;

    // Initial check
    const initialTimer = setTimeout(() => {
      void checkLatency();
    }, 0);

    // Periodic ping every 45s
    const interval = setInterval(checkLatency, 45000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [isOnline, checkLatency]);

  return {
    isOnline,
    latency: isOnline ? latency : null,
    checking,
    checkLatency,
  };
}

export interface NetworkStatusIndicatorProps {
  showLatency?: boolean;
  className?: string;
}

export function NetworkStatusIndicator({
  showLatency = true,
  className,
}: NetworkStatusIndicatorProps) {
  const { isOnline, latency, checkLatency } = useNetworkStatus();

  const getStatusColor = () => {
    if (!isOnline) return "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]";
    if (latency && latency > 300) return "bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.8)]";
    return "bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]";
  };

  const getStatusLabel = () => {
    if (!isOnline) return "Offline";
    if (latency && latency > 300) return `High Latency (${latency}ms)`;
    if (latency) return `Online (${latency}ms)`;
    return "Connected";
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => checkLatency()}
          className={cn(
            "group inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-[#11142a]/80 px-2.5 py-1 text-[11px] font-mono transition-all hover:border-cyan-400/40 hover:bg-violet-500/10 cursor-pointer outline-none select-none",
            className
          )}
          aria-label={getStatusLabel()}
        >
          <span className={cn("size-2 rounded-full", getStatusColor())} />
          <span className="text-[#c4b5fd]/80 group-hover:text-[#f8fafc] hidden sm:inline">
            {!isOnline ? "Offline" : showLatency && latency ? `${latency}ms` : "Live"}
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="bg-[#17152e] border-violet-500/30 text-xs">
        <div className="space-y-1">
          <p className="font-bold text-[#f8fafc]">{getStatusLabel()}</p>
          <p className="text-[10px] text-[#c4b5fd]/70">
            TuneX Lossless Streaming Network • Click to test latency
          </p>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

export function OfflineNoticeBanner() {
  const { isOnline, checkLatency, checking } = useNetworkStatus();

  if (isOnline) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-2xl border border-rose-500/40 bg-[#11142a]/95 px-4 py-3 text-xs text-rose-300 shadow-[0_8px_32px_rgba(0,0,0,0.8),0_0_20px_rgba(244,63,94,0.3)] backdrop-blur-2xl animate-in slide-in-from-bottom-4"
    >
      <WifiOff className="size-4.5 text-rose-400 shrink-0" />
      <span className="font-semibold text-white">
        Connection lost. Audio caching may be active.
      </span>
      <Button
        size="sm"
        onClick={() => checkLatency()}
        disabled={checking}
        className="h-7 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold px-2.5 cursor-pointer"
      >
        <RefreshCw className={cn("size-3 mr-1", checking && "animate-spin")} />
        {checking ? "Checking..." : "Reconnect"}
      </Button>
    </div>
  );
}
