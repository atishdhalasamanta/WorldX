"use client";

import { Cast, Tv } from "lucide-react";
import { useConnectStore } from "@/lib/connect/connectStore";
import { cn } from "@/lib/utils";

interface ConnectDeviceButtonProps {
  className?: string;
  iconClassName?: string;
  label?: string;
  showLabel?: boolean;
  onClick?: () => void;
}

export function ConnectDeviceButton({
  className,
  iconClassName,
  label = "Connect to Device",
  showLabel = false,
  onClick,
}: ConnectDeviceButtonProps) {
  const isControllingRemote = useConnectStore((s) => s.isControllingRemote);
  const remoteDeviceName = useConnectStore((s) => s.remoteDeviceName);
  const remoteReceiverKind = useConnectStore((s) => s.remoteReceiverKind);
  const isModalOpen = useConnectStore((s) => s.isModalOpen);
  const openModal = useConnectStore((s) => s.openModal);

  const isConnected = isControllingRemote || remoteReceiverKind === "airplay";

  return (
    <button
      type="button"
      onClick={() => {
        if (onClick) onClick();
        else openModal();
      }}
      aria-label={isConnected && remoteDeviceName ? `Connected to ${remoteDeviceName}` : label}
      title={isConnected && remoteDeviceName ? `Connected to ${remoteDeviceName}` : label}
      className={cn(
        "relative inline-flex items-center justify-center gap-1.5 rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60",
        isConnected || isModalOpen
          ? "text-cyan-300 bg-cyan-500/15 border border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.28)]"
          : "text-violet-300/75 hover:text-cyan-200 hover:bg-cyan-500/10",
        className
      )}
    >
      {isConnected ? (
        <Tv className={cn("size-4", iconClassName)} />
      ) : (
        <Cast className={cn("size-4", iconClassName)} />
      )}
      {showLabel && (
        <span className="text-[11px] font-medium truncate max-w-[110px]">
          {isConnected && remoteDeviceName ? remoteDeviceName : "Connect"}
        </span>
      )}
      {isConnected && (
        <span className="absolute -top-0.5 -right-0.5 flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-cyan-400 opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-cyan-400" />
        </span>
      )}
    </button>
  );
}
