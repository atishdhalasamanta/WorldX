"use client";

import { useState, useCallback, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import {
  Monitor,
  Smartphone,
  Tablet,
  Tv,
  Speaker,
  Globe,
  RefreshCw,
  MoreVertical,
  Trash2,
  Edit2,
  Loader2,
  AlertCircle,
  Wifi,
  WifiOff,
  Clock,
  Radio,
  Play,
  Info,
} from "lucide-react";
import { useUserDevices, type DeviceSession } from "@/lib/hooks/useDeviceSession";
import { renameDevice, removeDevice, setCurrentDevice, disconnectDevice } from "@/app/actions/devices";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function DeviceTypeIcon({ deviceType, className }: { deviceType: string; className?: string }) {
  switch (deviceType) {
    case "desktop":
      return <Monitor className={className} />;
    case "mobile":
      return <Smartphone className={className} />;
    case "tablet":
      return <Tablet className={className} />;
    case "tv":
      return <Tv className={className} />;
    case "speaker":
      return <Speaker className={className} />;
    default:
      return <Globe className={className} />;
  }
}

function getDeviceTypeLabel(deviceType: string): string {
  switch (deviceType) {
    case "desktop":
      return "Desktop";
    case "mobile":
      return "Mobile";
    case "tablet":
      return "Tablet";
    case "other":
      return "Browser";
    default:
      return deviceType;
  }
}

function formatLastSeen(lastSeen: string): string {
  const now = new Date();
  const last = new Date(lastSeen);
  const diffMs = now.getTime() - last.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
  return `${Math.floor(diffMins / 1440)}d ago`;
}

interface DeviceCardProps {
  device: DeviceSession;
  isCurrentDevice: boolean;
  onRename: (device: DeviceSession) => void;
  onRemove: (device: DeviceSession) => void;
}

function DeviceCard({ device, isCurrentDevice, onRename, onRemove }: DeviceCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const handleSetCurrent = async () => {
    setActionLoading(true);
    try {
      const result = await setCurrentDevice(device.session_id);
      if (result.success) {
        toast.success("Device set as current");
        setShowMenu(false);
      } else {
        toast.error(result.error || "Failed to set current device");
      }
    } catch {
      toast.error("Failed to set current device");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setActionLoading(true);
    try {
      const result = await disconnectDevice(device.session_id);
      if (result.success) {
        toast.success("Device disconnected");
        setShowMenu(false);
      } else {
        toast.error(result.error || "Failed to disconnect device");
      }
    } catch {
      toast.error("Failed to disconnect device");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={cn(
        "relative overflow-hidden rounded-2xl border backdrop-blur-xl transition-all duration-300",
        isCurrentDevice
          ? "border-cyan-500/30 bg-gradient-to-br from-cyan-500/10 via-indigo-500/10 to-violet-500/10 shadow-[0_0_30px_rgba(6,182,212,0.15)]"
          : "border-violet-500/15 bg-[#111A32]/60 hover:border-violet-500/30 hover:bg-[#111A32]/80"
      )}
    >
      {/* Ambient glow for current device */}
      {isCurrentDevice && (
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 via-transparent to-violet-500/5 pointer-events-none" />
      )}

      <div className="relative p-5">
        <div className="flex items-start gap-4">
          {/* Device Icon */}
          <div
            className={cn(
              "grid size-12 shrink-0 place-items-center rounded-xl transition-all duration-300",
              isCurrentDevice
                ? "bg-cyan-500/20 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.3)]"
                : "bg-violet-500/15 text-violet-400"
            )}
          >
            <DeviceTypeIcon deviceType={device.device_type} className="size-6" />
          </div>

          {/* Device Info */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="truncate text-sm font-semibold text-cyan-50">
                {device.device_name}
              </h3>
              {isCurrentDevice && (
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/30 text-[10px] font-semibold text-cyan-300">
                  Current
                </span>
              )}
              {device.is_playing && (
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-violet-500/20 border border-violet-500/30 text-[10px] font-semibold text-violet-300 flex items-center gap-1">
                  <Play className="size-2.5" />
                  Playing
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-xs text-violet-300/60">
              <span>{getDeviceTypeLabel(device.device_type)}</span>
              <span>•</span>
              <span>{device.platform || "Unknown"}</span>
            </div>
          </div>

          {/* Status & Actions */}
          <div className="flex items-center gap-2">
            {/* Online Status */}
            <div
              className={cn(
                "flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-medium",
                device.is_online
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  : "bg-violet-500/10 text-violet-400/60 border border-violet-500/20"
              )}
            >
              {device.is_online ? (
                <>
                  <Wifi className="size-3" />
                  <span>Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="size-3" />
                  <span>Offline</span>
                </>
              )}
            </div>

            {/* Menu Button */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowMenu(!showMenu)}
                className="size-8 rounded-lg text-violet-300/50 hover:text-cyan-300 hover:bg-violet-500/15"
              >
                <MoreVertical className="size-4" />
              </Button>

              {/* Dropdown Menu */}
              <AnimatePresence>
                {showMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    className="absolute right-0 top-full z-10 mt-2 w-44 overflow-hidden rounded-xl border border-violet-500/20 bg-[#111A32]/95 backdrop-blur-xl shadow-2xl"
                  >
                    <button
                      onClick={() => {
                        onRename(device);
                        setShowMenu(false);
                      }}
                      disabled={actionLoading}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs text-violet-200 hover:bg-violet-500/15 hover:text-cyan-200 transition-colors disabled:opacity-50"
                    >
                      <Edit2 className="size-3.5" />
                      Rename
                    </button>
                    {!isCurrentDevice && (
                      <button
                        onClick={handleSetCurrent}
                        disabled={actionLoading}
                        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-violet-200 hover:bg-violet-500/15 hover:text-cyan-200 transition-colors disabled:opacity-50"
                      >
                        <Radio className="size-3.5" />
                        Set as Current
                      </button>
                    )}
                    {device.is_online && !isCurrentDevice && (
                      <button
                        onClick={handleDisconnect}
                        disabled={actionLoading}
                        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-violet-200 hover:bg-violet-500/15 hover:text-cyan-200 transition-colors disabled:opacity-50"
                      >
                        <WifiOff className="size-3.5" />
                        Disconnect
                      </button>
                    )}
                    {!isCurrentDevice && (
                      <button
                        onClick={() => {
                          onRemove(device);
                          setShowMenu(false);
                        }}
                        disabled={actionLoading}
                        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-300 hover:bg-red-500/15 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" />
                        Remove
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Last Active */}
        <div className="mt-3 flex items-center gap-1.5 text-[10px] text-violet-300/40">
          <Clock className="size-3" />
          <span>Last active: {formatLastSeen(device.last_seen_at)}</span>
          {device.current_song_id && (
            <>
              <span className="mx-2">•</span>
              <span className="flex items-center gap-1">
                <Play className="size-3" />
                {device.is_playing ? "Playing" : "Paused"}
              </span>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}

const CURRENT_SESSION_STORAGE_KEY = "tunex_device_session_id";
const CURRENT_SESSION_CHANGE_EVENT = "tunex_device_session_id_change";

function getCurrentSessionSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(CURRENT_SESSION_STORAGE_KEY);
}

function subscribeToCurrentSession(callback: () => void): () => void {
  window.addEventListener(CURRENT_SESSION_CHANGE_EVENT, callback);
  return () => window.removeEventListener(CURRENT_SESSION_CHANGE_EVENT, callback);
}

export function ConnectedDevices() {
  const { user, isLoaded } = useUser();
  const { devices, loading, error, refetch } = useUserDevices();
  const currentSessionId = useSyncExternalStore(
    subscribeToCurrentSession,
    getCurrentSessionSnapshot,
    getCurrentSessionSnapshot
  );
  const [editingDevice, setEditingDevice] = useState<DeviceSession | null>(null);
  const [newDeviceName, setNewDeviceName] = useState("");
  const [removingDevice, setRemovingDevice] = useState<DeviceSession | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const handleRename = useCallback(async () => {
    if (!editingDevice || !newDeviceName.trim()) return;

    setActionLoading(true);
    try {
      const result = await renameDevice(editingDevice.session_id, newDeviceName.trim());
      if (result.success) {
        toast.success("Device renamed successfully");
        setEditingDevice(null);
        setNewDeviceName("");
        refetch();
      } else {
        toast.error(result.error || "Failed to rename device");
      }
    } catch {
      toast.error("Failed to rename device");
    } finally {
      setActionLoading(false);
    }
  }, [editingDevice, newDeviceName, refetch]);

  const handleRemove = useCallback(async () => {
    if (!removingDevice) return;

    setActionLoading(true);
    try {
      const result = await removeDevice(removingDevice.session_id);
      if (result.success) {
        toast.success("Device removed successfully");
        setRemovingDevice(null);
        refetch();
      } else {
        toast.error(result.error || "Failed to remove device");
      }
    } catch {
      toast.error("Failed to remove device");
    } finally {
      setActionLoading(false);
    }
  }, [removingDevice, refetch]);

  if (!isLoaded) {
    return (
      <div className="rounded-2xl border border-violet-500/15 bg-[#111A32]/80 backdrop-blur-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Loader2 className="size-5 text-violet-400 animate-spin" />
          <span className="text-sm text-violet-300">Loading devices...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-violet-500/15 bg-[#111A32]/80 backdrop-blur-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className="size-5 text-violet-400" />
          <span className="text-sm text-violet-300">Sign in to manage your devices</span>
        </div>
      </div>
    );
  }

  const onlineDevices = devices.filter((d) => d.is_online);
  const offlineDevices = devices.filter((d) => !d.is_online);
  const currentDevice = devices.find((d) => d.session_id === currentSessionId);
  const playingDevice = devices.find((d) => d.is_playing && d.is_online);

  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-cyan-50">Connected Devices</h2>
          <p className="text-xs text-violet-300/60 mt-1">
            Manage devices and control where your music plays
          </p>
        </div>
        <Button
          onClick={() => refetch()}
          disabled={loading}
          variant="ghost"
          size="sm"
          className="gap-2 rounded-xl border border-violet-500/15 bg-violet-500/5 text-violet-300 hover:bg-violet-500/10 hover:text-cyan-200"
        >
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Currently Playing On */}
      {playingDevice && (
        <div className="mb-6 rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 via-indigo-500/10 to-violet-500/10 p-4 backdrop-blur-xl">
          <div className="flex items-center gap-2 mb-3">
            <Radio className="size-4 text-cyan-400" />
            <span className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">Currently Playing On</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-cyan-500/20 text-cyan-400">
              <DeviceTypeIcon deviceType={playingDevice.device_type} className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-cyan-50 truncate">{playingDevice.device_name}</p>
              <p className="text-xs text-violet-300/60">{getDeviceTypeLabel(playingDevice.device_type)} • {playingDevice.platform || "Unknown"}</p>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-medium text-emerald-400">
              <Wifi className="size-3" />
              <span>Online</span>
            </div>
          </div>
        </div>
      )}

      {/* Current Device */}
      {currentDevice && (
        <div className="mb-6 rounded-2xl border border-violet-500/15 bg-[#111A32]/60 p-4 backdrop-blur-xl">
          <div className="flex items-center gap-2 mb-3">
            <Monitor className="size-4 text-violet-400" />
            <span className="text-xs font-semibold text-violet-300 uppercase tracking-wider">Current Device</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-500/15 text-violet-400">
              <DeviceTypeIcon deviceType={currentDevice.device_type} className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-cyan-50 truncate">{currentDevice.device_name}</p>
              <p className="text-xs text-violet-300/60">{getDeviceTypeLabel(currentDevice.device_type)} • {currentDevice.platform || "Unknown"}</p>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-medium text-emerald-400">
              <Wifi className="size-3" />
              <span>Online</span>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/5 p-3 text-center">
          <div className="text-2xl font-bold text-emerald-400">{onlineDevices.length}</div>
          <div className="text-[10px] text-emerald-300/60 uppercase tracking-wider">Online</div>
        </div>
        <div className="rounded-xl border border-violet-500/15 bg-violet-500/5 p-3 text-center">
          <div className="text-2xl font-bold text-violet-400">{offlineDevices.length}</div>
          <div className="text-[10px] text-violet-300/60 uppercase tracking-wider">Offline</div>
        </div>
        <div className="rounded-xl border border-cyan-500/15 bg-cyan-500/5 p-3 text-center">
          <div className="text-2xl font-bold text-cyan-400">{devices.length}</div>
          <div className="text-[10px] text-cyan-300/60 uppercase tracking-wider">Total</div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-4 rounded-xl border border-red-500/15 bg-red-500/10 p-4 flex items-center gap-3">
          <AlertCircle className="size-5 text-red-400" />
          <div className="flex-1">
            <p className="text-sm font-medium text-red-300">Error loading devices</p>
            <p className="text-xs text-red-300/60">{error}</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {devices.length === 0 && !loading && (
        <div className="rounded-2xl border border-violet-500/15 bg-[#111A32]/80 backdrop-blur-xl p-8 text-center">
          <div className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-violet-500/10">
            <Monitor className="size-8 text-violet-400" />
          </div>
          <h3 className="text-sm font-semibold text-cyan-50 mb-2">No devices connected</h3>
          <p className="text-xs text-violet-300/60">
            Devices will appear here when you sign in from different browsers or devices.
          </p>
        </div>
      )}

      {/* Connected Sessions */}
      {onlineDevices.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Wifi className="size-4 text-emerald-400" />
            <span className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">Connected Sessions</span>
          </div>
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {onlineDevices.map((device) => (
                <DeviceCard
                  key={device.id}
                  device={device}
                  isCurrentDevice={device.session_id === currentSessionId}
                  onRename={setEditingDevice}
                  onRemove={setRemovingDevice}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Recently Used Devices */}
      {offlineDevices.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Clock className="size-4 text-violet-400" />
            <span className="text-xs font-semibold text-violet-300 uppercase tracking-wider">Recently Used Devices</span>
          </div>
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {offlineDevices.map((device) => (
                <DeviceCard
                  key={device.id}
                  device={device}
                  isCurrentDevice={device.session_id === currentSessionId}
                  onRename={setEditingDevice}
                  onRemove={setRemovingDevice}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Info Banner */}
      <div className="mt-6 rounded-xl border border-violet-500/15 bg-violet-500/5 p-4 flex items-start gap-3">
        <Info className="size-4 text-violet-400 shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-xs text-violet-300/80 leading-relaxed">
            Remote playback requires device-to-device synchronization. Currently, TuneX supports local browser playback. Set a device as current to mark it as your active listening device.
          </p>
        </div>
      </div>

      {/* Rename Dialog */}
      <AlertDialog open={!!editingDevice} onOpenChange={() => setEditingDevice(null)}>
        <AlertDialogContent className="border border-violet-500/20 bg-[#111A32]/95 backdrop-blur-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-cyan-50">Rename Device</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/60">
              Enter a new name for this device
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            value={newDeviceName}
            onChange={(e) => setNewDeviceName(e.target.value)}
            placeholder="Device name"
            className="border-violet-500/15 bg-[#060a12]/70 text-cyan-100 placeholder:text-violet-300/30"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleRename();
              if (e.key === "Escape") setEditingDevice(null);
            }}
            autoFocus
          />
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setEditingDevice(null);
                setNewDeviceName("");
              }}
              className="rounded-xl border border-violet-500/15 bg-violet-500/5 text-violet-300 hover:bg-violet-500/10"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRename}
              disabled={actionLoading || !newDeviceName.trim()}
              className="rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-tx-primary hover:from-cyan-500 hover:to-blue-500"
            >
              {actionLoading ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  Renaming...
                </>
              ) : (
                "Rename"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove Dialog */}
      <AlertDialog open={!!removingDevice} onOpenChange={() => setRemovingDevice(null)}>
        <AlertDialogContent className="border border-violet-500/20 bg-[#111A32]/95 backdrop-blur-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-cyan-50">Remove Device</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/60">
              Are you sure you want to remove &quot;{removingDevice?.device_name}&quot;? This device will no longer
              appear in your connected devices list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setRemovingDevice(null)}
              className="rounded-xl border border-violet-500/15 bg-violet-500/5 text-violet-300 hover:bg-violet-500/10"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemove}
              disabled={actionLoading}
              className="rounded-xl bg-gradient-to-r from-red-600 to-orange-600 text-tx-primary hover:from-red-500 hover:to-orange-500"
            >
              {actionLoading ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  Removing...
                </>
              ) : (
                "Remove"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
