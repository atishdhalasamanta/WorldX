"use client";

import * as React from "react";
import { Upload, X, FileAudio, FileVideo, ImageIcon, AlertCircle } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

export interface FileUploadDropzoneProps {
  accept?: string;
  maxSizeMB?: number;
  value?: File | string | null;
  onChange: (file: File | null) => void;
  previewUrl?: string | null;
  label?: string;
  description?: string;
  fileType?: "audio" | "image" | "video" | "any";
  uploading?: boolean;
  progress?: number;
  error?: string | null;
  className?: string;
  disabled?: boolean;
}

export function FileUploadDropzone({
  accept,
  maxSizeMB = 50,
  value,
  onChange,
  previewUrl,
  label = "Upload File",
  description = "Drag and drop or click to browse",
  fileType = "any",
  uploading = false,
  progress = 0,
  error: propError,
  className,
  disabled = false,
}: FileUploadDropzoneProps) {
  const [isDragOver, setIsDragOver] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const displayError = propError || error;

  const currentPreview = React.useMemo(() => {
    if (previewUrl) return previewUrl;
    if (value instanceof File && value.type.startsWith("image/")) {
      return URL.createObjectURL(value);
    }
    if (typeof value === "string") return value;
    return null;
  }, [value, previewUrl]);

  React.useEffect(() => {
    return () => {
      if (currentPreview && currentPreview.startsWith("blob:")) {
        URL.revokeObjectURL(currentPreview);
      }
    };
  }, [currentPreview]);

  const handleFile = (file: File) => {
    setError(null);
    if (maxSizeMB && file.size > maxSizeMB * 1024 * 1024) {
      setError(`File size exceeds maximum limit of ${maxSizeMB}MB`);
      return;
    }
    onChange(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled || uploading) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
    e.target.value = "";
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setError(null);
    onChange(null);
  };

  const getFileIcon = () => {
    switch (fileType) {
      case "audio":
        return <FileAudio className="size-8 text-cyan-400" />;
      case "video":
        return <FileVideo className="size-8 text-violet-400" />;
      case "image":
        return <ImageIcon className="size-8 text-cyan-400" />;
      default:
        return <Upload className="size-8 text-cyan-400" />;
    }
  };

  const fileName = value instanceof File ? value.name : typeof value === "string" ? value.split("/").pop() : null;

  return (
    <div className={cn("w-full space-y-2 select-none", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled || uploading}
        onChange={handleChange}
        className="hidden"
      />

      <div
        onClick={() => {
          if (!disabled && !uploading) inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !uploading) setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          "group relative flex min-h-[140px] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-300 outline-none cursor-pointer",
          isDragOver
            ? "border-cyan-400 bg-cyan-500/10 shadow-[0_0_30px_rgba(6,182,212,0.25)] scale-[1.01]"
            : "border-violet-500/25 bg-[#111A32]/80 hover:border-cyan-500/50 hover:bg-[#17152e]/90 hover:shadow-[0_8px_30px_rgba(139,92,246,0.15)]",
          displayError && "border-rose-500/50 bg-rose-500/[0.04]",
          disabled && "opacity-50 cursor-not-allowed pointer-events-none"
        )}
      >
        {currentPreview && fileType === "image" ? (
          <div className="relative size-24 overflow-hidden rounded-xl border border-violet-500/30 shadow-lg group-hover:scale-105 transition-transform">
            <SafeImage
              src={currentPreview}
              alt="Uploaded file preview"
              fill
              className="object-cover"
            />
            {!uploading && (
              <button
                type="button"
                onClick={handleRemove}
                className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-black/80 text-rose-400 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                aria-label="Remove preview"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        ) : fileName ? (
          <div className="flex flex-col items-center gap-2">
            <div className="grid size-12 place-items-center rounded-xl bg-cyan-500/15 border border-cyan-500/30">
              {getFileIcon()}
            </div>
            <div className="flex items-center gap-2 max-w-xs">
              <span className="font-mono text-xs font-semibold text-[#f8fafc] truncate">
                {fileName}
              </span>
              {!uploading && (
                <button
                  type="button"
                  onClick={handleRemove}
                  className="size-5 grid place-items-center rounded-full text-slate-400 hover:text-rose-400 transition-colors"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
            {value instanceof File && (
              <span className="font-mono text-[10px] text-cyan-300/70">
                {(value.size / (1024 * 1024)).toFixed(2)} MB
              </span>
            )}
          </div>
        ) : (
          <>
            <div className="mb-3 grid size-12 place-items-center rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-violet-600/15 to-cyan-500/10 shadow-[0_0_20px_rgba(6,182,212,0.15)] group-hover:scale-110 group-hover:border-cyan-400/50 transition-all">
              {getFileIcon()}
            </div>
            <h4 className="font-display text-sm font-bold text-[#f8fafc] group-hover:text-cyan-200 transition-colors">
              {label}
            </h4>
            <p className="mt-1 text-xs text-[#c4b5fd]/80 max-w-xs leading-relaxed font-sans">
              {description}
            </p>
            <span className="mt-2 text-[10px] font-mono text-slate-500">
              Max size: {maxSizeMB}MB
            </span>
          </>
        )}

        {/* Uploading Progress Overlay */}
        {uploading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-2xl bg-[#111A32]/95 backdrop-blur-md p-6">
            <div className="w-full max-w-xs space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-cyan-300 font-semibold">Uploading...</span>
                <span className="text-violet-300">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2 bg-violet-950" />
            </div>
          </div>
        )}
      </div>

      {displayError && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-rose-400 font-sans">
          <AlertCircle className="size-3.5 shrink-0" />
          <span>{displayError}</span>
        </p>
      )}
    </div>
  );
}
