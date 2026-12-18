"use client";

import { useCallback, useEffect, useState } from "react";

type FullscreenCapableElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

type FullscreenDocument = Document & {
  webkitExitFullscreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenElement?: Element | null;
  msFullscreenElement?: Element | null;
};

function getDocument(): FullscreenDocument | null {
  if (typeof document === "undefined") return null;
  return document as FullscreenDocument;
}

export function useBrowserFullscreen() {
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  useEffect(() => {
    const doc = getDocument();
    if (!doc) return;
    const update = () => {
      const native = !!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement);
      setIsNativeFullscreen(native);
    };
    update();
    const events = ["fullscreenchange", "webkitfullscreenchange", "msfullscreenchange"];
    events.forEach((e) => doc.addEventListener(e, update));
    return () => {
      events.forEach((e) => doc.removeEventListener(e, update));
    };
  }, []);

  const enter = useCallback(async (el: HTMLElement | null) => {
    const target = (el ?? document.documentElement) as FullscreenCapableElement;
    try {
      if (target.requestFullscreen) {
        await target.requestFullscreen();
      } else if (target.webkitRequestFullscreen) {
        await target.webkitRequestFullscreen();
      } else if (target.msRequestFullscreen) {
        await target.msRequestFullscreen();
      }
    } catch {
      // Silently fall back to application fullscreen.
    }
  }, []);

  const exit = useCallback(async () => {
    const doc = getDocument();
    if (!doc) return;
    try {
      if (doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      } else if (doc.msExitFullscreen) {
        await doc.msExitFullscreen();
      }
    } catch {
      // ignore
    }
  }, []);

  return { isNativeFullscreen, enter, exit };
}

export function isFullscreenSupported(): boolean {
  if (typeof document === "undefined") return false;
  const d = document as FullscreenDocument;
  return Boolean(
    d.fullscreenEnabled ||
      // Legacy webkit prefix
      // @ts-expect-error - vendor prefix legacy API
      d.webkitFullscreenEnabled,
  );
}
