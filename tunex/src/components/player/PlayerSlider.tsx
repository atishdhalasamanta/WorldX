"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { cn } from "@/lib/utils";

export type PlayerSliderProps = {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  label: string;
  valueText?: string;
  disabled?: boolean;
  className?: string;
  trackClassName?: string;
  fillClassName?: string;
  thumbClassName?: string;
  /** 0..1 fraction of secondary progress (buffering / pre-drag position). */
  buffered?: number;
  /** A/B loop range to highlight on the track in seconds. */
  loopRange?: { start: number; end: number } | null;
};

const PAGE_FRACTION = 0.1;

function clamp(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Accessible, pointer/keyboard driven slider used by the seek bar and the
 * volume control. Implements the ARIA slider pattern so screen readers,
 * touch devices and keyboard users all drive the very same value.
 */
export function PlayerSlider({
  value,
  min,
  max,
  step = 1,
  onChange,
  onCommit,
  label,
  valueText,
  disabled = false,
  className,
  trackClassName,
  fillClassName,
  thumbClassName,
  buffered,
  loopRange,
}: PlayerSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [dragValue, setDragValue] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const safeMin = Math.min(min, max);
  const safeMax = Math.max(min, max);
  const range = safeMax - safeMin;

  const safeValue = clamp(value, safeMin, safeMax);
  const displayValue = dragValue ?? safeValue;
  const fraction = range > 0 ? (displayValue - safeMin) / range : 0;
  const bufferedFraction =
    typeof buffered === "number"
      ? clamp(buffered, 0, 1)
      : null;

  const quantize = useCallback(
    (raw: number) => {
      const clamped = clamp(raw, safeMin, safeMax);
      if (step <= 0) return clamped;
      const snapped = Math.round((clamped - safeMin) / step) * step + safeMin;
      // Avoid float noise such as 0.30000000000000004
      const decimals = (String(step).split(".")[1] ?? "").length;
      return clamp(
        Number(snapped.toFixed(decimals)),
        safeMin,
        safeMax,
      );
    },
    [safeMin, safeMax, step],
  );

  const valueFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el || range <= 0) return safeMin;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return safeMin;
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
      return safeMin + ratio * range;
    },
    [range, safeMin],
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent) => {
      if (!draggingRef.current) return;
      const next = quantize(valueFromClientX(event.clientX));
      setDragValue(next);
      onChange(next);
    },
    [onChange, quantize, valueFromClientX],
  );

  /*
   * Stable references so pointerup/cleanup can always remove the exact
   * listeners that were attached, without depending on recreated closures.
   */
  const handlePointerMoveRef = useRef(handlePointerMove);
  const handlePointerUpRef = useRef<() => void>(() => {});

  const handlePointerUp = useCallback(() => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    window.removeEventListener("pointermove", handlePointerMoveRef.current);
    window.removeEventListener("pointerup", handlePointerUpRef.current);
    window.removeEventListener("pointercancel", handlePointerUpRef.current);

    setDragValue((current) => {
      if (current !== null) onCommit?.(current);
      return null;
    });
  }, [onCommit]);

  useEffect(() => {
    handlePointerMoveRef.current = handlePointerMove;
    handlePointerUpRef.current = handlePointerUp;
  }, [handlePointerMove, handlePointerUp]);

  useEffect(
    () => () => {
      window.removeEventListener("pointermove", handlePointerMoveRef.current);
      window.removeEventListener("pointerup", handlePointerUpRef.current);
      window.removeEventListener("pointercancel", handlePointerUpRef.current);
    },
    [],
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    trackRef.current?.focus();

    draggingRef.current = true;
    setIsDragging(true);

    const next = quantize(valueFromClientX(event.clientX));
    setDragValue(next);
    onChange(next);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;

    const page = Math.max(step, range * PAGE_FRACTION);
    let next: number | null = null;

    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        next = quantize(displayValue - step);
        break;
      case "ArrowRight":
      case "ArrowUp":
        next = quantize(displayValue + step);
        break;
      case "PageDown":
        next = quantize(displayValue - page);
        break;
      case "PageUp":
        next = quantize(displayValue + page);
        break;
      case "Home":
        next = safeMin;
        break;
      case "End":
        next = safeMax;
        break;
      default:
        return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (next === null) return;
    setDragValue(next);
    onChange(next);
    onCommit?.(next);
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={safeMin}
      aria-valuemax={safeMax}
      aria-valuenow={Number(displayValue.toFixed(4))}
      aria-valuetext={valueText}
      aria-disabled={disabled || undefined}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      className={cn(
        "relative flex h-6 w-full touch-none select-none items-center outline-none",
        "focus-visible:ring-2 focus-visible:ring-violet-400/50 rounded-full",
        disabled && "cursor-not-allowed opacity-50",
        !disabled && "cursor-pointer",
        className,
      )}
    >
      <div
        className={cn(
          "relative h-1.5 w-full overflow-hidden rounded-full bg-white/10",
          trackClassName,
        )}
      >
        {bufferedFraction !== null && bufferedFraction > 0 ? (
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 bg-white/[0.12]"
            style={{ width: `${bufferedFraction * 100}%` }}
          />
        ) : null}
        {loopRange && range > 0 && loopRange.end > loopRange.start && (
          <div
            aria-hidden
            className="absolute inset-y-0 rounded bg-fuchsia-500/35 border-x-2 border-fuchsia-400 shadow-[0_0_8px_rgba(217,70,239,0.5)] z-[2]"
            style={{
              left: `${((clamp(loopRange.start, safeMin, safeMax) - safeMin) / range) * 100}%`,
              width: `${((clamp(loopRange.end, safeMin, safeMax) - clamp(loopRange.start, safeMin, safeMax)) / range) * 100}%`,
            }}
          />
        )}
        <div
          aria-hidden
          className={cn(
            "absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet-400 via-indigo-300 to-cyan-300",
            fillClassName,
          )}
          style={{ width: `${fraction * 100}%` }}
        />
      </div>
      <div
        aria-hidden
        className={cn(
          "absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_16px_rgba(167,139,250,0.65)] transition-transform",
          isDragging ? "scale-110" : "scale-90 opacity-85",
          thumbClassName,
        )}
        style={{ left: `${fraction * 100}%` }}
      />
    </div>
  );
}

export default PlayerSlider;
