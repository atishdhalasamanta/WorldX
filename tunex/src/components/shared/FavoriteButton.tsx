"use client";

import { Heart } from "lucide-react";
import { motion } from "framer-motion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface FavoriteButtonProps {
  isFavorited: boolean;
  onToggle: (e?: React.MouseEvent) => void;
  size?: number;
  className?: string;
  isLoading?: boolean;
}

export function FavoriteButton({
  isFavorited,
  onToggle,
  size = 16,
  className = "",
  isLoading = false,
}: FavoriteButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(e);
          }}
          disabled={isLoading}
          className={`
            grid place-items-center rounded-full backdrop-blur-xl transition-all
            ${isFavorited ? "bg-primary/90 text-primary-text shadow-lg shadow-primary/30" : "bg-black/40 text-primary-text hover:bg-black/60"}
            ${className}
          `}
          aria-label={isFavorited ? "Unlike" : "Like"}
        >
          <motion.div
            animate={isFavorited ? { scale: [1, 1.3, 1] } : { scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            {isLoading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                className="size-4 border-2 border-current border-t-transparent rounded-full"
              />
            ) : (
              <Heart
                className={isFavorited ? "fill-current text-primary" : "text-primary-foreground"}
                size={size}
              />
            )}
          </motion.div>
        </motion.button>
      </TooltipTrigger>
      <TooltipContent side="top">
        <p>{isFavorited ? "Unlike" : "Like"}</p>
      </TooltipContent>
    </Tooltip>
  );
}
