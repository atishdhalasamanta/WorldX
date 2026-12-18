"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert, Tv } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/shared/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { usePlayerStore } from "@/lib/playerStore";
import { getRegisteredMediaElements } from "@/lib/playback/timeline";
import * as audioEngine from "@/lib/audioEngine";
import { useOptionalConnectControls } from "@/components/connect/ConnectProvider";
import { getOrCreateClientDeviceId, useConnectStore } from "@/lib/connect/connectStore";

function PairTvContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const connectControls = useOptionalConnectControls();

  const initialCode = searchParams.get("code") || "";
  const [code, setCode] = useState(initialCode);
  const [deviceName, setDeviceName] = useState("Living Room TV");
  const [transferPlayback, setTransferPlayback] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pairedDeviceName, setPairedDeviceName] = useState<string | null>(null);

  const currentSong = usePlayerStore((s) => s.currentSong);

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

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
          code,
          deviceName: deviceName.trim() || "TuneX Smart TV",
          controllerDeviceId:
            useConnectStore.getState().currentBrowserDeviceId || getOrCreateClientDeviceId(),
          transferState: transferPlayback && player.currentSong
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
        throw new Error(data.error || "Could not pair TV.");
      }

      // Pause local audio immediately to avoid duplicate playback
      try {
        audioEngine.pause();
        media.audioEl?.pause();
        media.videoEl?.pause();
      } catch {}

      await connectControls?.refreshDevices();
      setPairedDeviceName(data.device?.deviceName || deviceName);
      toast.success("TV paired successfully!");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to pair TV.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full bg-[#080B16] text-[#F8FAFC] flex items-center justify-center p-4">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-32 left-1/4 size-96 rounded-full bg-[#6366F1]/20 blur-[130px]" />
        <div className="absolute -bottom-32 right-1/4 size-96 rounded-full bg-[#06B6D4]/20 blur-[130px]" />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#263451] bg-[#0D1426]/95 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-[#6366F1]/25 to-[#06B6D4]/25 border border-cyan-500/30">
            <Logo variant="icon" size={24} glow alt="TuneX" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-white">Pair TuneX TV</h1>
            <p className="text-xs text-[#8291AA]">Connect your TV securely to your TuneX account</p>
          </div>
        </div>

        {pairedDeviceName ? (
          <div className="space-y-5 text-center py-4">
            <CheckCircle2 className="mx-auto size-12 text-emerald-400" />
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">{pairedDeviceName} Connected</h2>
              <p className="text-xs text-slate-300">
                Your TV is now paired and ready. Use TuneX on this device to control TV playback.
              </p>
            </div>
            <Button
              onClick={() => router.push("/")}
              className="w-full rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold"
            >
              Back to TuneX Player
            </Button>
          </div>
        ) : (
          <form onSubmit={handleClaim} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="pairing-code" className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                TV Pairing Code
              </label>
              <Input
                id="pairing-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="XXXX-XXXX"
                required
                className="h-12 bg-[#080B16] border-[#263451] font-mono text-center text-lg tracking-widest text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tv-name" className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                TV Name
              </label>
              <Input
                id="tv-name"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="Living Room TV"
                maxLength={64}
                className="h-11 bg-[#080B16] border-[#263451] text-white"
              />
            </div>

            {currentSong && (
              <label className="flex items-start gap-3 rounded-2xl border border-[#263451] bg-[#111A32]/60 p-3 cursor-pointer">
                <Checkbox
                  checked={transferPlayback}
                  onCheckedChange={(v) => setTransferPlayback(Boolean(v))}
                  className="mt-0.5"
                />
                <span className="text-xs text-slate-300">
                  Transfer <strong className="text-white">{currentSong.title}</strong> to TV without restarting
                </span>
              </label>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                <ShieldAlert className="size-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting || !code.trim()}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Pairing TV...
                </>
              ) : (
                <>
                  <Tv className="mr-2 size-4" />
                  Pair &amp; Connect TV
                </>
              )}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function PairTvPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080B16] grid place-items-center text-cyan-300">
          <Loader2 className="size-6 animate-spin" />
        </div>
      }
    >
      <PairTvContent />
    </Suspense>
  );
}
