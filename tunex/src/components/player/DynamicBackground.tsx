"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useDominantColor } from "@/lib/hooks/useDominantColor";
import type { Song } from "@/lib/playerStore";
import SafeImage from "@/components/ui/SafeImage";

interface DynamicBackgroundProps {
  song: Song;
  children: React.ReactNode;
  className?: string;
}

const PALETTE = [
  { r: 0, g: 0, b: 0 },
  { r: 244, g: 63, b: 94 },
  { r: 239, g: 68, b: 68 },
  { r: 245, g: 158, b: 11 },
  { r: 127, g: 29, b: 29 },
  { r: 136, g: 19, b: 55 },
];

function findNearestPaletteColor(r: number, g: number, b: number) {
  let minDist = Infinity;
  let nearest = PALETTE[0];
  for (const color of PALETTE) {
    const dr = r - color.r;
    const dg = g - color.g;
    const db = b - color.b;
    const dist = dr * dr + dg * dg + db * db;
    if (dist < minDist) {
      minDist = dist;
      nearest = color;
    }
  }
  return nearest;
}

export function DynamicBackground({ song, children, className = "" }: DynamicBackgroundProps) {
  const imageUrl = song?.image || "";
  const { cssGradient, dominantColor } = useDominantColor(imageUrl);

  const nearestColor = dominantColor
    ? findNearestPaletteColor(dominantColor.r, dominantColor.g, dominantColor.b)
     : PALETTE[1];

  const softGlow = `rgba(${nearestColor.r}, ${nearestColor.g}, ${nearestColor.b}, 0.15)`;

  return (
    <div
      className={`absolute inset-0 overflow-hidden ${className}`}
      style={{ 
        willChange: "transform",
        contain: "layout style paint",
      }}
    >
      <AnimatePresence mode="wait">
        {imageUrl ? (
          <motion.div
            key={imageUrl}
            initial={{ scale: 1.15, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.05, opacity: 0 }}
            transition={{ duration: 1.2, ease: [0.25, 0.1, 0.25, 1] }}
            className="absolute inset-0"
          >
            <SafeImage
              fill
              src={imageUrl}
              alt=""
              className="h-full w-full object-cover"
              style={{
                filter: "blur(100px) saturate(1.8) brightness(0.35)",
                transform: "scale(1.3)",
              }}
              draggable={false}
              loading="eager"
              priority
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.div
        key={cssGradient}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.8, delay: 0.1 }}
        className="absolute inset-0"
        style={{
          background: cssGradient,
        }}
      />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.2 }}
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 50% 50%, ${softGlow}, transparent 75%)`,
        }}
      />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to bottom, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.5) 40%, rgba(0,0,0,0.92) 100%)`,
        }}
      />

      {children}
    </div>
  );
}
