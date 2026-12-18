"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import SafeImage from "@/components/ui/SafeImage";
import type { Song } from "@/lib/playerStore";
import { resolveTuneXTheme } from "@/lib/theme/resolver";
import { usePlayerStore } from "@/lib/playerStore";
import { useReducedMotion } from "framer-motion";
import {
  useFullscreenPreferences,
  type ListeningScene,
  type AmbientGlowIntensity,
} from "@/lib/player/fullscreenPreferences";

type Rgb = { r: number; g: number; b: number };

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
  };
}

function rgbToCss({ r, g, b }: Rgb, alpha = 1) {
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function darken({ r, g, b }: Rgb, amount: number): Rgb {
  const f = 1 - Math.min(1, Math.max(0, amount));
  return { r: Math.round(r * f), g: Math.round(g * f), b: Math.round(b * f) };
}

function approximateColorFromImage(url: string): Promise<Rgb | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(null);
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.src = url;
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const size = 24;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 80) continue;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count += 1;
        }
        if (count === 0) return resolve(null);
        resolve({ r: Math.round(r / count), g: Math.round(g / count), b: Math.round(b / count) });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
  });
}

const FALLBACK_VIOLET = { r: 139, g: 92, b: 246 };
const FALLBACK_CYAN = { r: 6, g: 182, b: 212 };
const FALLBACK_MAGENTA = { r: 236, g: 72, b: 153 };

type PlayerBackdropProps = {
  song: Song | null;
  analyser?: RefObject<AnalyserNode | null>;
  sceneOverride?: ListeningScene;
  glowOverride?: AmbientGlowIntensity;
};

