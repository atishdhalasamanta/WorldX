"use client";

import { ReactNode } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminMediaPreviewProps {
  src?: string | null;
  alt?: string;
  type?: "image" | "video" | "audio" | "cover";
  fallback?: ReactNode;
  className?: string;
  onClick?: () => void;
  showPlayButton?: boolean;
}

export function AdminMediaPreview({ src, alt = "Media preview", type = "image", fallback, className, onClick, showPlayButton }: AdminMediaPreviewProps) {
  if (!src) {
    return (
      <div className={cn("grid place-items-center bg-cyan-500/5 border border-cyan-500/15 rounded-lg overflow-hidden", className)}>
        {fallback || <span className="text-2xl text-cyan-400/40">🎵</span>}
      </div>
    );
  }

  if (type === "audio") {
    return (
      <div className={cn("relative flex items-center gap-3 p-3 rounded-xl border border-cyan-500/20 bg-cyan-500/5", className)}>
        <div className="relative size-10 rounded-lg bg-cyan-500/15 flex items-center justify-center text-cyan-300">
          <Play className="size-4" />
        </div>
        <span className="text-sm text-cyan-200 truncate">{alt}</span>
      </div>
    );
  }

  return (
    <div className={cn("relative rounded-lg overflow-hidden border border-[#263451] bg-[#111A32]", className)} onClick={onClick}>
      <SafeImage src={src} alt={alt} fill className="object-cover" sizes="80px" />
      {showPlayButton && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 hover:opacity-100 transition-opacity">
          <div className="grid size-10 place-items-center rounded-full bg-cyan-500/30 border border-cyan-400/40 backdrop-blur-sm">
            <Play className="size-5 text-cyan-200" />
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminMediaPreview;
