"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

import * as audioEngine from "@/lib/audioEngine";

export type VisualizerStyle = "bars" | "waveform" | "circular" | "aurora" | "minimal";

type AudioVisualizerProps = {
  audioRef?: RefObject<HTMLAudioElement | null>;
  isPlaying: boolean;
  isActive?: boolean;
  style?: VisualizerStyle;
  color?: string;
  barCount?: number;
  height?: number;
  analyser?: RefObject<AnalyserNode | null>;
  className?: string;
  onFrequencyStats?: (stats: { bass: number; mid: number; treble: number }) => void;
};

const DEFAULT_COLOR = "#06b6d4";
const ACCENT_COLOR = "#8b5cf6";

function withAlpha(color: string, alpha: number): string {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");

  if (/^#[0-9a-f]{6}$/i.test(color)) {
    return `${color}${a}`;
  }

  return color;
}

function drawBars(
  ctx: CanvasRenderingContext2D,
  data: Uint8Array,
  width: number,
  height: number,
  count: number,
  color: string,
  intensity: number,
) {
  const barWidth = width / count;
  const gap = Math.min(2, barWidth * 0.2);
  const actualBarWidth = Math.max(1, barWidth - gap);
  const centerY = height / 2;

  for (let i = 0; i < count; i++) {
    const dataIndex = Math.floor((i / count) * data.length);
    const value = data[dataIndex] / 255;
    const barHeight = Math.max(2, value * height);
    const x = i * barWidth;
    const y = centerY - barHeight / 2;

    const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
    gradient.addColorStop(0, withAlpha(ACCENT_COLOR, 0.95 * intensity));
    gradient.addColorStop(0.5, withAlpha(color, 0.95 * intensity));
    gradient.addColorStop(1, withAlpha(color, 0.25 * intensity));

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(x, y, actualBarWidth, barHeight, actualBarWidth / 2);
    ctx.fill();
  }
}

