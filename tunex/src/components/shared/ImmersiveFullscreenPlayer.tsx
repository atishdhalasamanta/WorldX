"use client";

import { Maximize2, Sparkles, Disc3, Mic2, Video } from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface ImmersiveFullscreenPlayerProps {
  className?: string;
  variant?: "button" | "card" | "icon";
  label?: string;
}

export function ImmersiveFullscreenPlayer({
  className,
  variant = "button",
  label = "Fullscreen Canvas",
}: ImmersiveFullscreenPlayerProps) {
  const openFullScreen = usePlayerStore((s) => s.openFullScreen);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const activeFullscreenMode = usePlayerStore((s) => s.activeFullscreenMode);

  const ModeIcon = {
    audio: Disc3,
    video: Video,
    lyrics: Mic2,
    visualizer: Sparkles,
  }[activeFullscreenMode || "audio"] || Maximize2;

  if (variant === "icon") {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={openFullScreen}
            aria-label="Open Immersive Fullscreen Player"
            className={cn(
              "size-8 p-0 rounded-xl text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#111A32] transition-colors",
              className
            )}
          >
            <Maximize2 className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Open Fullscreen Canvas</TooltipContent>
      </Tooltip>
    );
  }

  if (variant === "card") {
    return (
      <div
        onClick={openFullScreen}
        className={cn(
          "group relative overflow-hidden rounded-2xl border border-[#263451] bg-[#0D1426]/90 p-4 backdrop-blur-xl shadow-xl transition-all duration-300 hover:border-[#06B6D4]/40 hover:shadow-[0_8px_30px_rgba(6,182,212,0.15)] cursor-pointer flex items-center justify-between",
          className
        )}
      >
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-gradient-to-br from-[#6366F1]/20 to-[#06B6D4]/20 border border-[#06B6D4]/30 grid place-items-center text-[#06B6D4] group-hover:scale-105 transition-transform">
            <ModeIcon className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="font-display text-xs font-bold text-[#F8FAFC]">
                {label}
              </span>
              <Badge className="bg-[#06B6D4]/15 text-[#06B6D4] border border-[#06B6D4]/30 text-[9px] px-1 py-0 h-3.5 uppercase">
                {activeFullscreenMode || "Audio"}
              </Badge>
            </div>
            <p className="text-[11px] text-[#8291AA]">
              {currentSong ? `Playing: ${currentSong.title}` : "Interactive sonic visualizer & lyrics"}
            </p>
          </div>
        </div>

        <Maximize2 className="size-4 text-[#8291AA] group-hover:text-[#06B6D4] transition-colors" />
      </div>
    );
  }

  return (
    <Button
      type="button"
      onClick={openFullScreen}
      variant="outline"
      className={cn(
        "h-9 px-3.5 gap-2 rounded-xl border-[#263451] bg-[#111A32] text-xs font-semibold text-[#F8FAFC] hover:bg-[#17213B] hover:text-[#06B6D4] hover:border-[#06B6D4]/30 transition-all",
        className
      )}
    >
      <Maximize2 className="size-3.5 text-[#06B6D4]" />
      <span>{label}</span>
    </Button>
  );
}

export default ImmersiveFullscreenPlayer;