export function PlayerBackdrop({
  song,
  analyser,
  sceneOverride,
  glowOverride,
}: PlayerBackdropProps) {
  const reduceMotion = useReducedMotion();
  const { scene: storeScene, glowIntensity: storeGlow } = useFullscreenPreferences();
  const activeScene = sceneOverride || storeScene;
  const activeGlow = glowOverride || storeGlow;

  const [accent, setAccent] = useState<Rgb | null>(null);
  const theme = useMemo(
    () => resolveTuneXTheme(song?.custom_theme ?? song?.themeColor ?? null),
    [song?.custom_theme, song?.themeColor]
  );
  const useColorConfig = !!(theme && theme.primary);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioEnergyRef = useRef(0);

  // Extract song cover palette
  useEffect(() => {
    if (useColorConfig || !song?.image) return;

    let cancelled = false;
    approximateColorFromImage(song.image).then((c) => {
      if (cancelled) return;
      setAccent(c);
    });

    return () => {
      cancelled = true;
      setAccent(null);
    };
  }, [useColorConfig, song?.image]);

  const effectiveAccent = useColorConfig
    ? (() => {
        const hex = theme.primary || "#6366f1";
        return {
          r: parseInt(hex.slice(1, 3), 16) || 0,
          g: parseInt(hex.slice(3, 5), 16) || 0,
          b: parseInt(hex.slice(5, 7), 16) || 0,
        };
      })()
    : accent;

  const safeAccent =
    effectiveAccent && effectiveAccent.r + effectiveAccent.g + effectiveAccent.b > 60
      ? effectiveAccent
      : FALLBACK_VIOLET;

  const accentA = darken(safeAccent, 0.75);
  const accentB = darken(mixRgb(safeAccent, FALLBACK_CYAN, 0.4), 0.78);
  const accentC = darken(mixRgb(safeAccent, FALLBACK_MAGENTA, 0.35), 0.82);

  // Glow multiplier based on user preference
  const glowMultiplier =
    activeGlow === "off"
      ? 0
      : activeGlow === "subtle"
        ? 0.35
        : activeGlow === "vibrant"
          ? 1.3
          : 0.75;

  // Real Web Audio API pulse analyzer loop
  useEffect(() => {
    if (activeScene !== "pulse" || !isPlaying || reduceMotion) return;

    let animId: number;
    const node = analyser?.current;
    const dataArray = node ? new Uint8Array(node.frequencyBinCount) : null;

    const measureAudio = () => {
      if (node && dataArray) {
        node.getByteFrequencyData(dataArray);
        // Low frequency bass energy (bins 1-8)
        let sum = 0;
        const count = Math.min(10, dataArray.length);
        for (let i = 1; i < count; i++) {
          sum += dataArray[i];
        }
        const avg = sum / (count - 1);
        audioEnergyRef.current = Math.min(1, avg / 255);
      } else {
        // Smooth synthesized pulse fallback when Web Audio node is not connected
        audioEnergyRef.current = 0.35 + Math.sin(Date.now() / 400) * 0.2;
      }
      animId = requestAnimationFrame(measureAudio);
    };

    measureAudio();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [activeScene, isPlaying, analyser, reduceMotion]);

  // Canvas visual effects based on active scene
  useEffect(() => {
    if (reduceMotion || activeScene === "midnight") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    // Deep Space Scene: stars + twinkle
    const stars: Array<{
      x: number;
      y: number;
      radius: number;
      alpha: number;
      speed: number;
      twinkle: number;
    }> = [];

    // Aurora / Particles Scene
    const particles: Array<{
      x: number;
      y: number;
      radius: number;
      color: string;
      speedY: number;
      alpha: number;
      pulse: number;
    }> = [];

    const colors = ["rgba(6, 182, 212, ", "rgba(139, 92, 246, ", "rgba(236, 72, 153, "];

    if (activeScene === "deep_space") {
      const starCount = 85;
      for (let i = 0; i < starCount; i++) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 1.6 + 0.4,
          alpha: Math.random() * 0.8 + 0.2,
          speed: Math.random() * 0.2 + 0.05,
          twinkle: Math.random() * Math.PI * 2,
        });
      }
    } else {
      const pCount = activeScene === "pulse" ? 40 : 28;
      for (let i = 0; i < pCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 2 + 0.8,
          color: colors[Math.floor(Math.random() * colors.length)],
          speedY: (Math.random() * 0.4 + 0.15) * (isPlaying ? 1.2 : 0.6),
          alpha: Math.random() * 0.35 + 0.1,
          pulse: Math.random() * Math.PI * 2,
        });
      }
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (activeScene === "deep_space") {
        // Render starry sky
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          s.twinkle += s.speed * 0.1;
          const currentAlpha = Math.max(0.1, Math.min(1, s.alpha + Math.sin(s.twinkle) * 0.35));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(224, 242, 254, ${currentAlpha})`;
          ctx.fill();
        }
      } else if (activeScene === "pulse") {
        // Audio reactive pulsing ambient rings
        const energy = audioEnergyRef.current;
        const centerX = width / 2;
        const centerY = height / 2;
        const maxRadius = Math.min(width, height) * 0.45;

        // Bass expansion wave
        ctx.beginPath();
        ctx.arc(centerX, centerY, maxRadius * (0.8 + energy * 0.35), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(6, 182, 212, ${0.12 + energy * 0.25})`;
        ctx.lineWidth = 2 + energy * 4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(centerX, centerY, maxRadius * (0.6 + energy * 0.25), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(217, 70, 239, ${0.1 + energy * 0.2})`;
        ctx.lineWidth = 1.5 + energy * 3;
        ctx.stroke();

        // Particles with audio reactivity
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.y -= p.speedY * (1 + energy * 1.5);
          p.pulse += 0.03;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          const currentAlpha = Math.min(1, (p.alpha + Math.sin(p.pulse) * 0.1) * (1 + energy));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * (1 + energy * 0.5), 0, Math.PI * 2);
          ctx.fillStyle = `${p.color}${Math.max(0.05, currentAlpha)})`;
          ctx.fill();
        }
      } else {
        // Aurora / Classic floating cyber particles
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.y -= p.speedY;
          p.pulse += 0.02;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          const currentAlpha = p.alpha + Math.sin(p.pulse) * 0.1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = `${p.color}${Math.max(0.05, currentAlpha)})`;
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animId);
    };
  }, [reduceMotion, isPlaying, activeScene]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* 1. Base Radial Dark Gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            activeScene === "midnight"
              ? "#010003"
              : activeScene === "deep_space"
                ? "radial-gradient(130% 90% at 50% 10%, #08031a 0%, #03010b 50%, #000000 100%)"
                : "radial-gradient(130% 90% at 50% 0%, #0d0221 0%, #060112 50%, #020005 100%)",
        }}
      />

      {/* 2. Cover Art Ambient Blur (Adjusted per scene & glow intensity) */}
      {song?.image && activeGlow !== "off" ? (
        <SafeImage
          src={song.image}
          alt=""
          fill
          sizes="100vw"
          quality={50}
          className={`scale-135 object-cover blur-[120px] transition-all duration-700 ${
            activeScene === "midnight"
              ? "opacity-10"
              : activeScene === "cinema"
                ? "opacity-35"
                : "opacity-25"
          }`}
          style={{ opacity: `${0.25 * glowMultiplier}` }}
          priority={false}
        />
      ) : null}

      {/* 3. Dynamic Scene Specific Lighting */}
      {activeGlow !== "off" && activeScene !== "midnight" && (
        <>
          {activeScene === "aurora" && (
            <>
              <div
                className="absolute inset-0 transition-opacity duration-1000"
                style={{
                  background: `radial-gradient(65% 55% at 20% 20%, ${rgbToCss(accentB, 0.42 * glowMultiplier)} 0%, transparent 70%)`,
                }}
              />
              <div
                className="absolute inset-0 transition-opacity duration-1000"
                style={{
                  background: `radial-gradient(60% 50% at 80% 80%, ${rgbToCss(accentA, 0.38 * glowMultiplier)} 0%, transparent 70%)`,
                }}
              />
              <div
                className="absolute inset-0 transition-opacity duration-1000"
                style={{
                  background: `radial-gradient(50% 45% at 50% 90%, ${rgbToCss(accentC, 0.28 * glowMultiplier)} 0%, transparent 70%)`,
                }}
              />
            </>
          )}

          {activeScene === "deep_space" && (
            <>
              {/* Deep Space Cosmic Nebula glow */}
              <div
                className="absolute inset-0 transition-opacity duration-1000"
                style={{
                  background: `radial-gradient(70% 60% at 30% 30%, rgba(99, 102, 241, ${0.25 * glowMultiplier}) 0%, transparent 70%)`,
                }}
              />
              <div
                className="absolute inset-0 transition-opacity duration-1000"
                style={{
                  background: `radial-gradient(55% 50% at 75% 65%, rgba(168, 85, 247, ${0.22 * glowMultiplier}) 0%, transparent 70%)`,
                }}
              />
            </>
          )}

          {activeScene === "pulse" && (
            <div
              className="absolute inset-0 transition-opacity duration-500"
              style={{
                background: `radial-gradient(65% 60% at 50% 50%, ${rgbToCss(accentB, 0.35 * glowMultiplier)} 0%, transparent 75%)`,
              }}
            />
          )}

          {activeScene === "cinema" && (
            <div
              className="absolute inset-0 transition-opacity duration-1000"
              style={{
                background: `radial-gradient(80% 70% at 50% 40%, ${rgbToCss(accentA, 0.22 * glowMultiplier)} 0%, transparent 80%)`,
              }}
            />
          )}
        </>
      )}

      {/* 4. Soft Vignette Framing */}
      <div
        className="absolute inset-0"
        style={{
          background:
            activeScene === "midnight"
              ? "radial-gradient(110% 90% at 50% 50%, transparent 40%, rgba(0, 0, 0, 0.95) 100%)"
              : "radial-gradient(120% 95% at 50% 50%, transparent 35%, rgba(1, 0, 4, 0.85) 100%)",
        }}
      />

      {/* 5. Scene Canvas */}
      {!reduceMotion && activeScene !== "midnight" && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 pointer-events-none opacity-65"
        />
      )}

      {/* 6. Subtle Cyber Grid for futuristic vibe (Aurora and Pulse scenes) */}
      {(activeScene === "aurora" || activeScene === "pulse") && (
        <div
          className="absolute inset-0 opacity-[0.03] mix-blend-screen"
          style={{
            backgroundImage:
              "linear-gradient(rgba(0, 245, 255, 0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(139, 92, 246, 0.4) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      )}
    </div>
  );
}

export default PlayerBackdrop;
