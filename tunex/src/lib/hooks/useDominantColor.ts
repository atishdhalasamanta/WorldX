"use client";

import { useEffect, useState, useCallback, useRef } from "react";

type ColorStop = { r: number; g: number; b: number; a: number };

export function useDominantColor(
  imageUrl: string | undefined,
  fallback: string = "rgba(124, 56, 237, 0.35)"
) {
  const [dominantColor, setDominantColor] = useState<ColorStop | null>(null);
  const [gradientColors, setGradientColors] = useState<string[]>([]);
  const [cssGradient, setCssGradient] = useState(fallback);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const extractColors = useCallback(
    (img: HTMLImageElement) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const size = 64;
      canvas.width = size;
      canvas.height = size;

      ctx.drawImage(img, 0, 0, size, size);

      const imageData = ctx.getImageData(0, 0, size, size);
      const data = imageData.data;

      const colorMap = new Map<string, { r: number; g: number; b: number; count: number }>();

      for (let i = 0; i < data.length; i += 16) {
        const r = Math.round(data[i] / 32) * 32;
        const g = Math.round(data[i + 1] / 32) * 32;
        const b = Math.round(data[i + 2] / 32) * 32;
        const a = data[i + 3];

        if (a < 128) continue;

        const key = `${r},${g},${b}`;
        const existing = colorMap.get(key);
        if (existing) {
          existing.count++;
        } else {
          colorMap.set(key, { r, g, b, count: 1 });
        }
      }

      const sorted = Array.from(colorMap.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      if (sorted.length === 0) {
        setDominantColor(null);
        setGradientColors([]);
        setCssGradient(fallback);
        return;
      }

      const dominant = sorted[0];
      setDominantColor({
        r: dominant.r,
        g: dominant.g,
        b: dominant.b,
        a: 0.35,
      });

      const colors = sorted.map((c) => {
        const alpha = 0.15 + (c.count / sorted[0].count) * 0.25;
        return `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})`;
      });
      setGradientColors(colors);

      const top3 = colors.slice(0, 3);
      setCssGradient(
        `radial-gradient(ellipse at 30% 20%, ${top3[0]}, transparent 50%), radial-gradient(ellipse at 70% 80%, ${top3[1]}, transparent 50%), linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.95))`
      );
    },
    [fallback]
  );

  useEffect(() => {
    if (!imageUrl) return;

    const img = imageRef.current || new Image();
    imageRef.current = img;
    img.crossOrigin = "anonymous";

    const cleanup = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    img.onload = () => {
      rafRef.current = requestAnimationFrame(() => {
        extractColors(img);
      });
    };

    img.onerror = () => {
      setDominantColor(null);
      setGradientColors([]);
      setCssGradient(fallback);
    };

    img.src = imageUrl;

    return cleanup;
  }, [imageUrl, extractColors, fallback]);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return { dominantColor, gradientColors, cssGradient };
}

export function colorToCss(color: ColorStop | null): string {
  if (!color) return "transparent";
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`;
}
