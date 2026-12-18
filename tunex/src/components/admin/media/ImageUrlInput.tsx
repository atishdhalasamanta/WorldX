"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Link2, X, RefreshCw } from "lucide-react";
import { MediaValidationStatus } from "./MediaValidationStatus";
import { ValidationState } from "./MediaSourceSelector";

export interface ImageUrlInputProps {
  url: string;
  onUrlChange: (url: string) => void;
  onReady: (src: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
  aspectRatio?: string;
}

export function ImageUrlInput({
  url,
  onUrlChange,
  onReady,
  onError,
  disabled,
  aspectRatio = "aspect-video",
}: ImageUrlInputProps) {
  const [state, setState] = useState<ValidationState>("idle");
  const [message, setMessage] = useState<string>("");
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const validationAbortRef = useRef<boolean>(false);

  const validateUrl = useCallback(
    async (raw: string) => {
      validationAbortRef.current = false;
      const trimmed = raw.trim();
      if (!trimmed) {
        setState("idle");
        setMessage("");
        setPreviewSrc(null);
        setDimensions(null);
        onReady("");
        return;
      }

      try {
        new URL(trimmed);
      } catch {
        setState("error");
        setMessage("Invalid URL format");
        setPreviewSrc(null);
        setDimensions(null);
        onError("Invalid URL format");
        return;
      }

      if (!/^https?:\/\//i.test(trimmed)) {
        setState("error");
        setMessage("URL must start with http:// or https://");
        setPreviewSrc(null);
        setDimensions(null);
        onError("URL must start with http:// or https://");
        return;
      }

      setState("checking");
      setMessage("Loading image...");
      setPreviewSrc(null);
      setDimensions(null);

      const img = new window.Image();
      imageRef.current = img;

      const timeout = setTimeout(() => {
        if (!validationAbortRef.current) {
          validationAbortRef.current = true;
          setState("error");
          setMessage("Image loading timed out");
          setPreviewSrc(null);
          setDimensions(null);
          onError("Image loading timed out");
        }
      }, 20000);

      img.onload = () => {
        if (validationAbortRef.current) return;
        clearTimeout(timeout);
        setPreviewSrc(trimmed);
        setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
        setState("ready");
        setMessage("Image ready");
        onReady(trimmed);
      };

      img.onerror = () => {
        if (validationAbortRef.current) return;
        clearTimeout(timeout);
        setState("error");
        setMessage("Unable to load this image URL");
        setPreviewSrc(null);
        setDimensions(null);
        onError("Unable to load this image URL");
      };

      img.src = trimmed;
    },
    [onReady, onError]
  );

  useEffect(() => {
    return () => {
      validationAbortRef.current = true;
      if (imageRef.current) {
        imageRef.current.onload = null;
        imageRef.current.onerror = null;
        imageRef.current = null;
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
    <div className="space-y-3">
      <div className="relative">
        <Link2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tx-muted" />
        <Input
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder="https://example.com/cover.jpg"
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
              setPreviewSrc(null);
              setDimensions(null);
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
      {previewSrc && (
        <div className={`relative ${aspectRatio} w-full overflow-hidden rounded-xl border border-white/10 bg-white/5`}>
          <SafeImage
            src={previewSrc}
            alt="Preview"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
            unoptimized
          />
          {dimensions && (
            <div className="absolute bottom-2 right-2 rounded-lg bg-black/60 px-2 py-1 text-[10px] text-tx-primary backdrop-blur-sm">
              {dimensions.width} x {dimensions.height}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
