"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SwipeDirection {
  deltaX: number;
  deltaY: number;
  direction: "left" | "right" | "up" | "down" | null;
  velocity: number;
  isSwiping: boolean;
}

interface UseTouchGesturesOptions {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onDoubleTap?: () => void;
  onPinch?: (scale: number) => void;
  threshold?: number;
  velocityThreshold?: number;
  enabled?: boolean;
}

export function useTouchGestures({
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  onDoubleTap,
  onPinch,
  threshold = 50,
  velocityThreshold = 0.3,
  enabled = true,
}: UseTouchGesturesOptions) {
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTapRef = useRef<number>(0);
  const initialPinchDistanceRef = useRef<number | null>(null);
  const [swipeState, setSwipeState] = useState<SwipeDirection>({
    deltaX: 0,
    deltaY: 0,
    direction: null,
    velocity: 0,
    isSwiping: false,
  });

  const handleTouchStart = useCallback(
    (e: TouchEvent) => {
      if (!enabled) return;
      const touch = e.touches[0];
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
      };

      // Handle pinch start
      if (e.touches.length === 2 && onPinch) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        initialPinchDistanceRef.current = Math.sqrt(dx * dx + dy * dy);
      }
    },
    [enabled, onPinch]
  );

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!enabled || !touchStartRef.current) return;

      // Handle pinch gesture
      if (e.touches.length === 2 && onPinch && initialPinchDistanceRef.current) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const currentDistance = Math.sqrt(dx * dx + dy * dy);
        const scale = currentDistance / initialPinchDistanceRef.current;
        onPinch(scale);
        return;
      }

      const touch = e.touches[0];
      const deltaX = touch.clientX - touchStartRef.current.x;
      const deltaY = touch.clientY - touchStartRef.current.y;
      const elapsed = Date.now() - touchStartRef.current.time;
      const velocity = Math.sqrt(deltaX * deltaX + deltaY * deltaY) / elapsed;

      let direction: "left" | "right" | "up" | "down" | null = null;
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        direction = deltaX > 0 ? "right" : "left";
      } else if (Math.abs(deltaY) > Math.abs(deltaX)) {
        direction = deltaY > 0 ? "down" : "up";
      }

      setSwipeState({
        deltaX,
        deltaY,
        direction,
        velocity,
        isSwiping: true,
      });
    },
    [enabled, onPinch]
  );

  const handleTouchEnd = useCallback(
    (e: TouchEvent) => {
      if (!enabled || !touchStartRef.current) return;

      // Reset pinch on touch end
      if (e.touches.length < 2) {
        initialPinchDistanceRef.current = null;
      }

      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartRef.current.x;
      const deltaY = touch.clientY - touchStartRef.current.y;
      const elapsed = Date.now() - touchStartRef.current.time;
      const velocity = Math.sqrt(deltaX * deltaX + deltaY * deltaY) / elapsed;

      let direction: "left" | "right" | "up" | "down" | null = null;
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        direction = deltaX > 0 ? "right" : "left";
      } else if (Math.abs(deltaY) > Math.abs(deltaX)) {
        direction = deltaY > 0 ? "down" : "up";
      }

      if (Math.abs(deltaX) > threshold && velocity > velocityThreshold) {
        if (direction === "left") onSwipeLeft?.();
        if (direction === "right") onSwipeRight?.();
      }

      if (Math.abs(deltaY) > threshold && velocity > velocityThreshold) {
        if (direction === "up") onSwipeUp?.();
        if (direction === "down") onSwipeDown?.();
      }

      const now = Date.now();
      if (now - lastTapRef.current < 300) {
        onDoubleTap?.();
      }
      lastTapRef.current = now;

      touchStartRef.current = null;
      setSwipeState({
        deltaX: 0,
        deltaY: 0,
        direction: null,
        velocity: 0,
        isSwiping: false,
      });
    },
    [enabled, onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, onDoubleTap, threshold, velocityThreshold]
  );

  useEffect(() => {
    const element = document.body;
    element.addEventListener("touchstart", handleTouchStart, { passive: true });
    element.addEventListener("touchmove", handleTouchMove, { passive: true });
    element.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchmove", handleTouchMove);
      element.removeEventListener("touchend", handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  return swipeState;
}
