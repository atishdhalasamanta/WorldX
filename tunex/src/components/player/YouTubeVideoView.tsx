"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2, Play } from "lucide-react";
import type { Song } from "@/lib/playerStore";

type YouTubeVideoViewProps = {
  song: Song;
  isPlaying: boolean;
  onError: () => void;
  onLoadingChange: (loading: boolean) => void;
  error: boolean;
  loading: boolean;
  onEnded?: () => void;
};

export function YouTubeVideoView({
  song,
  isPlaying,
  onError,
  onLoadingChange,
  error,
  loading,
  onEnded,
}: YouTubeVideoViewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframeReady, setIframeReady] = useState(false);

  const videoId = song.youtube_video_id || (song.videoUrl
    ? song.videoUrl.match(/[?&]v=([^&]+)/)?.[1] || song.videoUrl.replace("https://youtu.be/", "").split("?")[0]
    : null);
  const embedUrl = videoId
    ? `https://www.youtube.com/embed/${videoId}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1&origin=${typeof window !== "undefined" ? window.location.origin : ""}`
    : null;

  useEffect(() => {
    onLoadingChange(true);
  }, [song.id, videoId, onLoadingChange]);

  useEffect(() => {
    if (!iframeRef.current || !embedUrl) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data.event === "onReady") {
          setIframeReady(true);
          onLoadingChange(false);
        } else if (data.event === "onStateChange") {
          if (data.info === 1) {
            onLoadingChange(false);
          } else if (data.info === 0) {
            onEnded?.();
          }
        } else if (data.event === "onError") {
          onError();
          onLoadingChange(false);
        }
      } catch {
        // ignore non-JSON messages
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [embedUrl, onError, onLoadingChange, onEnded]);

  useEffect(() => {
    if (!iframeReady || !iframeRef.current || !embedUrl) return;

    const iframe = iframeRef.current;
    try {
      iframe.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: isPlaying ? "playVideo" : "pauseVideo" }),
        "*"
      );
    } catch {
      // ignore cross-origin errors
    }
  }, [iframeReady, embedUrl, isPlaying]);

  useEffect(() => {
    if (!iframeRef.current || !embedUrl) return;
    try {
      iframeRef.current.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: "mute" }),
        "*"
      );
    } catch {
      // ignore cross-origin errors
    }
  }, [embedUrl]);

  if (error) {
    return (
      <div className="relative w-full">
        <div
          aria-hidden
          className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-indigo-500/15 via-violet-500/10 to-cyan-500/10 blur-2xl"
        />
        <div className="relative mx-auto w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_30px_120px_rgba(0,0,0,0.55)]">
          <div className="relative aspect-video w-full">
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0a0a14] to-black p-6 text-center">
              <AlertCircle className="size-10 text-rose-300" />
              <p className="text-sm font-semibold text-tx-primary">Unable to load this video</p>
              <p className="max-w-sm text-xs text-tx-muted">
                The video stream is unavailable. Audio playback will continue in the background.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!embedUrl) {
    return (
      <div className="relative w-full">
        <div
          aria-hidden
          className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-indigo-500/15 via-violet-500/10 to-cyan-500/10 blur-2xl"
        />
        <div className="relative mx-auto w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_30px_120px_rgba(0,0,0,0.55)]">
          <div className="relative aspect-video w-full">
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0a0a14] to-black p-6 text-center">
              <Play className="size-10 text-tx-muted" />
              <p className="text-sm font-semibold text-tx-primary">No video available</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full">
      <div
        aria-hidden
        className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-indigo-500/15 via-violet-500/10 to-cyan-500/10 blur-2xl"
      />
      <div className="relative mx-auto w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_30px_120px_rgba(0,0,0,0.55)]">
        <div className="relative aspect-video w-full">
          <iframe
            ref={iframeRef}
            src={embedUrl}
            className="absolute inset-0 h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onLoad={() => {
              setIframeReady(true);
              onLoadingChange(false);
            }}
          />
          {loading && !error && !iframeReady && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
              <Loader2 className="size-10 animate-spin text-tx-muted" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
