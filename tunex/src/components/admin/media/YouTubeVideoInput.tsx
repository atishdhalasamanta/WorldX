"use client";

import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { X, RefreshCw } from "lucide-react";
import { MediaValidationStatus } from "./MediaValidationStatus";
import { ValidationState } from "./MediaSourceSelector";
import { isYouTubeUrl, getYouTubeId, getYouTubeThumbnailUrl } from "@/lib/video/youtube";

export interface YouTubeVideoInputProps {
  url: string;
  onUrlChange: (url: string) => void;
  onReady: (src: string, videoId: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}

export function YouTubeVideoInput({ url, onUrlChange, onReady, onError, disabled }: YouTubeVideoInputProps) {
  const [state, setState] = useState<ValidationState>("idle");
  const [message, setMessage] = useState<string>("");
  const validationAbortRef = useRef<AbortController | null>(null);
  const validateUrlRef = useRef<(raw: string) => Promise<void>>(async () => {});

  const validateUrl = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setState("idle");
      setMessage("");
      onReady("", "");
      return;
    }

    if (!isYouTubeUrl(trimmed)) {
      setState("error");
      setMessage("Invalid YouTube URL. Use youtube.com/watch?v=, youtu.be/, youtube.com/shorts/, or youtube.com/embed/");
      onError("Invalid YouTube URL");
      return;
    }

    const videoId = getYouTubeId(trimmed);
    if (!videoId) {
      setState("error");
      setMessage("Could not extract YouTube video ID");
      onError("Could not extract YouTube video ID");
      return;
    }

    if (validationAbortRef.current) {
      validationAbortRef.current.abort();
    }
    const controller = new AbortController();
    validationAbortRef.current = controller;

    setState("checking");
    setMessage("Checking YouTube video...");

    try {
      await new Promise<void>((resolve, reject) => {
        if (controller.signal.aborted) {
          reject(new Error("aborted"));
          return;
        }

        const timeout = setTimeout(() => {
          if (!controller.signal.aborted) {
            controller.abort();
            setState("error");
            setMessage("YouTube video check timed out");
            onError("YouTube video check timed out");
            reject(new Error("timeout"));
          }
        }, 15000);

        const img = new window.Image();
        img.crossOrigin = "anonymous";

        const handleLoad = () => {
          if (controller.signal.aborted) return;
          clearTimeout(timeout);
          setState("ready");
          setMessage("YouTube video ready");
          onReady(trimmed, videoId);
          resolve();
        };

        const handleError = () => {
          if (controller.signal.aborted) return;
          clearTimeout(timeout);
          setState("error");
          setMessage("Unable to load YouTube video. The video may be unavailable or restricted.");
          onError("Unable to load YouTube video");
          resolve();
        };

        img.addEventListener("load", handleLoad, { once: true });
        img.addEventListener("error", handleError, { once: true });
        img.src = getYouTubeThumbnailUrl(trimmed)!;

        controller.signal.addEventListener("abort", () => {
          img.removeEventListener("load", handleLoad);
          img.removeEventListener("error", handleError);
          img.src = "";
          clearTimeout(timeout);
        });
      });
    } catch (err) {
      if ((err as Error).message === "aborted" || (err as Error).message === "timeout") return;
      setState("error");
      setMessage("Unexpected error validating YouTube video");
      onError("Unexpected error validating YouTube video");
    }
  };

  useEffect(() => {
    validateUrlRef.current = validateUrl;
  });

  useEffect(() => {
    return () => {
      if (validationAbortRef.current) {
        validationAbortRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (url !== undefined) {
        validateUrlRef.current(url);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [url]);

  const thumbnailUrl = url.trim() && state === "ready" ? getYouTubeThumbnailUrl(url) : null;
  const videoId = url.trim() ? getYouTubeId(url) : null;

  return (
    <div className="space-y-2">
      <div className="relative">
        <svg className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-rose-400/70" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
        <Input
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=VIDEO_ID"
          disabled={disabled}
          className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
        />
        {url && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              onUrlChange("");
              setState("idle");
              setMessage("");
            }}
            className="absolute right-1 top-1/2 size-7 -translate-y-1/2 text-violet-300/70 hover:text-tx-hover"
          >
            <X className="size-3.5" />
          </Button>
        )}
      </div>
      {state !== "idle" && (
        <div className="flex items-center justify-between">
          <MediaValidationStatus state={state} message={message} />
          {state === "error" && url && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => validateUrl(url)}
              className="h-7 gap-1 text-xs text-violet-300/70 hover:text-tx-hover"
            >
              <RefreshCw className="size-3" />
              Retry
            </Button>
          )}
        </div>
      )}
      {thumbnailUrl && videoId && (
        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-white/5">
          {/* eslint-disable-next-line @next/next/no-img-element -- external YouTube thumbnail, not a site asset */}
          <img
            src={thumbnailUrl}
            alt="YouTube thumbnail preview"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <div className="flex items-center gap-2 rounded-full bg-rose-600/90 px-4 py-2 text-xs font-bold text-tx-primary shadow-lg">
              <svg className="size-4 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              YouTube
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
