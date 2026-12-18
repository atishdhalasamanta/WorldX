"use client";

import React, { useMemo } from "react";
import {
  AUDIO_LAB_FREQUENCIES,
  AUDIO_LAB_20_FREQUENCIES,
  formatFrequencyLabel,
} from "@/types/audio-lab";

interface CurvePoint {
  x: number;
  y: number;
  gain: number;
  clampedGain: number;
}

interface EqCurveVisualizerProps {
  bands: number[];
  preamp: number;
  enabled: boolean;
}

export function EqCurveVisualizer({ bands, preamp, enabled }: EqCurveVisualizerProps) {
  const width = 800;
  const height = 140;
  const paddingX = 40;
  const paddingY = 16;
  const usableWidth = width - paddingX * 2;
  const usableHeight = height - paddingY * 2;
  const midY = height / 2;
  const frequencies = bands.length === 20 ? AUDIO_LAB_20_FREQUENCIES : AUDIO_LAB_FREQUENCIES;
  const denom = Math.max(1, bands.length - 1);

  // Compute points
  const points: CurvePoint[] = useMemo(() => {
    return bands.map((gain: number, index: number) => {
      const effectiveGain = enabled ? gain + preamp * 0.25 : 0; // Preamp visual influence
      const clampedGain = Math.max(-12, Math.min(12, effectiveGain));
      const x = paddingX + (index / denom) * usableWidth;
      // +12 dB -> top, -12 dB -> bottom
      const y = midY - (clampedGain / 12) * (usableHeight / 2);
      return { x, y, gain, clampedGain };
    });
  }, [bands, preamp, enabled, usableWidth, usableHeight, midY, paddingX, denom]);

  // Generate smooth cubic Bezier path
  const curvePath = useMemo(() => {
    if (points.length < 2) return "";

    let path = `M ${points[0].x} ${points[0].y}`;

    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      // Tension factor
      const cp1x = p1.x + (p2.x - p0.x) / 5;
      const cp1y = p1.y + (p2.y - p0.y) / 5;

      const cp2x = p2.x - (p3.x - p1.x) / 5;
      const cp2y = p2.y - (p3.y - p1.y) / 5;

      path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }

    return path;
  }, [points]);

  // Filled area path closed to bottom
  const areaPath = useMemo(() => {
    if (!curvePath || points.length === 0) return "";
    const firstX = points[0].x;
    const lastX = points[points.length - 1].x;
    return `${curvePath} L ${lastX} ${height - 4} L ${firstX} ${height - 4} Z`;
  }, [curvePath, points, height]);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-b from-[#090b1c]/90 via-[#060814]/90 to-[#03040b]/95 p-3 shadow-[inset_0_1px_15px_rgba(6,182,212,0.08)]">
      {/* Top Labels */}
      <div className="flex items-center justify-between px-2 pb-1 text-[10px] font-mono tracking-wider text-cyan-300/60 uppercase">
        <span>Response Curve (SPL)</span>
        <div className="flex items-center gap-3">
          <span className="text-cyan-400/80">+12 dB</span>
          <span className="text-tx-muted">0 dB</span>
          <span className="text-purple-400/80">-12 dB</span>
        </div>
      </div>

      <div className="relative h-28 sm:h-32 w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="h-full w-full select-none"
        >
          <defs>
            {/* Gradient for area fill */}
            <linearGradient id="eq-area-glow" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity={enabled ? "0.25" : "0.05"} />
              <stop offset="50%" stopColor="#8b5cf6" stopOpacity={enabled ? "0.22" : "0.05"} />
              <stop offset="100%" stopColor="#ec4899" stopOpacity={enabled ? "0.25" : "0.05"} />
            </linearGradient>

            {/* Gradient for spline stroke */}
            <linearGradient id="eq-spline-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>

            {/* Glow Filter */}
            <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Grid lines */}
          <line
            x1="0"
            y1={paddingY}
            x2={width}
            y2={paddingY}
            stroke="rgba(6, 182, 212, 0.12)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <line
            x1="0"
            y1={midY}
            x2={width}
            y2={midY}
            stroke="rgba(255, 255, 255, 0.18)"
            strokeWidth="1"
          />
          <line
            x1="0"
            y1={height - paddingY}
            x2={width}
            y2={height - paddingY}
            stroke="rgba(168, 85, 247, 0.12)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />

          {/* Vertical frequency grid lines */}
          {points.map((pt: CurvePoint, i: number) => (
            <line
              key={i}
              x1={pt.x}
              y1={paddingY}
              x2={pt.x}
              y2={height - paddingY}
              stroke="rgba(255, 255, 255, 0.04)"
              strokeWidth="1"
            />
          ))}

          {/* Filled under-curve */}
          <path d={areaPath} fill="url(#eq-area-glow)" />

          {/* Spline curve stroke */}
          <path
            d={curvePath}
            fill="none"
            stroke={enabled ? "url(#eq-spline-gradient)" : "rgba(255, 255, 255, 0.25)"}
            strokeWidth={enabled ? "2.5" : "1.5"}
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={enabled ? "url(#neon-glow)" : undefined}
          />

          {/* Band control nodes */}
          {points.map((pt: CurvePoint, i: number) => (
            <g key={i}>
              {/* Outer pulsing ring if boosted */}
              {enabled && Math.abs(pt.gain) > 0.5 && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="6"
                  fill="none"
                  stroke={pt.gain > 0 ? "rgba(6, 182, 212, 0.4)" : "rgba(236, 72, 153, 0.4)"}
                  strokeWidth="1"
                  className="animate-pulse"
                />
              )}
              {/* Point core */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r="3.5"
                fill={
                  !enabled
                    ? "#64748b"
                    : pt.gain > 0
                    ? "#22d3ee"
                    : pt.gain < 0
                    ? "#f43f5e"
                    : "#ffffff"
                }
                stroke="#020617"
                strokeWidth="1.5"
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Bottom Frequency Marker Strip */}
      <div className="flex items-center justify-between px-2 pt-1 font-mono text-[9px] text-tx-muted">
        {frequencies.map((freq, idx) => (
          <span
            key={freq}
            className={
              frequencies.length === 20 && idx % 2 === 1
                ? "hidden sm:inline text-center w-6 opacity-70"
                : "text-center w-8"
            }
          >
            {formatFrequencyLabel(freq)}
          </span>
        ))}
      </div>
    </div>
  );
}
