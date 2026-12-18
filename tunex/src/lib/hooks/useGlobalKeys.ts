"use client";

import { useEffect } from "react";

const DEFAULT_OPTIONS: AddEventListenerOptions = { passive: false };

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return false;
}

export type KeyHandler = (event: KeyboardEvent) => void;

export function useGlobalKeys(map: Record<string, KeyHandler>, active = true): void {
  useEffect(() => {
    if (!active) return;
    const handler = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (isEditableTarget(event.target)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = normalizeKey(event);
      const fn = map[key];
      if (fn) {
        event.preventDefault();
        fn(event);
      }
    };
    window.addEventListener("keydown", handler, DEFAULT_OPTIONS);
    return () => window.removeEventListener("keydown", handler);
  }, [active, map]);
}

export function normalizeKey(event: KeyboardEvent): string {
  if (event.key === " ") return "Space";
  return event.key.length === 1 ? event.key.toLowerCase() : event.key;
}
