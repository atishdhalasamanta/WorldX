"use client";

import { useState, useCallback, useEffect, useRef } from "react";

interface UseLongPressOptions {
  onLongPress: () => void;
  onClick?: () => void;
  delay?: number;
}

export function useLongPress({ onLongPress, onClick, delay = 500 }: UseLongPressOptions) {
  const [isLongPress, setIsLongPress] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const start = useCallback(
    (clientX: number, clientY: number) => {
      startPosRef.current = { x: clientX, y: clientY };
      timerRef.current = setTimeout(() => {
        setIsLongPress(true);
        onLongPress();
      }, delay);
    },
    [onLongPress, delay]
  );

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPosRef.current = null;
  }, []);

  const move = useCallback(() => {
    if (timerRef.current && startPosRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
      startPosRef.current = null;
    }
  }, []);

  const end = useCallback(() => {
    clear();
    if (!isLongPress && onClick) {
      onClick();
    }
    setIsLongPress(false);
  }, [clear, isLongPress, onClick]);

  const isInteractiveTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    if (target.tagName === "BUTTON" || target.tagName === "A" || target.tagName === "INPUT" || target.tagName === "SELECT" || target.tagName === "TEXTAREA") return true;
    if (target.hasAttribute("role") && (target.getAttribute("role") === "button" || target.getAttribute("role") === "link" || target.getAttribute("role") === "tab" || target.getAttribute("role") === "checkbox" || target.getAttribute("role") === "radio" || target.getAttribute("role") === "switch")) return true;
    if (target.closest("button, a, input, select, textarea, [role='button'], [role='link'], [role='tab'], [role='checkbox'], [role='radio'], [role='switch']")) return true;
    return false;
  };

  const touchProps = {
    onTouchStart: (e: React.TouchEvent) => {
      const touch = e.touches[0];
      if (isInteractiveTarget(touch.target)) return;
      start(touch.clientX, touch.clientY);
    },
    onTouchMove: move,
    onTouchEnd: (e: React.TouchEvent) => {
      if (isInteractiveTarget(e.target)) {
        clear();
        return;
      }
      end();
    },
    onTouchCancel: clear,
    onMouseDown: (e: React.MouseEvent) => {
      if (isInteractiveTarget(e.target)) return;
      start(e.clientX, e.clientY);
    },
    onMouseUp: (e: React.MouseEvent) => {
      if (isInteractiveTarget(e.target)) {
        clear();
        return;
      }
      end();
    },
    onMouseLeave: clear,
    onContextMenu: (e: React.MouseEvent) => {
      if (isInteractiveTarget(e.target)) return;
      e.preventDefault();
      onLongPress();
    },
  };

  useEffect(() => {
    return clear;
  }, [clear]);

  return { touchProps, isLongPress };
}
