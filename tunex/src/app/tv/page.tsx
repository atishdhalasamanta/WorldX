"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { RefreshCw, ShieldCheck, Smartphone, Tv } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { TvPlaybackStage } from "@/components/connect/TvPlaybackStage";
import type { ConnectPlaybackSessionDTO } from "@/lib/connect/types";

const TV_CREDENTIALS_KEY = "tunex_tv_receiver_credentials";

interface StoredTvCredentials {
  deviceId: string;
  receiverSecret: string;
  accountName?: string;
}

export default function TuneXTVReceiverPage() {
  const [credentials, setCredentials] = useState<StoredTvCredentials | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.sessionStorage.getItem(TV_CREDENTIALS_KEY);
      return raw ? (JSON.parse(raw) as StoredTvCredentials) : null;
    } catch {
      return null;
    }
  });

  const [pairing, setPairing] = useState<{
    code: string;
    formattedCode: string;
    expiresAt: string;
    qrDataUrl: string;
    tvPollSecret: string;
    expired: boolean;
  } | null>(null);
  const [pairingError, setPairingError] = useState<string | null>(null);
  const [countdownSec, setCountdownSec] = useState<number>(0);

  const [session, setSession] = useState<ConnectPlaybackSessionDTO | null>(null);
  const [deviceName, setDeviceName] = useState("TuneX Smart TV");
  const [disconnectMessage, setDisconnectMessage] = useState<string | null>(null);
  const [localTime, setLocalTime] = useState(0);
  const [localDuration, setLocalDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement>(null);
  const lastLoadedSongUrlRef = useRef<string | null>(null);
  const lastAppliedVersionRef = useRef<number>(0);

  const createNewPairingCode = useCallback(async () => {
    try {
      const res = await fetch("/api/connect/pairing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceName: "TuneX Smart TV",
          deviceType: "tv",
          platform: typeof navigator !== "undefined" ? navigator.platform || "Smart TV" : "Smart TV",
        }),
      });
      const data = (await res.json()) as {
        success: boolean;
        code?: string;
        formattedCode?: string;
        expiresAt?: string;
        qrPath?: string;
        tvPollSecret?: string;
        error?: string;
      };
      if (!res.ok || !data.success || !data.code || !data.qrPath || !data.tvPollSecret || !data.expiresAt) {
        throw new Error(data.error || "Unable to create pairing QR code.");
      }

      const fullPairUrl = `${window.location.origin}${data.qrPath}`;
      const qrDataUrl = await QRCode.toDataURL(fullPairUrl, {
        width: 320,
        margin: 2,
        color: {
          dark: "#080B16",
          light: "#F8FAFC",
        },
      });

      setPairingError(null);
      setPairing({
        code: data.code,
        formattedCode: data.formattedCode || data.code,
        expiresAt: data.expiresAt,
        qrDataUrl,
        tvPollSecret: data.tvPollSecret,
        expired: false,
      });
    } catch (err) {
      setPairingError(err instanceof Error ? err.message : "Failed to initialize TV pairing.");
    }
  }, []);

  // Initialize QR pairing when not paired
  useEffect(() => {
    if (credentials) return;
    const raf = requestAnimationFrame(() => {
      void createNewPairingCode();
    });
    return () => cancelAnimationFrame(raf);
  }, [credentials, createNewPairingCode]);

  // Countdown timer for pairing expiration
  useEffect(() => {
    if (!pairing || credentials) return;
    const updateTimer = () => {
      const diff = Math.max(0, Math.floor((new Date(pairing.expiresAt).getTime() - Date.now()) / 1000));
      setCountdownSec(diff);
      if (diff === 0 && !pairing.expired) {
        setPairing((p) => (p ? { ...p, expired: true } : null));
      }
    };
    updateTimer();
    const timer = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(timer);
  }, [pairing, credentials]);

  // Poll pairing status while pending
  useEffect(() => {
    if (!pairing || pairing.expired || credentials) return;
    let cancelled = false;

    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/connect/pairing?code=${encodeURIComponent(pairing.code)}`, {
          headers: { "x-tunex-tv-poll-secret": pairing.tvPollSecret },
          cache: "no-store",
        });
        const data = (await res.json()) as {
          status?: string;
          deviceId?: string;
          receiverSecret?: string;
          pairedAccount?: { displayName?: string };
        };
        if (cancelled) return;

        if (data.status === "expired") {
          setPairing((p) => (p ? { ...p, expired: true } : null));
          return;
        }
        if (data.status === "claimed" && data.deviceId && data.receiverSecret) {
          const nextCreds: StoredTvCredentials = {
            deviceId: data.deviceId,
            receiverSecret: data.receiverSecret,
            accountName: data.pairedAccount?.displayName,
          };
          try {
            window.sessionStorage.setItem(TV_CREDENTIALS_KEY, JSON.stringify(nextCreds));
          } catch {}
          setDisconnectMessage(null);
          setCredentials(nextCreds);
          setPairing(null);
        }
      } catch {
        // transient network error; retry on next poll
      }
    }, 2000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [pairing, credentials]);

  const clearPairAndReset = useCallback((reason?: string) => {
    try {
      audioRef.current?.pause();
    } catch {}
    lastLoadedSongUrlRef.current = null;
    try {
      window.sessionStorage.removeItem(TV_CREDENTIALS_KEY);
    } catch {}
    setSession(null);
    setCredentials(null);
    if (reason) setDisconnectMessage(reason);
  }, []);

  // Poll paired TV session state every 1.5s
  useEffect(() => {
    if (!credentials) return;
    let cancelled = false;

    const fetchState = async () => {
      try {
        const res = await fetch("/api/connect/tv/state", {
          headers: {
            "x-tunex-device-id": credentials.deviceId,
            "x-tunex-receiver-secret": credentials.receiverSecret,
          },
          cache: "no-store",
        });

        if (res.status === 401 || res.status === 403) {
          if (!cancelled) {
            clearPairAndReset("This TV was disconnected from your TuneX account.");
          }
          return;
        }

        const data = (await res.json()) as {
          success: boolean;
          device?: { deviceName: string };
          session?: ConnectPlaybackSessionDTO | null;
        };

        if (!cancelled && data.success) {
          if (data.device?.deviceName) setDeviceName(data.device.deviceName);
          setSession(data.session ?? null);
        }
      } catch {
        // tolerate temporary network loss and retry
      }
    };

    void fetchState();
    const timer = window.setInterval(fetchState, 1500);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [credentials, clearPairAndReset]);

  // Synchronize <audio> element on TV with authoritative Connect session
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !session) return;

    const targetVol = session.isMuted ? 0 : Math.max(0, Math.min(1, session.volume / 100));
    audio.volume = targetVol;
    audio.muted = session.isMuted;

    const streamUrl = session.currentSong?.streamUrl || null;
    const versionChanged = session.stateVersion !== lastAppliedVersionRef.current;

    if (streamUrl && streamUrl !== lastLoadedSongUrlRef.current) {
      const sameSongRefresh =
        lastLoadedSongUrlRef.current?.split("?")[0] === streamUrl.split("?")[0];
      lastLoadedSongUrlRef.current = streamUrl;
      if (!sameSongRefresh) {
        audio.src = streamUrl;
        const seekTo = session.playbackPosition || 0;
        const applyInitialSeek = () => {
          if (seekTo > 0) {
            try {
              audio.currentTime = seekTo;
            } catch {}
          }
          if (session.isPlaying) {
            audio.play().catch(() => {});
          }
        };
        if (audio.readyState >= 1) {
          applyInitialSeek();
        } else {
          audio.addEventListener("loadedmetadata", applyInitialSeek, { once: true });
        }
      }
    } else if (versionChanged) {
      const drift = Math.abs((audio.currentTime || 0) - session.playbackPosition);
      if (drift > 2.2) {
        try {
          audio.currentTime = session.playbackPosition;
        } catch {}
      }
    }

    lastAppliedVersionRef.current = session.stateVersion;

    if (session.isPlaying && streamUrl) {
      if (audio.paused) {
        audio.play().catch(() => {});
      }
    } else if (!audio.paused) {
      audio.pause();
    }
  }, [session]);

  const reportTvPatch = useCallback(
    async (patch: { playbackPosition?: number; isPlaying?: boolean; ended?: boolean }) => {
      if (!credentials || !session) return;
      try {
        const res = await fetch("/api/connect/tv/state", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-tunex-device-id": credentials.deviceId,
            "x-tunex-receiver-secret": credentials.receiverSecret,
          },
          body: JSON.stringify({
            sessionId: session.id,
            expectedVersion: session.stateVersion,
            ...patch,
          }),
        });
        if (res.status === 401 || res.status === 403) {
          clearPairAndReset("This TV was disconnected from your TuneX account.");
          return;
        }
        const data = (await res.json()) as { success: boolean; session?: ConnectPlaybackSessionDTO };
        if (data.success && data.session) {
          setSession(data.session);
        }
      } catch {
        // retry on next tick
      }
    },
    [credentials, session, clearPairAndReset]
  );

  // Report live TV playback position every 2s while playing
  useEffect(() => {
    if (!credentials || !session?.isPlaying) return;
    const timer = window.setInterval(() => {
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        void reportTvPatch({ playbackPosition: audio.currentTime, isPlaying: true });
      }
    }, 2000);
    return () => window.clearInterval(timer);
  }, [credentials, session?.isPlaying, reportTvPatch]);

  if (!credentials) {
    const mins = Math.floor(countdownSec / 60);
    const secs = countdownSec % 60;

    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[#060913] text-[#F8FAFC] flex flex-col items-center justify-center p-6 sm:p-12">
        <div className="pointer-events-none fixed inset-0">
          <div className="absolute -top-40 left-1/4 size-[34rem] rounded-full bg-[#6366F1]/20 blur-[150px]" />
          <div className="absolute -bottom-40 right-1/4 size-[34rem] rounded-full bg-[#06B6D4]/20 blur-[150px]" />
        </div>

        <div className="relative z-10 w-full max-w-4xl rounded-3xl border border-[#263451] bg-[#0D1426]/85 p-8 sm:p-12 backdrop-blur-2xl shadow-[0_30px_90px_rgba(0,0,0,0.85)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#263451] pb-6 mb-8">
            <div className="flex items-center gap-3">
              <Logo variant="icon" size={32} glow alt="TuneX" />
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-white">
                  TuneX Connect TV
                </h1>
                <p className="text-sm text-cyan-300/80">Pair this screen with your TuneX account</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold text-cyan-300">
              <ShieldCheck className="size-4" />
              Single-Use Encrypted Pairing
            </span>
          </div>

          {disconnectMessage && (
            <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
              {disconnectMessage}
            </div>
          )}

          {pairingError && (
            <div className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {pairingError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#263451] bg-[#080B16]/80 p-6">
              {pairing?.qrDataUrl && !pairing.expired ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pairing.qrDataUrl}
                  alt="Scan QR code to pair TV with TuneX"
                  className="size-64 rounded-2xl border-4 border-white shadow-[0_0_40px_rgba(6,182,212,0.25)]"
                />
              ) : (
                <div className="grid size-64 place-items-center rounded-2xl border border-dashed border-[#263451] text-center p-6">
                  <div className="space-y-3">
                    <Tv className="mx-auto size-10 text-cyan-400/60" />
                    <p className="text-sm font-semibold text-slate-300">
                      {pairing?.expired ? "Pairing code expired" : "Generating secure QR code..."}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => void createNewPairingCode()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <RefreshCw className="size-3.5" />
                Generate New Code
              </button>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
                  Or enter TV code on TuneX
                </p>
                <div className="rounded-2xl border border-indigo-500/30 bg-[#111A32]/80 px-6 py-4 text-center">
                  <span className="font-mono text-3xl sm:text-4xl font-black tracking-[0.22em] text-white">
                    {pairing?.formattedCode || "---- ----"}
                  </span>
                </div>
                <p className="text-xs font-mono text-slate-400">
                  {pairing?.expired
                    ? "Code expired — click Generate New Code."
                    : `Expires in ${mins}:${secs.toString().padStart(2, "0")}`}
                </p>
              </div>

              <ol className="space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-cyan-500/20 text-xs font-bold text-cyan-300">
                    1
                  </span>
                  <span>
                    Scan the QR code with your phone camera or open <code className="text-cyan-300">/connect/pair</code> while signed in to TuneX.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-300">
                    2
                  </span>
                  <span>
                    Confirm pairing to transfer your song, queue, and exact playback position to this TV.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-cyan-500/20 text-xs font-bold text-cyan-300">
                    3
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Smartphone className="size-4 text-cyan-400 shrink-0" />
                    Control playback from mobile, desktop, or your TV remote.
                  </span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        preload="auto"
        onTimeUpdate={() => {
          if (audioRef.current) setLocalTime(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
            setLocalDuration(audioRef.current.duration);
          }
        }}
        onEnded={() => {
          void reportTvPatch({ ended: true });
        }}
      />
      <TvPlaybackStage
        deviceName={deviceName}
        accountName={session?.pairedAccount?.displayName || credentials.accountName || null}
        currentSong={session?.currentSong ?? null}
        queueSongs={session?.queueSongs ?? []}
        isPlaying={Boolean(session?.isPlaying)}
        currentTime={localTime || session?.playbackPosition || 0}
        duration={localDuration || session?.currentSong?.duration || 0}
        volume={session?.volume ?? 100}
        isMuted={Boolean(session?.isMuted)}
        isShuffle={Boolean(session?.isShuffle)}
        repeatMode={session?.repeatMode ?? "off"}
        audioRef={audioRef}
        onTogglePlay={() => {
          if (!audioRef.current || !session) return;
          const nextPlaying = !session.isPlaying;
          if (nextPlaying) audioRef.current.play().catch(() => {});
          else audioRef.current.pause();
          void reportTvPatch({
            isPlaying: nextPlaying,
            playbackPosition: audioRef.current.currentTime || 0,
          });
        }}
        onNext={() => void reportTvPatch({ ended: true })}
        onPrevious={() => {
          if (audioRef.current) {
            audioRef.current.currentTime = 0;
            void reportTvPatch({ playbackPosition: 0 });
          }
        }}
        onSeek={(timeSec) => {
          if (audioRef.current) audioRef.current.currentTime = timeSec;
          setLocalTime(timeSec);
          void reportTvPatch({ playbackPosition: timeSec });
        }}
        onToggleMute={() => {
          if (!audioRef.current) return;
          audioRef.current.muted = !audioRef.current.muted;
        }}
        onDisconnect={() => clearPairAndReset("Disconnected from TV.")}
      />
    </>
  );
}
