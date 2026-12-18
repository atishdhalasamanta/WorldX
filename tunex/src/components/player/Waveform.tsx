"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

interface WaveformProps {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  color?: string;
  height?: number;
  barCount?: number;
}

export function Waveform({
  currentTime,
  duration,
  onSeek,
  color = "#7c3aed",
  height = 60,
  barCount = 100,
}: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [waveformData, setWaveformData] = useState<number[]>([]);
  const [, setIsDragging] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);

  // Generate synthetic waveform data (in production, you'd analyze actual audio)
  useEffect(() => {
    if (!duration) return;

    const generateWaveform = () => {
      const data: number[] = [];
      for (let i = 0; i < barCount; i++) {
        // Create a more natural-looking waveform pattern
        const baseHeight = 0.3 + Math.random()  * 0.4;
        const variance = Math.sin(i * 0.1) * 0.2;
        const height = Math.max(0.1, Math.min(1, baseHeight + variance));
        data.push(height);
      }
      setWaveformData(data);
    };

    generateWaveform();
  }, [duration, barCount]);

  const handleSeek = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!duration || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const newTime = percentage * duration;
    
    onSeek(newTime);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!duration || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const time = percentage * duration;
    
    setHoverTime(time);
  };

  const handleMouseLeave = () => {
    setHoverTime(null);
  };

  const handleMouseDown = () => {
    setIsDragging(true);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Draw waveform
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || waveformData.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const barWidth = rect.width / barCount;
    const gap = 1;
    const actualBarWidth = Math.max(1, barWidth - gap);

    const progress = duration > 0 ? currentTime / duration : 0;

    waveformData.forEach((amplitude, index) => {
      const x = index * barWidth;
      const barHeight = amplitude * height;
      const y = (rect.height - barHeight) / 2;

      // Determine if this bar is before the current progress
      const barProgress = index / barCount;
      const isPlayed = barProgress <= progress;

      ctx.fillStyle = isPlayed ? color : "rgba(255,228,230, 0.2)";
      
      // Rounded bars
      const radius = actualBarWidth / 2;
      ctx.beginPath();
      ctx.roundRect(x, y, actualBarWidth, barHeight, radius);
      ctx.fill();
    });

    // Draw progress line
    const progressX = progress * rect.width;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(progressX, 0);
    ctx.lineTo(progressX, rect.height);
    ctx.stroke();

    // Draw hover indicator
    if (hoverTime !== null) {
      const hoverProgress = hoverTime / duration;
      const hoverX = hoverProgress * rect.width;
      
      ctx.strokeStyle = "rgba(255,228,230, 0.5)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(hoverX, 0);
      ctx.lineTo(hoverX, rect.height);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [waveformData, currentTime, duration, color, height, barCount, hoverTime]);

  const formatTime = (time: number) => {
    if (!Number.isFinite(time) || time < 0) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  return (
    <div className="relative w-full">
      <canvas
        ref={canvasRef}
        height={height}
        className="w-full cursor-pointer"
        onClick={handleSeek}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
      />
      
      {/* Hover time tooltip */}
      {hoverTime !== null && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute -top-8 left-0 bg-black/80 text-tx-metadata text-xs px-2 py-1 rounded backdrop-blur-sm pointer-events-none"
          style={{
            left: `${(hoverTime / duration) * 100}%`,
            transform: "translateX(-50%)",
          }}
        >
          {formatTime(hoverTime)}
        </motion.div>
      )}
    </div>
  );
}

// Fallback simple progress bar when waveform data is unavailable
export function SimpleProgressBar({
  currentTime,
  duration,
  onSeek,
  color = "#7c3aed",
}: {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  color?: string;
}) {
  const [, setIsDragging] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const newTime = percentage * duration;
    
    onSeek(newTime);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const time = percentage * duration;
    
    setHoverTime(time);
  };

  const handleMouseLeave = () => {
    setHoverTime(null);
  };

  const progress = duration > 0 ? currentTime / duration : 0;

  const formatTime = (time: number) => {
    if (!Number.isFinite(time) || time < 0) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  return (
    <div className="relative w-full">
      <div
        ref={containerRef}
        className="h-2 bg-violet-950/30 rounded-full cursor-pointer relative overflow-hidden"
        onClick={handleSeek}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onMouseDown={() => setIsDragging(true)}
        onMouseUp={() => setIsDragging(false)}
      >
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${progress * 100}%` }}
          transition={{ duration: 0.1 }}
        />
        
        {/* Hover indicator */}
        {hoverTime !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute top-0 bottom-0 w-0.5 bg-[#0f021a]/50 pointer-events-none"
            style={{ left: `${(hoverTime / duration) * 100}%` }}
          />
        )}
      </div>
      
      {/* Hover time tooltip */}
      {hoverTime !== null && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute -top-8 left-0 bg-black/80 text-tx-metadata text-xs px-2 py-1 rounded backdrop-blur-sm pointer-events-none"
          style={{
            left: `${(hoverTime / duration) * 100}%`,
            transform: "translateX(-50%)",
          }}
        >
          {formatTime(hoverTime)}
        </motion.div>
      )}
    </div>
  );
}