function drawWaveform(
  ctx: CanvasRenderingContext2D,
  data: Uint8Array,
  width: number,
  height: number,
  color: string,
  intensity: number,
) {
  const centerY = height / 2;
  const sliceWidth = width / Math.max(1, data.length - 1);

  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.strokeStyle = withAlpha(color, 0.95 * intensity);
  ctx.shadowColor = withAlpha(color, 0.5 * intensity);
  ctx.shadowBlur = 12;

  ctx.beginPath();
  for (let i = 0; i < data.length; i++) {
    const v = data[i] / 128 - 1;
    const y = centerY + v * (height / 2) * 0.9;
    const x = i * sliceWidth;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawCircular(
  ctx: CanvasRenderingContext2D,
  data: Uint8Array,
  width: number,
  height: number,
  color: string,
  intensity: number,
) {
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.max(12, Math.min(width, height) / 2 - Math.min(width, height) * 0.08);
  const bars = Math.min(96, data.length);

  for (let i = 0; i < bars; i++) {
    const dataIndex = Math.floor((i / bars) * data.length);
    const value = data[dataIndex] / 255;
    const barLength = Math.max(2, value * radius * 0.55);
    const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;

    const x1 = centerX + Math.cos(angle) * radius;
    const y1 = centerY + Math.sin(angle) * radius;
    const x2 = centerX + Math.cos(angle) * (radius + barLength);
    const y2 = centerY + Math.sin(angle) * (radius + barLength);

    ctx.strokeStyle =
      i % 2 === 0
        ? withAlpha(color, 0.95 * intensity)
        : withAlpha(ACCENT_COLOR, 0.85 * intensity);
    ctx.lineWidth = Math.max(1.5, (Math.PI * 2 * radius) / bars / 2.4);
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.92, 0, Math.PI * 2);
  ctx.strokeStyle = withAlpha(color, 0.28 * intensity);
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawIdle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
) {
  const centerY = height / 2;

  ctx.strokeStyle = withAlpha(color, 0.28);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, centerY);
  ctx.lineTo(width, centerY);
  ctx.stroke();
}


function drawAurora(
  ctx: CanvasRenderingContext2D,
  data: Uint8Array,
  width: number,
  height: number,
  color: string,
  intensity: number,
) {
  const centerY = height / 2;
  const points: { x: number; y: number }[] = [];
  const step = Math.max(1, Math.floor(data.length / 64));

  for (let i = 0; i < 64; i++) {
    const dataIndex = Math.min(i * step, data.length - 1);
    const value = data[dataIndex] / 255;
    const x = (i / 63) * width;
    const yOffset = (value - 0.5) * height * 0.4;
    points.push({ x, y: centerY + yOffset });
  }

  // Draw gradient aurora
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, withAlpha(color, 0));
  gradient.addColorStop(0.3, withAlpha(color, 0.3 * intensity));
  gradient.addColorStop(0.5, withAlpha(color, 0.6 * intensity));
  gradient.addColorStop(0.7, withAlpha(color, 0.3 * intensity));
  gradient.addColorStop(1, withAlpha(color, 0));

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, height);
  points.forEach((point, i) => {
    if (i === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Add glow effect
  ctx.shadowColor = withAlpha(color, 0.5 * intensity);
  ctx.shadowBlur = 20;
  ctx.strokeStyle = withAlpha(color, 0.4 * intensity);
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((point, i) => {
    if (i === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawMinimal(
  ctx: CanvasRenderingContext2D,
  data: Uint8Array,
  width: number,
  height: number,
  color: string,
  intensity: number,
) {
  const centerY = height / 2;
  const barCount = 32;
  const barWidth = width / barCount;
  const gap = barWidth * 0.5;
  const actualBarWidth = Math.max(2, barWidth - gap);

  for (let i = 0; i < barCount; i++) {
    const dataIndex = Math.floor((i / barCount) * data.length);
    const value = data[dataIndex] / 255;
    const barHeight = Math.max(4, value * height * 0.6);
    const x = i * barWidth + gap / 2;
    const y = centerY - barHeight / 2;

    ctx.fillStyle = withAlpha(color, 0.85 * intensity);
    ctx.beginPath();
    ctx.roundRect(x, y, actualBarWidth, barHeight, 2);
    ctx.fill();
  }
}

export function AudioVisualizer({
  audioRef: _audioRef,
  isPlaying,
  isActive = true,
  style = "bars",
  color = DEFAULT_COLOR,
  barCount = 64,
  height = 200,
  analyser: externalAnalyser,
  className,
  onFrequencyStats,
}: AudioVisualizerProps) {
  const onFrequencyStatsRef = useRef(onFrequencyStats);
  useEffect(() => {
    onFrequencyStatsRef.current = onFrequencyStats;
  }, [onFrequencyStats]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef(0);
  const idleTimeRef = useRef(0);
  const [hasSignal, setHasSignal] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  const effectiveColor = /^#[0-9a-f]{6}$/i.test(color)
    ? color
    : DEFAULT_COLOR;

  /*
   * Resolve the analyser. The engine owns it, so no component may create a
   * second AudioContext or media source.
   */
  useEffect(() => {
    const readAnalyser = () => {
      const supplied =
        externalAnalyser && "current" in externalAnalyser
          ? (externalAnalyser as RefObject<AnalyserNode | null>).current
          : null;

      const next = supplied ?? audioEngine.getAnalyserNode();

      if (next && next !== analyserRef.current) {
        analyserRef.current = next;
      }
    };

    readAnalyser();

    const unsubscribe = audioEngine.onAudioEngineChange(readAnalyser);
    return unsubscribe;
  }, [externalAnalyser]);

  // Handle browser autoplay policy: resume AudioContext when playback starts
  useEffect(() => {
    if (isPlaying && isActive) {
      const ctx = audioEngine.getAudioContext();
      if (ctx && ctx.state === "suspended") {
        void audioEngine.resumeContextIfNeeded().catch(() => {});
      }
    }
  }, [isPlaying, isActive]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsVisible(!document.hidden);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(resize)
        : null;

    observer?.observe(canvas);
    window.addEventListener("resize", resize);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;

    const render = (timestamp: number) => {
      if (cancelled) return;

      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height_ = rect.height;

      if (width <= 0 || height_ <= 0) {
        animationRef.current = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height_);

      const analyser = analyserRef.current;
      const resolvedStyle = style;
      const active = isPlaying && isActive && isVisible;

      /*
       * Throttle: 60fps on screen, ~20fps while the tab is hidden. Never
       * blocks interaction and never runs when paused.
       */
      const targetFps = document.hidden ? 20 : 60;
      const frameInterval = 1000 / targetFps;
      const elapsed = timestamp - lastFrameTimeRef.current;

      if (elapsed < frameInterval) {
        animationRef.current = requestAnimationFrame(render);
        return;
      }

      lastFrameTimeRef.current = timestamp - (elapsed % frameInterval);

      if (!analyser || !active) {
        /*
         * No active audio playback: draw a clean resting baseline instead of
         * pretending to show synthetic/fake simulated data.
         */
        drawIdle(ctx, width, height_, effectiveColor);
        if (hasSignal) setHasSignal(false);
        animationRef.current = requestAnimationFrame(render);
        return;
      }

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      if (resolvedStyle === "waveform") {
        analyser.getByteTimeDomainData(dataArray);
      } else {
        analyser.getByteFrequencyData(dataArray);
      }

      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
      const average = sum / dataArray.length;
      const intensity = resolvedStyle === "waveform" ? 1 : Math.min(1, average / 190 + 0.25);

      const hasData = average > 1.5;
      if (hasData !== hasSignal) setHasSignal(hasData);
      idleTimeRef.current = timestamp;

      // Provide real frequency statistics to parent listeners
      if (onFrequencyStatsRef.current && dataArray.length > 0) {
        const bassCount = Math.max(1, Math.floor(dataArray.length * 0.15));
        const midCount = Math.max(1, Math.floor(dataArray.length * 0.45));
        let bSum = 0;
        let mSum = 0;
        let tSum = 0;
        for (let i = 0; i < bassCount; i++) bSum += dataArray[i];
        for (let i = bassCount; i < bassCount + midCount; i++) mSum += dataArray[i];
        for (let i = bassCount + midCount; i < dataArray.length; i++) tSum += dataArray[i];

        onFrequencyStatsRef.current({
          bass: Math.min(100, Math.round((bSum / bassCount / 255) * 100)),
          mid: Math.min(100, Math.round((mSum / midCount / 255) * 100)),
          treble: Math.min(100, Math.round((tSum / Math.max(1, dataArray.length - bassCount - midCount) / 255) * 100)),
        });
      }

      switch (resolvedStyle) {
        case "waveform":
          drawWaveform(ctx, dataArray, width, height_, effectiveColor, intensity);
          break;
        case "circular":
          drawCircular(ctx, dataArray, width, height_, effectiveColor, intensity);
          break;
        case "aurora":
          drawAurora(ctx, dataArray, width, height_, effectiveColor, intensity);
          break;
        case "minimal":
          drawMinimal(ctx, dataArray, width, height_, effectiveColor, intensity);
          break;
        case "bars":
        default:
          drawBars(ctx, dataArray, width, height_, barCount, effectiveColor, intensity);
          break;
      }

      animationRef.current = requestAnimationFrame(render);
    };

    animationRef.current = requestAnimationFrame(render);

    return () => {
      cancelled = true;
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isPlaying, isActive, isVisible, style, effectiveColor, barCount, hasSignal]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={className ?? "w-full"}
      style={{ height: `${height}px` }}
      data-visualizer-style={style}
      data-signal={hasSignal ? "live" : "idle"}
    />
  );
}

export default AudioVisualizer;
