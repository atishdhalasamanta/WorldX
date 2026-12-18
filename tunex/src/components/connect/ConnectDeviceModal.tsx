"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Airplay,
  AlertCircle,
  Cast,
  CheckCircle2,
  Headphones,
  Laptop,
  Loader2,
  MonitorSpeaker,
  QrCode,
  RefreshCw,
  Smartphone,
  Speaker,
  Tablet,
  Trash2,
  Tv,
  Unplug,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@clerk/nextjs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { usePlayerStore } from "@/lib/playerStore";
import { getRegisteredMediaElements } from "@/lib/playback/timeline";
import { useAudioOutputDevices } from "@/lib/hooks/useAudioOutputDevices";
import { useOptionalConnectControls } from "@/components/connect/ConnectProvider";
import { getOrCreateClientDeviceId, useConnectStore } from "@/lib/connect/connectStore";
import type { ConnectDeviceDTO, ConnectDeviceType } from "@/lib/connect/types";

function getDeviceTypeIcon(type: ConnectDeviceType) {
  switch (type) {
    case "tv":
    case "google_tv":
    case "android_tv":
    case "web_receiver":
      return Tv;
    case "chromecast":
      return Cast;
    case "speaker":
      return Speaker;
    case "airplay":
      return Airplay;
    case "mobile":
      return Smartphone;
    case "tablet":
      return Tablet;
    default:
      return Laptop;
  }
}

function getDeviceTypeLabel(type: ConnectDeviceType): string {
  switch (type) {
    case "chromecast":
      return "Google Chromecast";
    case "google_tv":
      return "Google TV";
    case "android_tv":
      return "Android TV";
    case "tv":
      return "Smart TV";
    case "web_receiver":
      return "TuneX TV Receiver";
    case "speaker":
      return "Cast Speaker";
    case "airplay":
      return "AirPlay Device";
    case "mobile":
      return "Mobile";
    case "tablet":
      return "Tablet";
    case "desktop":
      return "Desktop";
    default:
      return "Playback Receiver";
  }
}

