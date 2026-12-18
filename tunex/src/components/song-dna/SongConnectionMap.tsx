"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type {
  SongDnaEdge,
  SongDnaGraphData,
  SongDnaNode,
} from "@/lib/song-dna/types";
import type { Song } from "@/lib/playerStore";

interface SongConnectionMapProps {
  graphData: SongDnaGraphData;
  sourceSong?: Song;
  selectedNode: SongDnaNode | null;
  onSelectNode: (node: SongDnaNode | null) => void;
  onPivotSong: (songId: string) => void;
  className?: string;
}

// Particle pulse traveling along an edge
interface EdgePulse {
  edgeId: string;
  sourceId: string;
  targetId: string;
  progress: number; // 0 to 1
  speed: number;
  color: string;
}

export function SongConnectionMap({
  graphData,
  sourceSong: _sourceSong,
  selectedNode,
  onSelectNode,
  onPivotSong,
  className,
}: SongConnectionMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Pan & Zoom Camera state
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const cameraRef = useRef(camera);

  useEffect(() => {
    cameraRef.current = camera;
  }, [camera]);

  const [hoveredNode, setHoveredNode] = useState<SongDnaNode | null>(null);
  const [imagesLoaded, setImagesLoaded] = useState(false);

  // Image cache
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());

  // Cached node positions mutable for smooth physics / dragging
  const nodesRef = useRef<SongDnaNode[]>([]);
  const edgesRef = useRef<SongDnaEdge[]>([]);
  const pulsesRef = useRef<EdgePulse[]>([]);

  // Update nodes and edges whenever graphData changes
  useEffect(() => {
    // Clone nodes so we can simulate slight floating or drag
    nodesRef.current = graphData.nodes.map((n) => ({ ...n }));
    edgesRef.current = graphData.edges.map((e) => ({ ...e }));

    // Reset camera to center
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCamera({ x: 0, y: 0, zoom: 1 });

    // Initialize edge traveling pulses
    pulsesRef.current = graphData.edges.map((e) => ({
      edgeId: e.id,
      sourceId: e.source,
      targetId: e.target,
      progress: Math.random(),
      speed: 0.003 + Math.random() * 0.004,
      color: e.color,
    }));

    // Preload node artwork images
    let loadedCount = 0;
    const totalToLoad = graphData.nodes.filter((n) => n.imageUrl).length;
    if (totalToLoad === 0) setImagesLoaded(true);

    graphData.nodes.forEach((node) => {
      if (node.imageUrl && !imageCacheRef.current.has(node.imageUrl)) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = node.imageUrl;
        img.onload = () => {
          imageCacheRef.current.set(node.imageUrl!, img);
          loadedCount += 1;
          if (loadedCount >= totalToLoad) setImagesLoaded(true);
        };
        img.onerror = () => {
          loadedCount += 1;
          if (loadedCount >= totalToLoad) setImagesLoaded(true);
        };
      }
    });
  }, [graphData]);

  // Main interactive animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let time = 0;

    const render = () => {
      time += 0.015;
      const { width, height } = canvas;
      if (width <= 0 || height <= 0) {
        animId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.save();

      // Apply camera transformation centered in canvas
      const centerX = width / 2 + cameraRef.current.x;
      const centerY = height / 2 + cameraRef.current.y;
      ctx.translate(centerX, centerY);
      ctx.scale(cameraRef.current.zoom, cameraRef.current.zoom);

      // Render Ambient Grid & Concentric Orbital Guides
      ctx.save();
      ctx.strokeStyle = "rgba(6, 182, 212, 0.06)";
      ctx.lineWidth = 1;
      [150, 230, 310].forEach((r) => {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();

      const nodes = nodesRef.current;
      const edges = edgesRef.current;
      const nodeMap = new Map<string, SongDnaNode>(nodes.map((n) => [n.id, n]));

      // 1. Render Edges (Connecting Lines)
      edges.forEach((edge) => {
        const source = nodeMap.get(edge.source);
        const target = nodeMap.get(edge.target);
        if (!source || !target) return;

        const isHighlighted =
          (hoveredNode && (hoveredNode.id === source.id || hoveredNode.id === target.id)) ||
          (selectedNode && (selectedNode.id === source.id || selectedNode.id === target.id));

        const isDimmed = (hoveredNode || selectedNode) && !isHighlighted;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(source.x, source.y);
        ctx.lineTo(target.x, target.y);

        if (edge.dashed) {
          ctx.setLineDash([4, 6]);
        }

        if (isHighlighted) {
          ctx.strokeStyle = edge.color;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = edge.color;
          ctx.shadowBlur = 10;
        } else if (isDimmed) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
          ctx.lineWidth = 1;
        } else {
          ctx.strokeStyle = `${edge.color}44`;
          ctx.lineWidth = Math.max(1, edge.weight * 2.2);
        }

        ctx.stroke();
        ctx.restore();
      });

      // 2. Render Travelling Edge Pulses (Energy Particles)
      pulsesRef.current.forEach((pulse) => {
        const source = nodeMap.get(pulse.sourceId);
        const target = nodeMap.get(pulse.targetId);
        if (!source || !target) return;

        pulse.progress += pulse.speed;
        if (pulse.progress > 1) pulse.progress = 0;

        const px = source.x + (target.x - source.x) * pulse.progress;
        const py = source.y + (target.y - source.y) * pulse.progress;

        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = pulse.color;
        ctx.shadowColor = pulse.color;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();
      });

      // 3. Render Nodes
      nodes.forEach((node) => {
        const isCenter = node.type === "source_song";
        const isHovered = hoveredNode?.id === node.id;
        const isSelected = selectedNode?.id === node.id;
        const isConnectedToHovered =
          hoveredNode &&
          edges.some(
            (e) =>
              (e.source === hoveredNode.id && e.target === node.id) ||
              (e.target === hoveredNode.id && e.source === node.id)
          );

        const isDimmed =
          (hoveredNode || selectedNode) &&
          !isHovered &&
          !isSelected &&
          !isCenter &&
          !isConnectedToHovered;

        const effectiveRadius = isHovered || isSelected ? node.radius * 1.15 : node.radius;

        ctx.save();
        ctx.globalAlpha = isDimmed ? 0.25 : 1;

        // Outer pulsing ring for Center Node or Selected Node
        if (isCenter || isSelected || isHovered) {
          const pulseSize = effectiveRadius + 8 + Math.sin(time * 3) * 3;
          ctx.beginPath();
          ctx.arc(node.x, node.y, pulseSize, 0, Math.PI * 2);
          ctx.strokeStyle = node.color;
          ctx.lineWidth = 1.5;
          ctx.shadowColor = node.color;
          ctx.shadowBlur = 15;
          ctx.stroke();
        }

        // Circular background base
        ctx.beginPath();
        ctx.arc(node.x, node.y, effectiveRadius, 0, Math.PI * 2);
        ctx.fillStyle = "#030008";
        ctx.fill();

        // Image clipping or fallback circle
        const cachedImg = node.imageUrl ? imageCacheRef.current.get(node.imageUrl) : null;
        if (cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(node.x, node.y, effectiveRadius - 2, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(
            cachedImg,
            node.x - effectiveRadius,
            node.y - effectiveRadius,
            effectiveRadius * 2,
            effectiveRadius * 2
          );
          ctx.restore();
        } else {
          ctx.fillStyle = `${node.color}33`;
          ctx.fill();
        }

        // Colored Border Stroke
        ctx.beginPath();
        ctx.arc(node.x, node.y, effectiveRadius, 0, Math.PI * 2);
        ctx.strokeStyle = isSelected ? "#ffffff" : node.color;
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.shadowColor = node.color;
        ctx.shadowBlur = isHovered || isSelected ? 20 : 8;
        ctx.stroke();

        // Match Score Badge on related song nodes
        if (node.type === "related_song" && node.score !== undefined) {
          ctx.save();
          const badgeX = node.x + effectiveRadius * 0.7;
          const badgeY = node.y - effectiveRadius * 0.7;
          ctx.beginPath();
          ctx.arc(badgeX, badgeY, 9, 0, Math.PI * 2);
          ctx.fillStyle = "#05010d";
          ctx.fill();
          ctx.strokeStyle = node.color;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 8px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`${node.score}%`, badgeX, badgeY);
          ctx.restore();
        }

        // Node Label Underneath
        ctx.save();
        ctx.fillStyle = isSelected ? "#38bdf8" : isHovered ? "#ffffff" : "rgba(255, 255, 255, 0.85)";
        ctx.font = isCenter
          ? "bold 13px system-ui, sans-serif"
          : isHovered
          ? "bold 11px system-ui, sans-serif"
          : "10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.shadowColor = "rgba(0,0,0,0.8)";
        ctx.shadowBlur = 4;

        // Truncate label for clean rendering
        const labelText =
          node.label.length > 18 ? `${node.label.slice(0, 16)}…` : node.label;
        ctx.fillText(labelText, node.x, node.y + effectiveRadius + 6);

        // Sublabel (artist) if hovered or center
        if ((isHovered || isCenter || isSelected) && node.subLabel) {
          ctx.fillStyle = "rgba(6, 182, 212, 0.75)";
          ctx.font = "9px system-ui, sans-serif";
          const subText =
            node.subLabel.length > 20 ? `${node.subLabel.slice(0, 18)}…` : node.subLabel;
          ctx.fillText(subText, node.x, node.y + effectiveRadius + 20);
        }

        ctx.restore();
        ctx.restore();
      });

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [selectedNode, hoveredNode, imagesLoaded]);

  // Handle Canvas Resizing
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;

      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  // Coordinate Conversion Helper: Screen coords to Canvas World coords
  const screenToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const screenX = clientX - rect.left;
      const screenY = clientY - rect.top;

      const centerX = rect.width / 2 + cameraRef.current.x;
      const centerY = rect.height / 2 + cameraRef.current.y;

      const worldX = (screenX - centerX) / cameraRef.current.zoom;
      const worldY = (screenY - centerY) / cameraRef.current.zoom;

      return { x: worldX, y: worldY };
    },
    []
  );

  // Mouse & Touch Drag Interactions (Pan & Click)
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const hasMovedRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    hasMovedRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    if (Math.hypot(dx, dy) > 4) {
      hasMovedRef.current = true;
    }

    if (isDraggingRef.current) {
      setCamera((prev) => ({
        ...prev,
        x: prev.x + dx,
        y: prev.y + dy,
      }));
      dragStartRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    // Hover hit test
    const { x, y } = screenToWorld(e.clientX, e.clientY);
    let found: SongDnaNode | null = null;

    for (let i = nodesRef.current.length - 1; i >= 0; i--) {
      const node = nodesRef.current[i];
      const dist = Math.hypot(x - node.x, y - node.y);
      if (dist <= node.radius + 6) {
        found = node;
        break;
      }
    }

    setHoveredNode(found);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already lost
    }

    // If it was a clean click without significant drag
    if (!hasMovedRef.current) {
      const { x, y } = screenToWorld(e.clientX, e.clientY);
      let clickedNode: SongDnaNode | null = null;

      for (let i = nodesRef.current.length - 1; i >= 0; i--) {
        const node = nodesRef.current[i];
        const dist = Math.hypot(x - node.x, y - node.y);
        if (dist <= node.radius + 8) {
          clickedNode = node;
          break;
        }
      }

      onSelectNode(clickedNode);
    }
  };

  // Double Click: Pivot to that song's DNA
  const handleDoubleClick = (e: React.MouseEvent) => {
    const { x, y } = screenToWorld(e.clientX, e.clientY);
    for (const node of nodesRef.current) {
      const dist = Math.hypot(x - node.x, y - node.y);
      if (dist <= node.radius + 8 && node.song && node.type !== "source_song") {
        onPivotSong(String(node.song.id));
        break;
      }
    }
  };

  // Mouse Wheel Zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setCamera((prev) => ({
      ...prev,
      zoom: Math.min(2.5, Math.max(0.4, prev.zoom * zoomFactor)),
    }));
  };

  // Zoom Controls
  const handleZoomIn = () => {
    setCamera((prev) => ({ ...prev, zoom: Math.min(2.5, prev.zoom * 1.2) }));
  };

  const handleZoomOut = () => {
    setCamera((prev) => ({ ...prev, zoom: Math.max(0.4, prev.zoom * 0.8) }));
  };

  const handleResetCamera = () => {
    setCamera({ x: 0, y: 0, zoom: 1 });
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative h-[550px] w-full overflow-hidden rounded-3xl border border-cyan-500/20 bg-[#020108]/90 shadow-[0_0_50px_rgba(6,182,212,0.1)] select-none",
        className
      )}
    >
      {/* Dynamic Ambient Background Glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.12),transparent_70%)]" />

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onWheel={handleWheel}
        className={cn(
          "h-full w-full touch-none",
          hoveredNode ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"
        )}
      />

      {/* Top Left Legend / Info */}
      <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-2xl border border-cyan-500/15 bg-black/60 px-3 py-1.5 backdrop-blur-xl">
        <Sparkles className="size-3.5 text-cyan-400" />
        <span className="text-[11px] font-semibold text-cyan-200">
          Interactive Connection Map
        </span>
        <span className="hidden sm:inline text-[10px] text-cyan-300/50">
          • Drag to pan • Scroll to zoom • Double click to pivot
        </span>
      </div>

      {/* Bottom Floating Map Controls (Zoom In, Out, Reset) */}
      <div className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-2xl border border-cyan-500/20 bg-black/70 p-1.5 backdrop-blur-xl shadow-lg">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleZoomIn}
              className="grid size-8 place-items-center rounded-xl text-cyan-200 hover:bg-cyan-500/20 hover:text-tx-hover transition"
              aria-label="Zoom in"
            >
              <ZoomIn className="size-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">Zoom In</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleZoomOut}
              className="grid size-8 place-items-center rounded-xl text-cyan-200 hover:bg-cyan-500/20 hover:text-tx-hover transition"
              aria-label="Zoom out"
            >
              <ZoomOut className="size-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">Zoom Out</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleResetCamera}
              className="grid size-8 place-items-center rounded-xl text-cyan-200 hover:bg-cyan-500/20 hover:text-tx-hover transition"
              aria-label="Reset view"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">Reset View</TooltipContent>
        </Tooltip>
      </div>

      {/* Color Code Legend */}
      <div className="pointer-events-none absolute bottom-4 left-4 hidden md:flex items-center gap-3 rounded-2xl border border-cyan-500/10 bg-black/50 px-3 py-1.5 backdrop-blur-md text-[10px] text-cyan-200/70">
        <div className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-cyan-400" />
          <span>Genre</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-violet-400" />
          <span>Artist</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-fuchsia-400" />
          <span>Soundtrack</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-amber-400" />
          <span>Serendipity</span>
        </div>
      </div>
    </div>
  );
}
