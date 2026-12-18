"use client";

import { useState, useCallback, useEffect, useRef, type RefObject } from "react";

export type ConnectedDevice = {
  deviceId: string;
  label: string;
  kind: "audiooutput";
  isActive: boolean;
  isDefault: boolean;
};

export type DeviceStatus =
  | "connected"
  | "available"
  | "unavailable"
  | "unsupported";

export type AudioOutputCapabilities = {
  canSelectOutput: boolean;
  canEnumerateDevices: boolean;
};

const FALLBACK_LABEL = "Audio Output";
const DEFAULT_DEVICE_LABEL = "This Device";
const DEFAULT_DEVICE_ID = "default";

function getFallbackLabel(): string {
  if (typeof window === "undefined") return DEFAULT_DEVICE_LABEL;
  return FALLBACK_LABEL;
}

export function canSelectAudioOutput(): boolean {
  if (typeof window === "undefined" || typeof HTMLMediaElement === "undefined") {
    return false;
  }
  return "setSinkId" in HTMLMediaElement.prototype;
}

export function canEnumerateAudioDevices(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined" || !navigator.mediaDevices) {
    return false;
  }
  return typeof navigator.mediaDevices.enumerateDevices === "function";
}

export function useAudioOutputDevices(audioRef: RefObject<HTMLAudioElement | null>) {
  const [devices, setDevices] = useState<ConnectedDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(DEFAULT_DEVICE_ID);
  const [connectedDevice, setConnectedDevice] = useState<ConnectedDevice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capabilities] = useState<AudioOutputCapabilities>(() => {
    if (typeof window === "undefined") {
      return { canSelectOutput: false, canEnumerateDevices: false };
    }
    return {
      canSelectOutput: canSelectAudioOutput(),
      canEnumerateDevices: canEnumerateAudioDevices(),
    };
  });

  const requestIdRef = useRef(0);
  const previousSelectionRef = useRef<string>(DEFAULT_DEVICE_ID);
  const isMountedRef = useRef(true);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== "function") {
      return;
    }

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      // Permission not granted; continue with whatever labels the browser provides.
    }

    const audioElement = audioRef.current;
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const audioOutputs = allDevices.filter((d): d is MediaDeviceInfo & { kind: "audiooutput" } => d.kind === "audiooutput");

      if (!isMountedRef.current || requestId !== requestIdRef.current) return;

      const seen = new Set<string>();
      const mapped: ConnectedDevice[] = audioOutputs
        .map((device): ConnectedDevice => {
          const deviceId = device.deviceId || DEFAULT_DEVICE_ID;
          const label = device.label || getFallbackLabel();
          const isDefault = deviceId === DEFAULT_DEVICE_ID || deviceId === "";
          return {
            deviceId,
            label,
            kind: "audiooutput",
            isActive: false,
            isDefault,
          };
        })
        .filter((device) => {
          if (seen.has(device.deviceId)) return false;
          seen.add(device.deviceId);
          return true;
        });

      setDevices(mapped);

      if (audioElement && canSelectAudioOutput()) {
        const currentSinkId = (audioElement as HTMLAudioElement & { sinkId?: string }).sinkId;
        if (currentSinkId && currentSinkId !== DEFAULT_DEVICE_ID) {
          const activeDevice = mapped.find((d) => d.deviceId === currentSinkId);
          if (activeDevice) {
            setConnectedDevice(activeDevice);
            setSelectedDeviceId(activeDevice.deviceId);
            previousSelectionRef.current = activeDevice.deviceId;
            mapped.forEach((d) => {
              if (d.deviceId === currentSinkId) d.isActive = true;
            });
            return;
          }
        }
      }

      const currentStillExists = mapped.some((d) => d.deviceId === previousSelectionRef.current);
      if (!currentStillExists && previousSelectionRef.current !== DEFAULT_DEVICE_ID) {
        setSelectedDeviceId(DEFAULT_DEVICE_ID);
        previousSelectionRef.current = DEFAULT_DEVICE_ID;
        setConnectedDevice(null);
      }
    } catch (err) {
      if (!isMountedRef.current || requestId !== requestIdRef.current) return;
      const message = err instanceof Error ? err.message : "Failed to enumerate audio devices";
      setError(message);
    } finally {
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [audioRef]);

  const handleDeviceSelect = useCallback(
    async (deviceId: string) => {
      const audioElement = audioRef.current;
      if (!audioElement || !canSelectAudioOutput()) {
        return;
      }

      const previousId = previousSelectionRef.current;
      setSelectedDeviceId(deviceId);
      setError(null);

      try {
        await audioElement.setSinkId(deviceId);
        previousSelectionRef.current = deviceId;

        const selected = devices.find((d) => d.deviceId === deviceId);
        if (selected) {
          setConnectedDevice({ ...selected, isActive: true });
        }
      } catch (err) {
        setSelectedDeviceId(previousId);
        previousSelectionRef.current = previousId;

        const message = err instanceof Error ? err.message : "Couldn't switch audio output.";
        setError(message);

        const fallback = devices.find((d) => d.deviceId === previousId);
        if (fallback) {
          setConnectedDevice({ ...fallback, isActive: true });
        }
      }
    },
    [audioRef, devices]
  );

  const handleDeviceChange = useCallback(() => {
    void refreshDevices();
  }, [refreshDevices]);

  useEffect(() => {
    isMountedRef.current = true;

    if (navigator.mediaDevices && capabilities.canEnumerateDevices) {
      navigator.mediaDevices.addEventListener("devicechange", handleDeviceChange);
    }

    return () => {
      isMountedRef.current = false;
      if (navigator.mediaDevices && capabilities.canEnumerateDevices) {
        navigator.mediaDevices.removeEventListener("devicechange", handleDeviceChange);
      }
    };
  }, [capabilities.canEnumerateDevices, handleDeviceChange]);

  return {
    devices,
    selectedDeviceId,
    connectedDevice,
    loading,
    error,
    capabilities,
    refreshDevices,
    handleDeviceSelect,
  };
}
