"use client";

import { useEffect, useRef, useState } from "react";
import { TvPlaybackStage } from "@/components/connect/TvPlaybackStage";
import type { ConnectSongDTO } from "@/lib/connect/types";
import type { RepeatMode } from "@/lib/playerStore";

const CAST_RECEIVER_SDK_URL =
  "https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js";
const TUNEX_CAST_NAMESPACE = "urn:x-cast:com.tunex.connect";

interface CastReceiverGlobal {
  framework: {
    CastReceiverContext: {
      getInstance: () => {
        getPlayerManager: () => CastPlayerManager;
        addCustomMessageListener: (
          namespace: string,
          listener: (event: { data: Record<string, unknown> }) => void
        ) => void;
        sendCustomMessage: (namespace: string, senderId: string | undefined, message: unknown) => void;
        start: (options?: Record<string, unknown>) => void;
      };
    };
    events: {
      EventType: {
        PLAYER_LOAD_COMPLETE: string;
        PLAY: string;
        PAUSE: string;
        TIME_UPDATE: string;
        MEDIA_FINISHED: string;
      };
    };
  };
}

interface CastPlayerManager {
  getCurrentTimeSec: () => number;
  getDurationSec: () => number;
  getMediaInformation: () => {
    customData?: Record<string, unknown>;
    metadata?: {
      title?: string;
      artist?: string;
      albumName?: string;
      images?: Array<{ url?: string }>;
    };
  } | null;
  play: () => void;
  pause: () => void;
  seek: (timeSec: number) => void;
  addEventListener: (event: string, listener: () => void) => void;
}

export default function TuneXCastWebReceiverPage() {
  const [currentSong, setCurrentSong] = useState<ConnectSongDTO | null>(null);
  const [queueSongs, setQueueSongs] = useState<ConnectSongDTO[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  const playerManagerRef = useRef<CastPlayerManager | null>(null);

  useEffect(() => {
    let cancelled = false;

    const initCastReceiver = () => {
      const castNs = (window as unknown as { cast?: CastReceiverGlobal }).cast;
      if (!castNs?.framework?.CastReceiverContext || cancelled) return;

      const context = castNs.framework.CastReceiverContext.getInstance();
      const playerManager = context.getPlayerManager();
      playerManagerRef.current = playerManager;

      const { EventType } = castNs.framework.events;

      const syncFromMediaInfo = () => {
        const media = playerManager.getMediaInformation();
        const custom = media?.customData;
        const meta = media?.metadata;
        if (meta || custom) {
          setCurrentSong({
            id: String(custom?.songId || "cast-track"),
            title: meta?.title || "TuneX Track",
            artist: meta?.artist || "TuneX",
            album: meta?.albumName ?? null,
            image: meta?.images?.[0]?.url || "",
            lyrics: typeof custom?.lyrics === "string" ? custom.lyrics : null,
            lyricsType: (custom?.lyricsType as "lrc" | "plain" | null) ?? null,
            romanizedLyrics:
              typeof custom?.romanizedLyrics === "string" ? custom.romanizedLyrics : null,
          });
          if (Array.isArray(custom?.queue)) {
            setQueueSongs(custom.queue as ConnectSongDTO[]);
          }
          if (typeof custom?.isShuffle === "boolean") setIsShuffle(custom.isShuffle);
          if (custom?.repeatMode === "off" || custom?.repeatMode === "all" || custom?.repeatMode === "one") {
            setRepeatMode(custom.repeatMode);
          }
        }
        setDuration(playerManager.getDurationSec() || 0);
      };

      playerManager.addEventListener(EventType.PLAYER_LOAD_COMPLETE, () => {
        syncFromMediaInfo();
        setIsPlaying(true);
      });
      playerManager.addEventListener(EventType.PLAY, () => setIsPlaying(true));
      playerManager.addEventListener(EventType.PAUSE, () => setIsPlaying(false));
      playerManager.addEventListener(EventType.TIME_UPDATE, () => {
        setCurrentTime(playerManager.getCurrentTimeSec() || 0);
        const dur = playerManager.getDurationSec();
        if (dur > 0) setDuration(dur);
      });
      playerManager.addEventListener(EventType.MEDIA_FINISHED, () => {
        setIsPlaying(false);
        context.sendCustomMessage(TUNEX_CAST_NAMESPACE, undefined, {
          type: "TUNEX_MEDIA_ENDED",
        });
      });

      context.addCustomMessageListener(TUNEX_CAST_NAMESPACE, (event) => {
        const data = event.data;
        if (data?.type === "TUNEX_SYNC_STATE") {
          if (data.song) setCurrentSong(data.song as ConnectSongDTO);
          if (Array.isArray(data.queue)) setQueueSongs(data.queue as ConnectSongDTO[]);
          if (typeof data.isShuffle === "boolean") setIsShuffle(data.isShuffle);
          if (data.repeatMode === "off" || data.repeatMode === "all" || data.repeatMode === "one") {
            setRepeatMode(data.repeatMode);
          }
        }
      });

      context.start({
        disableIdleTimeout: false,
        maxInactivity: 3600,
      });
    };

    const existing = document.querySelector(`script[src="${CAST_RECEIVER_SDK_URL}"]`);
    if (existing) {
      initCastReceiver();
    } else {
      const script = document.createElement("script");
      script.src = CAST_RECEIVER_SDK_URL;
      script.async = true;
      script.onload = initCastReceiver;
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <TvPlaybackStage
      deviceName="Google Cast Web Receiver"
      currentSong={currentSong}
      queueSongs={queueSongs}
      isPlaying={isPlaying}
      currentTime={currentTime}
      duration={duration}
      volume={100}
      isMuted={false}
      isShuffle={isShuffle}
      repeatMode={repeatMode}
      onTogglePlay={() => {
        if (isPlaying) playerManagerRef.current?.pause();
        else playerManagerRef.current?.play();
      }}
      onNext={() => {}}
      onPrevious={() => {
        playerManagerRef.current?.seek(0);
      }}
      onSeek={(t) => {
        playerManagerRef.current?.seek(t);
        setCurrentTime(t);
      }}
      onToggleMute={() => {}}
    />
  );
}
