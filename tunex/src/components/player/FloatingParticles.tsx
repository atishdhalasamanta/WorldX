"use client";

import { useEffect, useRef, memo } from "react";

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingParticlesProps {
  count?: number;
  colors?: string[];
  speed?: number;
  sizeRange?: [number, number];
  opacityRange?: [number, number];
  className?: string;
}

const PARTICLE_COLORS = [
  "rgba(124, 56, 237, 0.7)",
  "rgba(14, 165, 233, 0.6)",
  "rgba(251, 113, 133, 0.6)",
  "rgba(251, 191, 36, 0.5)",
  "rgba(168, 85, 247, 0.6)",
  "rgba(139, 92, 246, 0.5)",
  "rgba(244, 114, 182, 0.5)",
  "rgba(251, 146, 60, 0.5)",
  "rgba(52, 211, 153, 0.4)",
  "rgba(96, 165, 250, 0.4)",
];

function createParticle(
  id: number,
  width: number,
  height: number,
  colors: string[],
  sizeRange: [number, number],
  opacityRange: [number, number],
  speed: number
): Particle {
  const size =
    sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]);
  return {
    id,
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * speed * 0.6,
    vy: (Math.random() - 0.5) * speed * 0.4 - speed * 0.15,
    size,
    opacity: opacityRange[0] + Math.random() * (opacityRange[1] - opacityRange[0]),
    color: colors[Math.floor(Math.random() * colors.length)],
    life: Math.random() * 200,
    maxLife: 250 + Math.random() * 500,
  };
}

export const FloatingParticles = memo(function FloatingParticles({
  count = 35,
  colors = PARTICLE_COLORS,
  speed = 1,
  sizeRange = [1, 3],
  opacityRange = [0.2, 0.6],
  className = "",
}: FloatingParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Check prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = (canvas.width = canvas.parentElement?.clientWidth || 800);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 600);

    // Initialize particles in ref
    particlesRef.current = [];
    for (let i = 0; i < count; i++) {
      particlesRef.current.push(
        createParticle(i, width, height, colors, sizeRange, opacityRange, speed)
      );
    }

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const particles = particlesRef.current;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          p.life += 1;

          if (p.life > p.maxLife) {
            p.life = 0;
            p.x = Math.random() * width;
            p.y = height + 10;
          }

          const fadeIn = Math.min(p.life / 40, 1);
          const fadeOut = Math.max(1 - p.life / p.maxLife, 0);
          p.opacity = (opacityRange[0] + Math.sin(p.life * 0.02) * 0.2) * fadeIn * fadeOut;

          // Wrap edges
          if (p.x < 0) p.x = width;
          else if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          else if (p.y > height) p.y = 0;
        }

        if (p.opacity <= 0) continue;

        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, p.size), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, p.size * 2.5), 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(
          p.x,
          p.y,
          0,
          p.x,
          p.y,
          Math.max(1, p.size * 2.5)
        );
        grad.addColorStop(0, p.color);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.globalAlpha = p.opacity * 0.35;
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      if (!prefersReducedMotion) {
        animRef.current = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    // Resize handler
    const handleResize = () => {
      if (!canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
      if (prefersReducedMotion) {
        renderFrame();
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    return () => {
      resizeObserver.disconnect();
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [count, colors, speed, sizeRange, opacityRange]);

  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 size-full pointer-events-none" />
    </div>
  );
});

export default FloatingParticles;
