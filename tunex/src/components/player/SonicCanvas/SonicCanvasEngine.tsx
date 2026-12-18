"use client";

import React, { useEffect, useRef } from "react";
import type {
  SonicCanvasMode,
  SonicCanvasSettings,
  SonicCanvasAudioMetrics,
} from "./types";
import { getGlowMultiplier, getMotionMultiplier } from "./types";

interface SonicCanvasEngineProps {
  mode: SonicCanvasMode;
  settings: SonicCanvasSettings;
  metricsRef: React.RefObject<SonicCanvasAudioMetrics>;
  updateMetrics: (timestamp: number, currentPlayTime?: number) => SonicCanvasAudioMetrics;
  isPlaying: boolean;
  currentTime?: number;
  className?: string;
  albumArtRadius?: number; // For spectrum-ring centered artwork spacing
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
  angle: number;
  distance: number;
  speed: number;
}

const NEON_PALETTE = ["#06b6d4", "#8b5cf6", "#ec4899", "#3b82f6", "#a855f7"];

export function SonicCanvasEngine({
  mode,
  settings,
  metricsRef,
  updateMetrics,
  isPlaying,
  currentTime = 0,
  className = "absolute inset-0 w-full h-full",
  albumArtRadius = 140,
}: SonicCanvasEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const peakCapsRef = useRef<number[]>([]);
  const timeRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  // Initialize or re-seed particles when mode or particles toggle changes
  useEffect(() => {
    if (!settings.particlesEnabled) {
      particlesRef.current = [];
      return;
    }

    const count = 75;
    const particles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * 400 + 50;
      particles.push({
        x: 0,
        y: 0,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        size: Math.random() * 2.5 + 1,
        alpha: Math.random() * 0.6 + 0.2,
        color: NEON_PALETTE[Math.floor(Math.random() * NEON_PALETTE.length)],
        life: Math.random() * 100,
        maxLife: 100 + Math.random() * 100,
        angle,
        distance,
        speed: Math.random() * 0.5 + 0.2,
      });
    }
    particlesRef.current = particles;
  }, [settings.particlesEnabled, mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let isCancelled = false;

    // Handle high DPI display sizing
    const resizeCanvas = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);

      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = Math.max(1, w * dpr);
        canvas.height = Math.max(1, h * dpr);
        ctx.resetTransform();
        ctx.scale(dpr, dpr);
      }
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Main render loop
    const render = (now: number) => {
      if (isCancelled) return;

      // Tab visibility check: throttle when tab is inactive to save CPU
      if (document.hidden) {
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }

      if (lastTimeRef.current === 0) {
        lastTimeRef.current = now;
      }
      const dt = Math.min(100, now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      if (width <= 0 || height <= 0) {
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }

      // Update fresh audio metrics for this frame
      const metrics = updateMetrics(now, currentTime);
      const freq = metrics.frequencyData;
      const active = isPlaying;

      const motionRate = settings.reduceMotion
        ? 0.2
        : getMotionMultiplier(settings.motionSpeed);
      timeRef.current += dt * motionRate;
      const t = timeRef.current;

      const sens = settings.sensitivity;
      const glow = getGlowMultiplier(settings.glowIntensity);
      const bass = metrics.bassEnergy * sens;
      const mid = metrics.midEnergy * sens;
      const treble = metrics.trebleEnergy * sens;

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // Save base state
      ctx.save();

      // Render mode-specific visualizer
      switch (mode) {
        case "neon-pulse":
          drawNeonPulse(ctx, width, height, freq, sens, glow, active, t, peakCapsRef);
          break;
        case "aurora":
          drawAurora(ctx, width, height, freq, bass, mid, treble, glow, active, t);
          break;
        case "cosmic-waves":
          drawCosmicWaves(ctx, width, height, freq, bass, mid, treble, glow, active, t);
          break;
        case "spectrum-ring":
          drawSpectrumRing(
            ctx,
            width,
            height,
            freq,
            bass,
            treble,
            sens,
            glow,
            active,
            t,
            albumArtRadius
          );
          break;
        case "minimal-motion":
          drawMinimalMotion(ctx, width, height, bass, mid, glow, active, t);
          break;
      }

      // Render ambient particles if enabled
      if (settings.particlesEnabled && !settings.reduceMotion && active) {
        drawParticles(ctx, width, height, particlesRef.current, bass, treble, glow, dt);
      }

      ctx.restore();

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      isCancelled = true;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [
    mode,
    settings,
    metricsRef,
    updateMetrics,
    isPlaying,
    currentTime,
    albumArtRadius,
  ]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}

/* -------------------------------------------------------------------------- */
/* 1. NEON PULSE: Audio Spectrum Bars with Glowing Neon Gradients & Peak Caps */
/* -------------------------------------------------------------------------- */
function drawNeonPulse(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  freq: Uint8Array,
  sens: number,
  glow: number,
  active: boolean,
  t: number,
  peakCapsRef: React.MutableRefObject<number[]>
) {
  const barCount = Math.min(64, Math.floor(w / 14));
  const barWidth = Math.max(3, (w * 0.85) / barCount - 3);
  const gap = 3;
  const startX = (w - (barCount * (barWidth + gap) - gap)) / 2;
  const centerY = h * 0.65;
  const maxHeight = h * 0.42;

  if (peakCapsRef.current.length !== barCount) {
    peakCapsRef.current = new Array(barCount).fill(0);
  }
  const peaks = peakCapsRef.current;

  for (let i = 0; i < barCount; i++) {
    // Perceptual frequency bin mapping
    const binIndex = Math.min(
      freq.length - 1,
      Math.floor(Math.pow(i / barCount, 1.4) * (freq.length * 0.85))
    );
    let val = active
      ? (freq[binIndex] / 255) * sens
      : 0.08 + Math.sin(t * 2 + i * 0.2) * 0.04;
    val = Math.max(0.04, Math.min(1.2, val));

    const barHeight = val * maxHeight;
    const x = startX + i * (barWidth + gap);
    const y = centerY - barHeight;

    // Peak cap tracking
    if (barHeight > peaks[i]) {
      peaks[i] = barHeight;
    } else {
      peaks[i] = Math.max(0, peaks[i] - 1.8);
    }

    // Color gradient: cyan -> electric blue -> purple -> magenta
    const grad = ctx.createLinearGradient(x, y, x, centerY);
    const hueShift = (i / barCount) * 120 + 180; // 180(cyan) to 300(magenta)
    grad.addColorStop(0, `hsla(${hueShift}, 95%, 65%, 0.95)`);
    grad.addColorStop(0.5, `hsla(${hueShift + 25}, 90%, 55%, 0.85)`);
    grad.addColorStop(1, `hsla(${hueShift + 50}, 85%, 45%, 0.2)`);

    // Glow effect
    if (glow > 0) {
      ctx.shadowColor = `hsla(${hueShift}, 100%, 65%, ${0.5 * glow})`;
      ctx.shadowBlur = 10 * glow;
    }

    // Main bar
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barHeight, [barWidth / 2, barWidth / 2, 0, 0]);
    ctx.fill();

    // Floating peak cap
    const capY = centerY - peaks[i] - 4;
    ctx.fillStyle = `hsla(${hueShift}, 100%, 80%, 0.95)`;
    ctx.beginPath();
    ctx.roundRect(x, capY, barWidth, 2, 1);
    ctx.fill();

    // Bottom reflex reflection (subtle sleek floor reflection)
    const reflexGrad = ctx.createLinearGradient(x, centerY, x, centerY + barHeight * 0.35);
    reflexGrad.addColorStop(0, `hsla(${hueShift}, 90%, 55%, 0.3)`);
    reflexGrad.addColorStop(1, "transparent");
    ctx.fillStyle = reflexGrad;
    ctx.beginPath();
    ctx.roundRect(x, centerY + 2, barWidth, barHeight * 0.35, [0, 0, barWidth / 2, barWidth / 2]);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
}

/* -------------------------------------------------------------------------- */
/* 2. AURORA: Flowing colorful ambient waves responsive to bass/mid/treble   */
/* -------------------------------------------------------------------------- */
function drawAurora(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  freq: Uint8Array,
  bass: number,
  mid: number,
  treble: number,
  glow: number,
  active: boolean,
  t: number
) {
  const layers = [
    { baseHue: 275, speed: 0.8, amp: 70 + bass * 80, yOffset: 0.55, alpha: 0.35 },
    { baseHue: 190, speed: 1.1, amp: 60 + mid * 70, yOffset: 0.5, alpha: 0.45 },
    { baseHue: 310, speed: 1.4, amp: 50 + treble * 60, yOffset: 0.45, alpha: 0.4 },
    { baseHue: 220, speed: 0.9, amp: 40 + bass * 50, yOffset: 0.6, alpha: 0.3 },
  ];

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (const layer of layers) {
    const { baseHue, speed, amp, yOffset, alpha } = layer;
    const waveY = h * yOffset;
    const step = w / 16;

    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, waveY);

    for (let x = 0; x <= w + step; x += step) {
      const normX = x / w;
      const bin = Math.min(freq.length - 1, Math.floor(normX * (freq.length * 0.7)));
      const audioBump = active ? (freq[bin] / 255) * 45 : 0;
      const dy =
        Math.sin(normX * 4 + t * speed) * amp +
        Math.cos(normX * 7 - t * (speed * 0.7)) * (amp * 0.4) +
        audioBump;

      ctx.lineTo(x, waveY + dy);
    }

    ctx.lineTo(w, h);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, waveY - amp, 0, h);
    grad.addColorStop(0, `hsla(${baseHue}, 90%, 65%, ${alpha * (1 + glow * 0.3)})`);
    grad.addColorStop(0.5, `hsla(${baseHue + 30}, 85%, 50%, ${alpha * 0.6})`);
    grad.addColorStop(1, "transparent");

    if (glow > 0) {
      ctx.shadowColor = `hsla(${baseHue}, 100%, 60%, ${0.4 * glow})`;
      ctx.shadowBlur = 24 * glow;
    }

    ctx.fillStyle = grad;
    ctx.fill();
  }

  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* 3. COSMIC WAVES: Concentric ripples & orbiting particle stardust          */
