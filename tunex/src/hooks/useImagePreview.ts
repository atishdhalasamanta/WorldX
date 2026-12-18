"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { ImageSource, ImageValidationOptions } from "@/types/image";

const DEFAULT_VALIDATION: ImageValidationOptions = {
  maxSizeMB: 10,
  allowedTypes: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
  ],
};

export function useImagePreview(
  initialSource: ImageSource = {},
  validationOptions: ImageValidationOptions = DEFAULT_VALIDATION
) {
  const [preview, setPreview] = useState<string | null>(() => {
    if (initialSource.filePreview) return initialSource.filePreview;
    if (initialSource.cloudinaryUrl) return initialSource.cloudinaryUrl;
    if (initialSource.url && initialSource.url.trim()) return initialSource.url.trim();
    if (initialSource.existingUrl && initialSource.existingUrl.trim()) {
      return initialSource.existingUrl.trim();
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const sourceRef = useRef<ImageSource>(initialSource);

  const validation = { ...DEFAULT_VALIDATION, ...validationOptions };

  const validateFile = useCallback(
    (file: File): string | null => {
      if (
        validation.allowedTypes &&
        !validation.allowedTypes.includes(file.type)
      ) {
        return `Invalid format: ${file.type}. Allowed: ${validation.allowedTypes.join(", ")}`;
      }
      if (
        validation.maxSizeMB &&
        file.size > validation.maxSizeMB * 1024 * 1024
      ) {
        return `File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: ${validation.maxSizeMB}MB`;
      }
      return null;
    },
    [validation.allowedTypes, validation.maxSizeMB]
  );

  const revokeObjectUrl = useCallback(() => {
    if (objectUrlRef.current && objectUrlRef.current.startsWith("blob:")) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeObjectUrl();
    };
  }, [revokeObjectUrl]);

  const setFile = useCallback(
    (file: File | null) => {
      setError(null);
      revokeObjectUrl();

      if (!file) {
        // If file removed, show URL preview if valid URL is present, otherwise clear preview
        const currentUrl = sourceRef.current.url?.trim();
        if (currentUrl) {
          setPreview(currentUrl);
        } else {
          setPreview(null);
        }
        return null;
      }

      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        return null;
      }

      const url = URL.createObjectURL(file);
      objectUrlRef.current = url;
      setPreview(url);
      return file;
    },
    [validateFile, revokeObjectUrl]
  );

  const setUrl = useCallback(
    (url: string) => {
      setError(null);

      const trimmed = url.trim();
      if (!trimmed) {
        // Explicitly cleared by user: clear preview (unless a local file is currently selected)
        if (objectUrlRef.current) {
          setPreview(objectUrlRef.current);
        } else {
          setPreview(null);
        }
        return;
      }

      setIsLoading(true);
      const img = new Image();

      img.onload = () => {
        setIsLoading(false);
        setPreview(trimmed);
      };

      img.onerror = () => {
        setIsLoading(false);
        setError("Failed to load image from URL");
        // Still keep the URL as preview attempt unless completely invalid
        setPreview(trimmed);
      };

      img.src = trimmed;
    },
    []
  );

  const remove = useCallback(() => {
    revokeObjectUrl();
    setPreview(null);
    setError(null);
    setIsLoading(false);
    sourceRef.current = {};
  }, [revokeObjectUrl]);

  const updateSource = useCallback(
    (source: ImageSource) => {
      sourceRef.current = source;
      if (source.file) {
        setFile(source.file);
      } else if (source.url && source.url.trim()) {
        setPreview(source.url.trim());
      } else if (source.existingUrl && source.existingUrl.trim()) {
        setPreview(source.existingUrl.trim());
      } else {
        setPreview(null);
      }
    },
    [setFile]
  );

  return {
    preview,
    isLoading,
    error,
    setFile,
    setUrl,
    remove,
    updateSource,
    validateFile,
  };
}
