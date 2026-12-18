"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Link2, X, RefreshCw } from "lucide-react";
import { MediaValidationStatus } from "./MediaValidationStatus";
import { ValidationState } from "./MediaSourceSelector";

export interface VideoUrlInputProps {
  url: string;
  onUrlChange: (url: string) => void;
  onReady: (src: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}

export function VideoUrlInput({ url, onUrlChange, onReady, onError, disabled }: VideoUrlInputProps) {
  const [state, setState] = useState<ValidationState>("idle");
  const [message, setMessage] = useState<string>("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const validationAbortRef = useRef<AbortController | null>(null);

  const validateUrl = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) {
        setState("idle");
        setMessage("");
        onReady("");
        return;
      }

      try {
        new URL(trimmed);
      } catch {
        setState("error");
        setMessage("Invalid URL format");
        onError("Invalid URL format");
        return;
      }

      if (!/^https?:\/\//i.test(trimmed)) {
        setState("error");
        setMessage("URL must start with http:// or https://");
        onError("URL must start with http:// or https://");
        return;
      }

      if (validationAbortRef.current) {
        validationAbortRef.current.abort();
      }
      const controller = new AbortController();
      validationAbortRef.current = controller;

      setState("checking");
      setMessage("Checking video...");

      const video = document.createElement("video");
      videoRef.current = video;
      video.preload = "metadata";
      video.crossOrigin = "anonymous";

      let settled = false;
      const cleanup = () => {
        if (!settled) {
          settled = true;
          video.pause();
          video.removeAttribute("src");
          video.load();
        }
      };

      const timeout = setTimeout(() => {
        if (!settled && !controller.signal.aborted) {
          cleanup();
          setState("error");
          setMessage("Video validation timed out");
          onError("Video validation timed out");
        }
      }, 20000);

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
            setState("ready");
            setMessage("Video ready");
            onReady(trimmed);
            resolve();
          };

          const handleError = () => {
            if (controller.signal.aborted) return;
            clearTimeout(timeout);
            settled = true;
            let msg = "This video URL could not be loaded.";
            if (video.error) {
              switch (video.error.code) {
                case MediaError.MEDIA_ERR_ABORTED:
                  msg = "Video loading was aborted.";
                  break;
                case MediaError.MEDIA_ERR_NETWORK:
                  msg = "Network error while loading video.";
                  break;
                case MediaError.MEDIA_ERR_DECODE:
                  msg = "Video decoding failed. Unsupported format or corrupt file.";
                  break;
                case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
                  msg = "The server does not allow browser playback, or the format is not supported.";
                  break;
                default:
                  msg = `Video error code ${video.error.code}`;
              }
            }
            setState("error");
            setMessage(msg);
            onError(msg);
            resolve();
          };

          video.addEventListener("loadedmetadata", handleLoadedMetadata, { once: true });
          video.addEventListener("error", handleError, { once: true });
          video.src = trimmed;
          video.load();

          controller.signal.addEventListener("abort", () => {
            video.removeEventListener("loadedmetadata", handleLoadedMetadata);
            video.removeEventListener("error", handleError);
            cleanup();
            clearTimeout(timeout);
            reject(new Error("aborted"));
          });
        });
      } catch (err) {
        if ((err as Error).message === "aborted") return;
        clearTimeout(timeout);
        setState("error");
        setMessage("Unexpected error validating video");
        onError("Unexpected error validating video");
      }
    },
    [onReady, onError]
  );

  useEffect(() => {
    return () => {
      if (validationAbortRef.current) {
        validationAbortRef.current.abort();
      }
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.removeAttribute("src");
        videoRef.current.load();
        videoRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (url !== undefined) {
        validateUrl(url);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [url, validateUrl]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <Link2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" />
        <Input
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder="https://example.com/video.mp4"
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
    </div>
  );
}
