"use client";

import { type ReactNode } from "react";
import { Upload } from "lucide-react";

export type VideoSource = "youtube" | "upload";

export interface VideoSourceSelectorProps {
  source: VideoSource;
  onSourceChange: (source: VideoSource) => void;
  children: ReactNode;
  required?: boolean;
  className?: string;
}

export function VideoSourceSelector({
  source,
  onSourceChange,
  children,
  required = false,
  className = "",
}: VideoSourceSelectorProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-violet-200/90">Video Source</span>
        {required && <span className="text-xs text-cyan-400">*</span>}
        <div className="ml-auto flex rounded-xl border border-violet-500/20 bg-violet-950/40 p-1">
          <button
            type="button"
            onClick={() => onSourceChange("youtube")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-all ${
              source === "youtube"
                ? "bg-gradient-to-r from-rose-600 to-rose-500 text-tx-primary shadow-sm"
                : "text-violet-300/70 hover:text-tx-hover"
            }`}
          >
            <svg className="size-4 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
            YouTube
          </button>
          <button
            type="button"
            onClick={() => onSourceChange("upload")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-all ${
              source === "upload"
                ? "bg-gradient-to-r from-cyan-500 to-violet-600 text-tx-primary shadow-sm"
                : "text-violet-300/70 hover:text-tx-hover"
            }`}
          >
            <Upload className="size-4" />
            Upload Video
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
