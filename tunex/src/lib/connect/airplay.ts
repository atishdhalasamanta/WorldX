"use client";

import type { AirPlayAvailabilityState } from "@/lib/connect/types";

interface WebKitAirPlayMediaElement extends HTMLMediaElement {
  webkitShowPlaybackTargetPicker?: () => void;
  webkitCurrentPlaybackTargetIsWireless?: boolean;
}

interface WebKitPlaybackTargetAvailabilityEvent extends Event {
  availability?: "available" | "not-available";
}

export function detectAppleWebKitBrowser(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isAppleDevice = /Macintosh|iPhone|iPad|iPod/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|CriOS|FxiOS/i.test(ua);
  const hasWebKitPicker =
    typeof HTMLMediaElement !== "undefined" &&
    "webkitShowPlaybackTargetPicker" in HTMLMediaElement.prototype;
  return hasWebKitPicker && (isAppleDevice || isSafari);
}

export function getAirPlayUnsupportedExplanation(): string {
  if (typeof navigator === "undefined") {
    return "AirPlay is only available in Safari on Apple devices (macOS, iOS, or iPadOS).";
  }
  const ua = navigator.userAgent || "";
  if (/Macintosh|iPhone|iPad|iPod/i.test(ua)) {
    return "Your current browser does not expose WebKit AirPlay routing. Open TuneX in Safari or route audio from Apple Control Center -> AirPlay.";
  }
  return "AirPlay requires an Apple device (iPhone, iPad, or Mac) using Safari or system-level AirPlay routing.";
}

export function getInitialAirPlayState(): AirPlayAvailabilityState {
  const supportedBrowser = detectAppleWebKitBrowser();
  return {
    supportedBrowser,
    available: false,
    wirelessActive: false,
    instructions: supportedBrowser ? null : getAirPlayUnsupportedExplanation(),
  };
}

export function attachAirPlayListeners(
  mediaEl: HTMLMediaElement | null,
  onChange: (state: AirPlayAvailabilityState) => void
): () => void {
  const supportedBrowser = detectAppleWebKitBrowser();
  if (!mediaEl || !supportedBrowser) {
    onChange({
      supportedBrowser,
      available: false,
      wirelessActive: false,
      instructions: supportedBrowser ? null : getAirPlayUnsupportedExplanation(),
    });
    return () => {};
  }

  mediaEl.setAttribute("x-webkit-airplay", "allow");

  const webkitEl = mediaEl as WebKitAirPlayMediaElement;
  let available = false;
  let wirelessActive = Boolean(webkitEl.webkitCurrentPlaybackTargetIsWireless);

  const emit = () => {
    onChange({
      supportedBrowser: true,
      available,
      wirelessActive,
      instructions: available
        ? null
        : "No AirPlay receiver detected on this network yet. Ensure your Apple TV or AirPlay speaker is on the same Wi-Fi.",
    });
  };

  const handleAvailability = (event: Event) => {
    const targetEvent = event as WebKitPlaybackTargetAvailabilityEvent;
    available = targetEvent.availability === "available";
    emit();
  };

  const handleWirelessChange = () => {
    wirelessActive = Boolean(webkitEl.webkitCurrentPlaybackTargetIsWireless);
    emit();
  };

  mediaEl.addEventListener("webkitplaybacktargetavailabilitychanged", handleAvailability);
  mediaEl.addEventListener("webkitcurrentplaybacktargetiswirelesschanged", handleWirelessChange);
  emit();

  return () => {
    mediaEl.removeEventListener("webkitplaybacktargetavailabilitychanged", handleAvailability);
    mediaEl.removeEventListener("webkitcurrentplaybacktargetiswirelesschanged", handleWirelessChange);
  };
}

export function openAirPlayPicker(mediaEl: HTMLMediaElement | null): {
  opened: boolean;
  message?: string;
} {
  if (!detectAppleWebKitBrowser()) {
    return {
      opened: false,
      message: getAirPlayUnsupportedExplanation(),
    };
  }
  const webkitEl = mediaEl as WebKitAirPlayMediaElement | null;
  if (!webkitEl || typeof webkitEl.webkitShowPlaybackTargetPicker !== "function") {
    return {
      opened: false,
      message: "Start or load a track first, or route audio via Apple Control Center -> AirPlay.",
    };
  }
  try {
    webkitEl.webkitShowPlaybackTargetPicker();
    return { opened: true };
  } catch {
    return {
      opened: false,
      message: "Unable to open the AirPlay device picker. Use Apple Control Center -> AirPlay.",
    };
  }
}