export function ConnectDeviceModal() {
  const { isSignedIn } = useAuth();
  const controls = useOptionalConnectControls();

  const isModalOpen = useConnectStore((s) => s.isModalOpen);
  const closeModal = useConnectStore((s) => s.closeModal);
  const devices = useConnectStore((s) => s.devices);
  const currentBrowserDeviceId = useConnectStore((s) => s.currentBrowserDeviceId);
  const activeSession = useConnectStore((s) => s.activeSession);
  const loadingDevices = useConnectStore((s) => s.loadingDevices);
  const connectingDeviceId = useConnectStore((s) => s.connectingDeviceId);
  const connectionError = useConnectStore((s) => s.connectionError);
  const castState = useConnectStore((s) => s.castState);
  const airplayState = useConnectStore((s) => s.airplayState);
  const isControllingRemote = useConnectStore((s) => s.isControllingRemote);
  const remoteDeviceName = useConnectStore((s) => s.remoteDeviceName);
  const remoteReceiverKind = useConnectStore((s) => s.remoteReceiverKind);

  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (isModalOpen) {
      audioElementRef.current = getRegisteredMediaElements().audioEl;
      void controls?.refreshDevices();
    }
  }, [isModalOpen, controls]);

  const {
    devices: audioOutputs,
    selectedDeviceId: selectedSinkId,
    capabilities: audioCapabilities,
    loading: loadingSinks,
    refreshDevices: refreshAudioSinks,
    handleDeviceSelect: selectAudioSink,
  } = useAudioOutputDevices(audioElementRef);

  useEffect(() => {
    if (isModalOpen && audioCapabilities.canEnumerateDevices) {
      void refreshAudioSinks();
    }
  }, [isModalOpen, audioCapabilities.canEnumerateDevices, refreshAudioSinks]);

  const [pairCode, setPairCode] = useState("");
  const [pairName, setPairName] = useState("");
  const [pairingBusy, setPairingBusy] = useState(false);

  async function handlePairByCode(e: React.FormEvent) {
    e.preventDefault();
    if (!pairCode.trim()) return;
    setPairingBusy(true);
    useConnectStore.getState().setConnectionError(null);

    try {
      const player = usePlayerStore.getState();
      const media = getRegisteredMediaElements();
      const livePos =
        media.audioEl && Number.isFinite(media.audioEl.currentTime)
          ? media.audioEl.currentTime
          : player.currentTime || 0;

      const res = await fetch("/api/connect/pairing/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: pairCode.trim(),
          deviceName: pairName.trim() || undefined,
          controllerDeviceId: currentBrowserDeviceId || getOrCreateClientDeviceId(),
          transferState: player.currentSong
            ? {
                currentSongId: player.currentSong.id,
                queueSongIds: player.songs.map((s) => s.id),
                playbackPosition: livePos,
                isPlaying: player.isPlaying,
                volume: player.volume,
                isMuted: player.isMuted,
                isShuffle: player.isShuffle,
                repeatMode: player.repeatMode,
                playbackMode: player.playerMode,
              }
            : null,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        device?: { deviceName: string };
      };
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to pair TV code.");
      }
      setPairCode("");
      setPairName("");
      await controls?.refreshDevices();
      toast.success(`Paired ${data.device?.deviceName || "TV"}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to pair TV.";
      useConnectStore.getState().setConnectionError(msg);
      toast.error(msg);
    } finally {
      setPairingBusy(false);
    }
  }

  const remoteDevices = devices.filter(
    (d) => !d.isCurrentBrowser && d.receiverKind !== "google_cast"
  );

  return (
    <Dialog open={isModalOpen} onOpenChange={(open) => !open && closeModal()}>
      <DialogContent className="max-w-lg border border-[#263451] bg-[#080B16]/98 text-[#F8FAFC] p-0 overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(6,182,212,0.16)] backdrop-blur-3xl rounded-3xl">
        {/* Futuristic Top Glow */}
        <div className="pointer-events-none absolute -top-24 -right-24 size-56 rounded-full bg-[#06B6D4]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 size-56 rounded-full bg-[#6366F1]/15 blur-3xl" />

        <DialogHeader className="relative z-10 border-b border-[#263451] px-6 py-4 flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-[#6366F1]/30 to-[#06B6D4]/30 border border-cyan-500/30">
              <Cast className="size-5 text-cyan-300" />
            </div>
            <div>
              <DialogTitle className="font-display text-base font-bold text-white">
                TuneX Connect
              </DialogTitle>
              <DialogDescription className="text-xs text-[#8291AA]">
                Stream to Smart TVs, Google Cast, AirPlay, or switch devices
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => {
                void controls?.refreshDevices();
                if (audioCapabilities.canEnumerateDevices) void refreshAudioSinks();
              }}
              disabled={loadingDevices || loadingSinks}
              aria-label="Refresh devices"
              className="text-[#8291AA] hover:text-cyan-300"
            >
              <RefreshCw className={cn("size-4", (loadingDevices || loadingSinks) && "animate-spin")} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={closeModal}
              aria-label="Close Connect modal"
              className="text-[#8291AA] hover:text-white"
            >
              <X className="size-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="relative z-10 max-h-[75vh] overflow-y-auto p-6 space-y-5">
          {!isSignedIn ? (
            <div className="rounded-2xl border border-[#263451] bg-[#0D1426] p-5 text-center space-y-3">
              <p className="text-sm font-semibold text-white">Sign in required for TuneX Connect</p>
              <p className="text-xs text-[#8291AA]">
                Only authenticated TuneX accounts can discover, pair, and stream to TVs or receivers.
              </p>
              <Link
                href="/user/login"
                onClick={closeModal}
                className="inline-flex h-9 items-center justify-center rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] px-4 text-xs font-semibold text-white"
              >
                Sign In to Continue
              </Link>
            </div>
          ) : (
            <>
              {/* Active Output Banner */}
              <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-[#111A32] to-[#0D1426] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-300">
                    {isControllingRemote ? <Tv className="size-5" /> : <Laptop className="size-5" />}
                    <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0D1426]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-cyan-300">
                      {isControllingRemote
                        ? `Playing on ${remoteDeviceName}`
                        : "Listening on This Device"}
                    </p>
                    <p className="truncate text-sm font-bold text-white">
                      {currentSong ? `${currentSong.title} — ${currentSong.artist}` : "No active track"}
                    </p>
                    <p className="text-[11px] text-[#8291AA]">
                      {isControllingRemote
                        ? `${remoteReceiverKind === "google_cast" ? "Google Cast" : "TuneX TV"} · ${isPlaying ? "Playing" : "Paused"}`
                        : "Local browser audio output"}
                    </p>
                  </div>
                </div>

                {isControllingRemote && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void controls?.transferToThisDevice()}
                      className="h-8 rounded-xl border-cyan-500/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 text-xs"
                    >
                      Play Here
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void controls?.disconnectRemote()}
                      aria-label="Disconnect remote device"
                      className="h-8 rounded-xl border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs"
                    >
                      <Unplug className="size-3.5" />
                    </Button>
                  </div>
                )}
              </div>

              {/* Error Banner + Retry */}
              <AnimatePresence>
                {connectionError && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 text-xs text-rose-200">
                      <AlertCircle className="size-4 shrink-0 text-rose-400 mt-0.5" />
                      <span>{connectionError}</span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        useConnectStore.getState().setConnectionError(null);
                        void controls?.refreshDevices();
                      }}
                      className="h-7 px-2.5 text-xs text-rose-200 hover:bg-rose-500/20 shrink-0"
                    >
                      Retry
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Google Cast & AirPlay Real Hardware Discovery */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8291AA]">
                  Cast &amp; Wireless Receivers
                </p>

                {/* Google Cast */}
                <button
                  type="button"
                  onClick={() => void controls?.connectGoogleCast()}
                  disabled={castState.connecting}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition",
                    castState.connected
                      ? "border-cyan-400/60 bg-cyan-500/10"
                      : "border-[#263451] bg-[#0D1426]/90 hover:border-cyan-400/40"
                  )}
                >
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#111A32] border border-[#263451] text-cyan-300">
                    {castState.connecting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Cast className="size-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-white">
                        {castState.connected && castState.deviceName
                          ? castState.deviceName
                          : "Google Cast / Chromecast / Google TV"}
                      </p>
                      {castState.connected && (
                        <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-400/40 text-[10px]">
                          Connected
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8291AA]">
                      {!castState.configured
                        ? "Requires NEXT_PUBLIC_GOOGLE_CAST_RECEIVER_APP_ID & HTTPS receiver registration"
                        : castState.connecting
                          ? "Connecting to Cast receiver..."
                          : castState.available
                            ? "Real Cast receivers discovered — click to select device"
                            : "No active Cast devices detected on current browser/network"}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-cyan-300">
                    {castState.connected ? "Switch" : "Scan"}
                  </span>
                </button>

                {/* AirPlay (Honest Safari/Apple detection) */}
                <button
                  type="button"
                  onClick={() => controls?.openAirPlay()}
                  disabled={!airplayState.supportedBrowser}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition",
                    airplayState.wirelessActive
                      ? "border-cyan-400/60 bg-cyan-500/10"
                      : airplayState.supportedBrowser
                        ? "border-[#263451] bg-[#0D1426]/90 hover:border-indigo-400/40"
                        : "border-[#263451]/60 bg-[#0D1426]/40 opacity-70 cursor-not-allowed"
                  )}
                >
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#111A32] border border-[#263451] text-indigo-300">
                    <Airplay className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-white">Apple AirPlay</p>
                      {airplayState.wirelessActive && (
                        <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-400/40 text-[10px]">
                          Active
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8291AA]">
                      {airplayState.supportedBrowser
                        ? airplayState.available
                          ? "AirPlay receiver available — open native picker"
                          : airplayState.instructions
                        : airplayState.instructions}
                    </p>
                  </div>
                </button>
              </div>

              {/* Paired TVs & TuneX Devices */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8291AA]">
                    Your Paired TVs &amp; TuneX Devices
                  </p>
                  <Link
                    href="/tv"
                    target="_blank"
                    className="text-[11px] font-semibold text-cyan-300 hover:underline inline-flex items-center gap-1"
                  >
                    <Tv className="size-3" /> Open TV Receiver
                  </Link>
                </div>

                {remoteDevices.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#263451] bg-[#0D1426]/60 p-4 text-center space-y-1.5">
                    <p className="text-xs font-semibold text-slate-200">
                      No other TuneX devices or TVs paired yet
                    </p>
                    <p className="text-[11px] text-[#8291AA]">
                      Open <code className="text-cyan-300">/tv</code> on your Smart TV browser and scan its QR code or enter the code below.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {remoteDevices.map((dev: ConnectDeviceDTO) => {
                      const Icon = getDeviceTypeIcon(dev.deviceType);
                      const isConnected = activeSession?.activeDeviceId === dev.id && isControllingRemote;
                      const isConnecting = connectingDeviceId === dev.id;

                      return (
                        <div
                          key={dev.id}
                          className={cn(
                            "flex items-center gap-3 rounded-2xl border p-3 transition",
                            isConnected
                              ? "border-cyan-400/60 bg-[#111A32] shadow-[0_0_20px_rgba(6,182,212,0.16)]"
                              : "border-[#263451] bg-[#0D1426]/85 hover:border-indigo-400/40"
                          )}
                        >
                          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#17213B] border border-[#263451] text-cyan-300">
                            {isConnecting ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              <Icon className="size-4" />
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={!dev.available || isConnecting}
                            onClick={() => void controls?.transferToDevice(dev.id)}
                            className="min-w-0 flex-1 text-left disabled:opacity-50"
                          >
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-semibold text-white">
                                {dev.deviceName}
                              </p>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-[10px] px-1.5 py-0 h-4",
                                  isConnected
                                    ? "border-cyan-400/50 text-cyan-300 bg-cyan-500/15"
                                    : dev.available
                                      ? "border-emerald-400/40 text-emerald-300 bg-emerald-500/10"
                                      : "border-slate-600 text-slate-400"
                                )}
                              >
                                {isConnected ? "Connected" : dev.available ? "Available" : dev.status}
                              </Badge>
                            </div>
                            <p className="truncate text-[11px] text-[#8291AA]">
                              {getDeviceTypeLabel(dev.deviceType)}
                              {dev.currentlyPlaying
                                ? ` · ${dev.currentlyPlaying.title}`
                                : ""}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => void controls?.revokeDevice(dev.id)}
                            aria-label={`Remove ${dev.deviceName}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Pair a TV by Code */}
              <form
                onSubmit={handlePairByCode}
                className="rounded-2xl border border-[#263451] bg-[#0D1426]/80 p-4 space-y-3"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <QrCode className="size-4 text-indigo-400" />
                  <span>Pair a TV with Code</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    value={pairCode}
                    onChange={(e) => setPairCode(e.target.value.toUpperCase())}
                    placeholder="TV Code (e.g. ABCD-1234)"
                    className="h-9 bg-[#080B16] border-[#263451] font-mono text-xs uppercase tracking-wider text-white"
                  />
                  <Input
                    value={pairName}
                    onChange={(e) => setPairName(e.target.value)}
                    placeholder="TV Name (optional)"
                    maxLength={64}
                    className="h-9 bg-[#080B16] border-[#263451] text-xs text-white"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={pairingBusy || !pairCode.trim()}
                  className="w-full h-9 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-xs font-semibold text-white"
                >
                  {pairingBusy ? (
                    <>
                      <Loader2 className="mr-2 size-3.5 animate-spin" />
                      Connecting TV...
                    </>
                  ) : (
                    "Pair & Stream to TV"
                  )}
                </Button>
              </form>

              {/* Local Browser Audio Outputs (Bluetooth / Speakers / Headphones) */}
              {audioOutputs.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8291AA] flex items-center gap-1.5">
                    <Volume2 className="size-3.5 text-cyan-400" />
                    Browser Audio Outputs
                  </p>
                  <div className="space-y-1.5">
                    {audioOutputs.map((sink) => {
                      const active = selectedSinkId === sink.deviceId;
                      return (
                        <button
                          key={sink.deviceId}
                          type="button"
                          onClick={() => void selectAudioSink(sink.deviceId)}
                          className={cn(
                            "w-full flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-xs transition",
                            active
                              ? "border-cyan-400/50 bg-cyan-500/10 text-cyan-100"
                              : "border-[#263451]/70 bg-[#0D1426]/60 text-slate-300 hover:border-[#263451]"
                          )}
                        >
                          <span className="flex items-center gap-2 truncate">
                            {sink.isDefault ? (
                              <MonitorSpeaker className="size-3.5 shrink-0 text-cyan-400" />
                            ) : (
                              <Headphones className="size-3.5 shrink-0 text-indigo-400" />
                            )}
                            <span className="truncate">{sink.label || "System Audio Output"}</span>
                          </span>
                          {active && <CheckCircle2 className="size-3.5 shrink-0 text-cyan-400" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
