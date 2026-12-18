"use client";

import { useEffect, useRef, useId } from "react";
import { usePlayerStore } from "@/lib/playerStore";
import * as audioEngine from "@/lib/audioEngine";
import { cn } from "@/lib/utils";

export type VisualizerMode = "bars" | "wave" | "dots" | "pulse";

export interface AudioVisualizerProps {
  mode?: VisualizerMode;
  barCount?: number;
  height?: number;
  className?: string;
  activeColor?: string;
  secondaryColor?: string;
  interactive?: boolean;
}

export function AudioVisualizer({
  mode = "bars",
  barCount = 24,
  height = 40,
  className,
  activeColor = "#06B6D4",
  secondaryColor = "#6366F1",
  interactive = false,
}: AudioVisualizerProps) {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const uniqueId = useId();

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    const resize = () => {
      const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
      const rect = container.getBoundingClientRect();
      const w = Math.max(rect.width, 100);
      const h = height;

      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const render = () => {
      animId = requestAnimationFrame(render);
      const rect = container.getBoundingClientRect();
      const width = Math.max(rect.width, 100);
      const canvasHeight = height;

      ctx.clearRect(0, 0, width, canvasHeight);

      const analyser = audioEngine.getAnalyserNode();
      const hasRealAudio = isPlaying && Boolean(currentSong);

      // Data array
      let data: number[] = [];
      if (hasRealAudio && analyser) {
        const bufferLength = analyser.frequencyBinCount;
        const rawData = new Uint8Array(bufferLength);
        analyser.getByteFrequencyData(rawData);

        // Subsample buffer to barCount
        data = Array.from({ length: barCount }, (_, i) => {
          const index = Math.min(
            Math.floor((i / barCount) * (bufferLength * 0.75)),
            bufferLength - 1
          );
          return (rawData[index] ?? 0) / 255;
        });
      } else if (hasRealAudio) {
        // Fallback simulated rhythm when audio element plays without active analyser
        const time = Date.now() / 250;
        data = Array.from({ length: barCount }, (_, i) => {
          const s1 = (Math.sin(time + i * 0.4) + 1) / 2;
          const s2 = (Math.cos(time * 1.2 + i * 0.25) + 1) / 2;
          return Math.min(1, s1 * 0.65 + s2 * 0.35 + 0.1);
        });
      } else {
        // Subtle resting baseline
        data = Array.from({ length: barCount }, () => 0.08);
      }

      // Render mode
      if (mode === "wave") {
        ctx.beginPath();
        ctx.lineWidth = 2.5;
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, secondaryColor);
        gradient.addColorStop(0.5, activeColor);
        gradient.addColorStop(1, secondaryColor);
        ctx.strokeStyle = gradient;

        const sliceWidth = width / (barCount - 1);
        let x = 0;
        for (let i = 0; i < barCount; i++) {
          const v = data[i] ?? 0.08;
          const y = canvasHeight / 2 + (v - 0.5) * (canvasHeight * 0.85);
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            const prevX = (i - 1) * sliceWidth;
            const prevV = data[i - 1] ?? 0.08;
            const prevY = canvasHeight / 2 + (prevV - 0.5) * (canvasHeight * 0.85);
            const cpX = (prevX + x) / 2;
            ctx.quadraticCurveTo(prevX, prevY, cpX, (prevY + y) / 2);
          }
          x += sliceWidth;
        }
        ctx.stroke();

        // Subtle glow beneath wave
        ctx.lineTo(width, canvasHeight);
        ctx.lineTo(0, canvasHeight);
        ctx.closePath();
        const fillGrad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
        fillGrad.addColorStop(0, `${activeColor}20`);
        fillGrad.addColorStop(1, "transparent");
        ctx.fillStyle = fillGrad;
        ctx.fill();
      } else if (mode === "dots") {
        const spacing = width / barCount;
        for (let i = 0; i < barCount; i++) {
          const val = data[i] ?? 0.08;
          const x = i * spacing + spacing / 2;
          const count = 4;
          for (let d = 0; d < count; d++) {
            const thresh = (d + 1) / count;
            const y = canvasHeight - (d + 1) * (canvasHeight / (count + 1));
            const isActiveDot = val >= thresh * 0.75;
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fillStyle = isActiveDot ? activeColor : "rgba(130, 145, 170, 0.25)";
            if (isActiveDot) {
              ctx.shadowColor = activeColor;
              ctx.shadowBlur = 6;
            } else {
              ctx.shadowBlur = 0;
            }
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        }
      } else if (mode === "pulse") {
        const avg = data.reduce((a, b) => a + b, 0) / barCount;
        const centerX = width / 2;
        const centerY = canvasHeight / 2;
        const maxRadius = Math.min(centerX, centerY) * 0.9;
        const radius = Math.max(6, avg * maxRadius);

        const radGrad = ctx.createRadialGradient(
          centerX,
          centerY,
          2,
          centerX,
          centerY,
          radius
        );
        radGrad.addColorStop(0, activeColor);
        radGrad.addColorStop(0.7, secondaryColor);
        radGrad.addColorStop(1, "transparent");

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fillStyle = radGrad;
        ctx.shadowColor = activeColor;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Orbit ring
        ctx.beginPath();
        ctx.arc(centerX, centerY, Math.min(maxRadius, radius + 4), 0, Math.PI * 2);
        ctx.strokeStyle = `${activeColor}60`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        // Default bars
        const barWidth = width / barCount;
        const innerWidth = Math.max(2, barWidth - 2.5);

        for (let i = 0; i < barCount; i++) {
          const val = data[i] ?? 0.08;
          const barH = Math.max(4, val * (canvasHeight - 6));
          const x = i * barWidth + (barWidth - innerWidth) / 2;
          const y = (canvasHeight - barH) / 2;

          const grad = ctx.createLinearGradient(x, y, x, y + barH);
          grad.addColorStop(0, activeColor);
          grad.addColorStop(1, secondaryColor);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, y, innerWidth, barH, [innerWidth / 2]);
          ctx.fill();
        }
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [isPlaying, currentSong, barCount, height, mode, activeColor, secondaryColor]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex items-center justify-center rounded-2xl bg-[#0D1426]/70 border border-[#263451] p-1.5 backdrop-blur-xl overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]",
        interactive && "cursor-pointer hover:border-[#06B6D4]/40 transition-colors",
        className
      )}
      style={{ height }}
    >
      <canvas
        ref={canvasRef}
        className="size-full block"
        aria-label={`Audio Visualizer ${uniqueId}`}
      />
    </div>
  );
}

export const LiveAudioVisualizer = AudioVisualizer;
export default AudioVisualizer;
