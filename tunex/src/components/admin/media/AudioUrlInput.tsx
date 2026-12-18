"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Link2, X, RefreshCw } from "lucide-react";
import { MediaValidationStatus } from "./MediaValidationStatus";
import { ValidationState } from "./MediaSourceSelector";

export type AudioUrlValidationResult = {
  valid: boolean;
  duration: number | null;
};

export interface AudioUrlInputProps {
  url: string;
  onUrlChange: (url: string) => void;
  onReady: (result: AudioUrlValidationResult) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}

export function isValidAudioUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function AudioUrlInput({
  url,
  onUrlChange,
  onReady,
  onError,
  disabled,
}: AudioUrlInputProps) {
  const [state, setState] = useState<ValidationState>("idle");
  const [message, setMessage] = useState<string>("");
  const [duration, setDuration] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const validationAbortRef = useRef<AbortController | null>(null);
  const hasSettledRef = useRef(false);

  const validateUrl = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) {
        setState("idle");
        setMessage("");
        setDuration(null);
        hasSettledRef.current = false;
        onReady({ valid: false, duration: null });
        return;
      }

      if (!isValidAudioUrl(trimmed)) {
        setState("error");
        setMessage("Please enter a valid HTTP/HTTPS audio URL.");
        setDuration(null);
        hasSettledRef.current = true;
        onError("Please enter a valid HTTP/HTTPS audio URL.");
        onReady({ valid: false, duration: null });
        return;
      }

      if (validationAbortRef.current) {
        validationAbortRef.current.abort();
      }
      const controller = new AbortController();
      validationAbortRef.current = controller;

      setState("checking");
      setMessage("Checking audio...");
      setDuration(null);
      hasSettledRef.current = false;

      const audio = new Audio();
      audioRef.current = audio;
      audio.preload = "metadata";
      audio.crossOrigin = "anonymous";

      let settled = false;
      const cleanupAudio = () => {
        if (!settled) {
          settled = true;
          audio.pause();
          audio.removeAttribute("src");
          audio.load();
        }
      };

      const timeout = setTimeout(() => {
        if (!settled && !controller.signal.aborted) {
          cleanupAudio();
          if (!hasSettledRef.current) {
            hasSettledRef.current = true;
            setState("ready");
            setMessage("Audio URL connected (playback metadata unavailable)");
            onReady({ valid: true, duration: null });
          }
        }
      }, 15000);

      try {
        await new Promise<void>((resolve, reject) => {
          if (controller.signal.aborted) {
            clearTimeout(timeout);
            return reject(new Error("aborted"));
          }

          const handleLoadedMetadata = () => {
            if (controller.signal.aborted) return;
            clearTimeout(timeout);
            settled = true;
            const dur = audio.duration;
            if (Number.isFinite(dur) && dur > 0) {
              const seconds = Math.round(dur);
              setDuration(seconds);
              setState("ready");
              setMessage(`Audio ready — ${formatDuration(seconds)}`);
              if (!hasSettledRef.current) {
                hasSettledRef.current = true;
              }
              onReady({ valid: true, duration: seconds });
            } else {
              if (!hasSettledRef.current) {
                hasSettledRef.current = true;
                setState("ready");
                setMessage("Audio URL connected (duration unavailable)");
                onReady({ valid: true, duration: null });
              }
            }
            resolve();
          };

          const handleError = () => {
            if (controller.signal.aborted) return;
            clearTimeout(timeout);
            settled = true;
            const msg =
              "Audio playback could not be previewed in this browser, but the URL is valid and can still be published.";
            if (!hasSettledRef.current) {
              hasSettledRef.current = true;
              setState("ready");
              setMessage(msg);
              onReady({ valid: true, duration: null });
            }
          };

          audio.addEventListener("loadedmetadata", handleLoadedMetadata, {
            once: true,
          });
          audio.addEventListener("error", handleError, { once: true });
          audio.src = trimmed;
          audio.load();

          controller.signal.addEventListener("abort", () => {
            audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
            audio.removeEventListener("error", handleError);
            cleanupAudio();
            clearTimeout(timeout);
            reject(new Error("aborted"));
          });
        });
      } catch (err) {
        if ((err as Error).message === "aborted") return;
        clearTimeout(timeout);
        if (!hasSettledRef.current) {
          hasSettledRef.current = true;
          setState("ready");
          setMessage("Audio URL connected (playback metadata unavailable)");
          onReady({ valid: true, duration: null });
        }
      }
    },
    [onReady, onError],
  );

  useEffect(() => {
    return () => {
      if (validationAbortRef.current) {
        validationAbortRef.current.abort();
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute("src");
        audioRef.current.load();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (url !== undefined) {
        validateUrl(url);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [url, validateUrl]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <Link2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tx-muted" />
        <Input
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder="https://example.com/song.mp3"
          disabled={disabled}
          className="pl-9 bg-white/5 border-white/10 text-tx-primary placeholder:text-tx-muted"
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
              setDuration(null);
              hasSettledRef.current = false;
            }}
            className="absolute right-1 top-1/2 size-7 -translate-y-1/2 text-tx-muted hover:text-tx-hover"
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
              className="h-7 gap-1 text-xs text-tx-muted hover:text-tx-hover"
            >
              <RefreshCw className="size-3" />
              Retry
            </Button>
          )}
        </div>
      )}
      {duration !== null && duration > 0 && (
        <p className="text-xs text-emerald-400">
          Detected duration: {formatDuration(duration)}
        </p>
      )}
    </div>
  );
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}