/* -------------------------------------------------------------------------- */
function drawCosmicWaves(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  freq: Uint8Array,
  bass: number,
  mid: number,
  treble: number,
  glow: number,
  active: boolean,
  t: number
) {
  const cx = w / 2;
  const cy = h / 2;
  const ringCount = 7;
  const baseRadius = Math.min(w, h) * 0.16;

  ctx.save();

  // Central glowing core nebula
  const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseRadius * 1.6);
  const coreHue = 270 + Math.sin(t) * 30;
  coreGrad.addColorStop(0, `hsla(${coreHue}, 95%, 70%, ${0.35 + bass * 0.4})`);
  coreGrad.addColorStop(0.5, `hsla(${coreHue + 40}, 90%, 55%, ${0.15 + mid * 0.2})`);
  coreGrad.addColorStop(1, "transparent");

  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius * (1.6 + bass * 0.3), 0, Math.PI * 2);
  ctx.fill();

  // Undulating concentric shockwaves
  for (let r = 0; r < ringCount; r++) {
    const ringProgress = (r / ringCount + (t * 0.15) % 1) % 1;
    const radius = baseRadius + ringProgress * (Math.min(w, h) * 0.38);
    const alpha = (1 - ringProgress) * (0.2 + bass * 0.5);
    const ringHue = 180 + r * 25; // Cyan into magenta

    ctx.strokeStyle = `hsla(${ringHue}, 90%, 65%, ${alpha})`;
    ctx.lineWidth = 1.5 + (1 - ringProgress) * 2;

    if (glow > 0) {
      ctx.shadowColor = `hsla(${ringHue}, 100%, 70%, ${0.5 * glow})`;
      ctx.shadowBlur = 14 * glow;
    }

    ctx.beginPath();
    const points = 48;
    for (let p = 0; p <= points; p++) {
      const angle = (p / points) * Math.PI * 2;
      const bin = Math.min(freq.length - 1, Math.floor((p / points) * (freq.length * 0.5)));
      const ripple = active
        ? (freq[bin] / 255) * 18 * (1 - ringProgress)
        : Math.sin(angle * 6 + t * 3) * 4;
      const dist = radius + ripple;
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist;

      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* 4. SPECTRUM RING: Radial frequency spikes radiating around album artwork   */
/* -------------------------------------------------------------------------- */
function drawSpectrumRing(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  freq: Uint8Array,
  bass: number,
  treble: number,
  sens: number,
  glow: number,
  active: boolean,
  t: number,
  albumArtRadius: number
) {
  const cx = w / 2;
  const cy = h / 2;
  const minDim = Math.min(w, h);
  const innerRadius = Math.max(albumArtRadius + 15, minDim * 0.22);
  const maxSpikeHeight = minDim * 0.22;
  const spikeCount = 96;

  ctx.save();

  // Outer ambient aura
  const auraGrad = ctx.createRadialGradient(
    cx,
    cy,
    innerRadius * 0.8,
    cx,
    cy,
    innerRadius + maxSpikeHeight
  );
  auraGrad.addColorStop(0, `hsla(280, 85%, 60%, ${0.12 + bass * 0.2})`);
  auraGrad.addColorStop(0.6, `hsla(190, 90%, 55%, ${0.08 + treble * 0.15})`);
  auraGrad.addColorStop(1, "transparent");
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, innerRadius + maxSpikeHeight, 0, Math.PI * 2);
  ctx.fill();

  // Radial frequency spikes
  for (let i = 0; i < spikeCount; i++) {
    const angle = (i / spikeCount) * Math.PI * 2 - Math.PI / 2;
    const symmetricIndex = i < spikeCount / 2 ? i : spikeCount - i;
    const bin = Math.min(
      freq.length - 1,
      Math.floor(Math.pow(symmetricIndex / (spikeCount / 2), 1.3) * (freq.length * 0.75))
    );

    let val = active ? (freq[bin] / 255) * sens : 0.08 + Math.sin(t * 3 + i * 0.3) * 0.04;
    val = Math.max(0.03, Math.min(1.4, val));

    const spikeLen = val * maxSpikeHeight;
    const startX = cx + Math.cos(angle) * innerRadius;
    const startY = cy + Math.sin(angle) * innerRadius;
    const endX = cx + Math.cos(angle) * (innerRadius + spikeLen);
    const endY = cy + Math.sin(angle) * (innerRadius + spikeLen);

    const hue = (i / spikeCount) * 360;
    ctx.strokeStyle = `hsla(${hue}, 95%, 65%, 0.85)`;
    ctx.lineWidth = Math.max(2, (Math.PI * 2 * innerRadius) / spikeCount - 2);
    ctx.lineCap = "round";

    if (glow > 0) {
      ctx.shadowColor = `hsla(${hue}, 100%, 70%, ${0.6 * glow})`;
      ctx.shadowBlur = 10 * glow;
    }

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Floating dot on top of peak spikes
    if (val > 0.6) {
      const dotX = cx + Math.cos(angle) * (innerRadius + spikeLen + 6);
      const dotY = cy + Math.sin(angle) * (innerRadius + spikeLen + 6);
      ctx.fillStyle = `hsla(${hue}, 100%, 85%, 0.9)`;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Inner boundary ring with neon stroke
  ctx.strokeStyle = `hsla(190, 100%, 70%, ${0.4 + bass * 0.4})`;
  ctx.lineWidth = 2;
  ctx.shadowColor = "rgba(6, 182, 212, 0.7)";
  ctx.shadowBlur = 12 * glow;
  ctx.beginPath();
  ctx.arc(cx, cy, innerRadius - 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* 5. MINIMAL MOTION: Calming Lissajous curve with breathing ambient glow    */
/* -------------------------------------------------------------------------- */
function drawMinimalMotion(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bass: number,
  mid: number,
  glow: number,
  active: boolean,
  t: number
) {
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * (0.28 + bass * 0.05);

  ctx.save();

  // Subtle breathing background gradient halo
  const haloGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.5);
  haloGrad.addColorStop(0, `hsla(260, 80%, 60%, ${0.15 + mid * 0.15})`);
  haloGrad.addColorStop(0.7, `hsla(190, 85%, 50%, ${0.05 + bass * 0.1})`);
  haloGrad.addColorStop(1, "transparent");
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Hypnotic Lissajous harmonic curve
  const steps = 240;
  ctx.strokeStyle = "rgba(168, 85, 247, 0.75)";
  ctx.lineWidth = 2.5;

  if (glow > 0) {
    ctx.shadowColor = "rgba(6, 182, 212, 0.8)";
    ctx.shadowBlur = 18 * glow;
  }

  ctx.beginPath();
  const a = 3;
  const b = 2;
  const delta = t * 0.6;

  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const x = cx + Math.sin(a * angle + delta) * (radius * (0.9 + bass * 0.15));
    const y = cy + Math.sin(b * angle) * (radius * (0.7 + mid * 0.15));

    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  // Second delicate cyan counter-orbit
  ctx.strokeStyle = "rgba(6, 182, 212, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const x = cx + Math.cos(2 * angle - delta * 0.8) * (radius * 0.65);
    const y = cy + Math.sin(3 * angle + delta * 0.5) * (radius * 0.5);

    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* Ambient Particles Engine                                                  */
/* -------------------------------------------------------------------------- */
function drawParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  particles: Particle[],
  bass: number,
  treble: number,
  glow: number,
  dt: number
) {
  const cx = w / 2;
  const cy = h / 2;

  ctx.save();
  for (const p of particles) {
    p.angle += p.speed * dt * (1 + treble * 1.5);
    p.distance += Math.sin(p.life) * 0.3 + bass * 0.8;

    p.x = cx + Math.cos(p.angle) * p.distance;
    p.y = cy + Math.sin(p.angle) * p.distance;

    p.life += dt * 30;
    if (p.life > p.maxLife || p.distance > Math.max(w, h) * 0.6) {
      p.life = 0;
      p.distance = Math.random() * 80 + 30;
      p.angle = Math.random() * Math.PI * 2;
    }

    const currentAlpha =
      p.alpha * Math.sin((p.life / p.maxLife) * Math.PI) * (0.7 + bass * 0.5);

    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, Math.min(1, currentAlpha));

    if (glow > 0) {
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6 * glow;
    }

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1 + bass * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
