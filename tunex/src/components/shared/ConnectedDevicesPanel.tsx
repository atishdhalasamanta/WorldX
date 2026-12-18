"use client";

import { useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Headphones,
  Bluetooth,
  MonitorSpeaker,
  Volume2,
  RefreshCw,
  AlertCircle,
  X,
  Cast,
} from "lucide-react";
import { useAudioOutputDevices, type ConnectedDevice } from "@/lib/hooks/useAudioOutputDevices";
import { getRegisteredMediaElements } from "@/lib/playback/timeline";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface ConnectedDevicesPanelProps {
  audioRef?: React.RefObject<HTMLAudioElement | null>;
  isOpen?: boolean;
  onClose?: () => void;
  portalContainer?: HTMLDivElement | null;
  className?: string;
  variant?: "floating" | "inline" | "sheet";
}

function getDeviceIcon(device: ConnectedDevice) {
  const lbl = device.label.toLowerCase();
  if (device.isDefault) return MonitorSpeaker;
  if (lbl.includes("airpods") || lbl.includes("boat") || lbl.includes("sony") || lbl.includes("headphone") || lbl.includes("buds")) {
    return Headphones;
  }
  if (lbl.includes("bluetooth")) return Bluetooth;
  return MonitorSpeaker;
}

export function ConnectedDevicesPanel({
  audioRef,
  isOpen = true,
  onClose,
  portalContainer,
  className,
  variant = "floating",
}: ConnectedDevicesPanelProps) {
  // If audioRef not explicitly passed, fallback to the registered global player audio element
  const fallbackRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (!audioRef) {
      fallbackRef.current = getRegisteredMediaElements().audioEl;
    }
  }, [audioRef]);

  const targetRef = audioRef || fallbackRef;
  const {
    devices,
    selectedDeviceId,
    connectedDevice,
    loading,
    error,
    capabilities,
    refreshDevices,
    handleDeviceSelect,
  } = useAudioOutputDevices(targetRef);

  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && capabilities.canEnumerateDevices) {
      void refreshDevices();
    }
  }, [isOpen, capabilities.canEnumerateDevices, refreshDevices]);

  useEffect(() => {
    if (!isOpen || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleSelect = useCallback(
    async (deviceId: string) => {
      await handleDeviceSelect(deviceId);
    },
    [handleDeviceSelect]
  );

  const activeDevice = connectedDevice || devices.find((d) => d.isDefault);
  const seen = new Set<string>();
  const uniqueDevices = devices.filter((d) => {
    if (seen.has(d.deviceId)) return false;
    seen.add(d.deviceId);
    return true;
  });

  const content = (
    <div className={cn("space-y-3.5", className)}>
      <div className="flex items-center justify-between pb-3 border-b border-[#263451]">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-xl bg-[#06B6D4]/15 border border-[#06B6D4]/30 grid place-items-center">
            <Volume2 className="size-4 text-[#06B6D4]" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-[#F8FAFC] tracking-tight">
              Connected Devices
            </h3>
            <p className="font-sans text-[11px] text-[#8291AA]">
              Select your sound output sink
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void refreshDevices()}
            disabled={loading}
            aria-label="Refresh audio output devices"
            className="size-7 p-0 rounded-lg text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#111A32]"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin text-[#06B6D4]")} />
          </Button>

          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close connected devices panel"
              className="size-7 p-0 rounded-lg text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#111A32]"
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#263451] bg-[#111A32]/50 p-6 text-center space-y-2">
          <RefreshCw className="size-5 text-[#06B6D4] animate-spin mx-auto" />
          <p className="text-xs font-semibold text-[#F8FAFC]">Scanning audio sinks...</p>
        </div>
      ) : uniqueDevices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#263451] bg-[#111A32]/40 p-5 text-center">
          <Cast className="size-6 text-[#06B6D4]/60 mx-auto mb-2" />
          <p className="text-xs font-semibold text-[#F8FAFC]">System Default Output Active</p>
          <p className="text-[10px] text-[#8291AA] mt-1 leading-relaxed">
            Audio is playing through your system defaults. Connect Bluetooth headphones or speakers to redirect.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
          {uniqueDevices.map((device) => {
            const isSelected = selectedDeviceId === device.deviceId;
            const isCurrent = activeDevice?.deviceId === device.deviceId;
            const Icon = getDeviceIcon(device);

            return (
              <button
                key={device.deviceId || "default"}
                type="button"
                onClick={() => handleSelect(device.deviceId)}
                className={cn(
                  "w-full flex items-center gap-3 rounded-xl p-2.5 text-left transition-all duration-200 border",
                  isSelected || isCurrent
                    ? "border-[#06B6D4]/60 bg-[#111A32] shadow-[0_0_15px_rgba(6,182,212,0.15)]"
                    : "border-[#263451]/70 bg-[#111A32]/50 hover:bg-[#17213B] hover:border-[#263451]"
                )}
              >
                <div
                  className={cn(
                    "size-8 rounded-lg grid place-items-center shrink-0 border",
                    isSelected || isCurrent
                      ? "bg-[#06B6D4]/15 border-[#06B6D4]/40 text-[#06B6D4]"
                      : "bg-[#17213B] border-[#263451] text-[#8291AA]"
                  )}
                >
                  <Icon className="size-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#F8FAFC]">
                    {device.label || "System Audio Output"}
                  </p>
                  <p className="text-[10px] text-[#8291AA]">
                    {device.isDefault ? "Default Output" : "Available Device"}
                  </p>
                </div>

                {isSelected || isCurrent ? (
                  <Badge className="bg-[#06B6D4]/20 border border-[#06B6D4]/40 text-[#06B6D4] text-[9px] px-1.5 py-0 h-4 font-mono font-medium flex items-center gap-1">
                    <span className="size-1 rounded-full bg-[#06B6D4] animate-ping" />
                    <span>Active</span>
                  </Badge>
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 flex items-center gap-2 text-rose-300 text-xs">
          <AlertCircle className="size-3.5 shrink-0" />
          <span className="text-[11px] leading-tight">{error}</span>
        </div>
      )}
    </div>
  );

  if (variant === "inline") {
    return (
      <div
        className={cn(
          "w-full rounded-2xl border border-[#263451] bg-[#0D1426]/90 p-4 backdrop-blur-xl shadow-xl",
          className
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Connected Devices"
          initial={{ opacity: 0, y: 10, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.97 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className={cn(
            portalContainer
              ? "absolute bottom-[calc(84px+0.75rem)] right-3"
              : "absolute bottom-full right-3 mb-3",
            "w-88 max-w-[calc(100vw-1.5rem)] rounded-3xl border border-[#263451] bg-[#0D1426]/98 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_25px_rgba(6,182,212,0.15)] backdrop-blur-3xl pointer-events-auto z-50",
            className
          )}
        >
          {content}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ConnectedDevicesPanel;
