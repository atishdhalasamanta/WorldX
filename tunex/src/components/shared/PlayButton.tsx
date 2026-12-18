"use client";

import { Play, Pause, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface PlayButtonProps {
  isPlaying: boolean;
  onClick: () => void;
  size?: number;
  className?: string;
  showEqualizer?: boolean;
  isLoading?: boolean;
}

export function PlayButton({
  isPlaying,
  onClick,
  size = 48,
  className = "",
  showEqualizer = false,
  isLoading = false,
}: PlayButtonProps) {
  const iconSize = size * 0.4;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
          disabled={isLoading}
          className={`
            grid place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all
            disabled:opacity-70
            ${className}
          `}
          aria-label={isPlaying ? "Pause" : "Play"}
          style={{ width: size, height: size }}
        >
          {isLoading ? (
            <Loader2 className="size-6 animate-spin" />
          ) : showEqualizer && isPlaying ? (
            <div className="flex items-center gap-0.5">
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  className="w-1 bg-primary-foreground rounded-full"
                  animate={{ height: [6, 14, 6] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </div>
          ) : showEqualizer && !isPlaying ? (
            <div className="flex items-center gap-0.5">
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  className="w-1 bg-primary-foreground/70 rounded-full"
                  animate={{ height: [4, 10, 4] }}
                  transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </div>
          ) : isPlaying ? (
            <Pause className="fill-current" size={iconSize} />
          ) : (
            <Play className="fill-current ml-0.5" size={iconSize} />
          )}
        </motion.button>
      </TooltipTrigger>
      <TooltipContent side="top">
        <p>{isPlaying ? "Pause" : "Play"}</p>
      </TooltipContent>
    </Tooltip>
  );
}
