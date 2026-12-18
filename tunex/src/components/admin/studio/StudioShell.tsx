"use client";

import { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StudioShellProps {
  title: string;
  subtitle?: string;
  mode: "create" | "edit";
  contentType?: "song" | "movie-song";
  status?: string;
  lastSaved?: Date | null;
  isSaving?: boolean;
  hasUnsavedChanges?: boolean;
  onSaveDraft?: () => void;
  onPublish?: () => void;
  onCancel?: () => void;
  onPreview?: () => void;
  onReset?: () => void;
  children: ReactNode;
  actions?: ReactNode;
  sidebar?: ReactNode;
  className?: string;
}

export function StudioShell({
  title,
  subtitle,
  mode,
  contentType = "song",
  status,
  lastSaved,
  isSaving = false,
  hasUnsavedChanges = false,
  onSaveDraft,
  onPublish,
  onCancel,
  onPreview,
  onReset,
  children,
  actions,
  sidebar,
  className = "",
}: StudioShellProps) {
  const modeLabel = mode === "edit" ? "Edit Mode" : "Create Mode";
  const typeLabel = contentType === "movie-song" ? "Movie Song" : "Song";

  return (
    <div className={`relative min-h-screen flex flex-col overflow-hidden bg-[#050510] ${className}`}>
      {/* Ambient Background */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-40 -top-40 size-96 rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="absolute top-1/3 -right-20 size-80 rounded-full bg-cyan-500/15 blur-[100px]" />
        <div className="absolute bottom-20 left-1/3 size-64 rounded-full bg-fuchsia-500/10 blur-[90px]" />
      </div>

      {/* Header */}
      <header className="relative z-20 shrink-0 border-b border-violet-500/20 bg-[#050510]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-[1600px] px-4 py-3 sm:px-6 xl:h-16 xl:py-0">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent sm:text-2xl xl:text-xl">
                {title || `TuneX Music Studio`}
              </h1>
              {subtitle && (
                <p className="truncate text-xs text-violet-300/70">{subtitle}</p>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Status indicators */}
              <div className="hidden md:flex items-center gap-2 text-[10px] text-violet-300/70">
                <span className="rounded-full border border-violet-500/20 bg-violet-950/40 px-2 py-1">
                  {modeLabel}
                </span>
                <span className="rounded-full border border-violet-500/20 bg-violet-950/40 px-2 py-1">
                  {typeLabel}
                </span>
                {status && (
                  <span className="rounded-full border border-cyan-500/20 bg-cyan-950/20 px-2 py-1 text-cyan-300">
                    {status}
                  </span>
                )}
              </div>

              {/* Save status */}
              {lastSaved && !isSaving && (
                <span className="hidden lg:flex items-center gap-1 text-[10px] text-emerald-400/80">
                  Saved {formatLastSaved(lastSaved)}
                </span>
              )}
              {isSaving && (
                <span className="hidden lg:flex items-center gap-1 text-[10px] text-amber-400">
                  <Loader2 className="size-3 animate-spin" />
                  Saving...
                </span>
              )}
              {hasUnsavedChanges && !isSaving && (
                <span className="hidden lg:flex items-center gap-1 text-[10px] text-red-400">
                  Unsaved changes
                </span>
              )}

              {/* Actions */}
              <div className="flex items-center gap-2">
                {onPreview && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onPreview}
                    className="hidden sm:flex h-8 gap-1.5 border border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30"
                  >
                    Preview
                  </Button>
                )}
                {onSaveDraft && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onSaveDraft}
                    disabled={isSaving}
                    className="hidden sm:flex h-8 gap-1.5 border border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30"
                  >
                    {isSaving ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      "Save Draft"
                    )}
                  </Button>
                )}
                {onReset && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onReset}
                    disabled={isSaving}
                    className="hidden sm:flex h-8 gap-1.5 border border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30"
                  >
                    Reset
                  </Button>
                )}
                {onPublish && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={onPublish}
                    disabled={isSaving}
                    className="h-8 bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700 text-tx-primary shadow-lg shadow-cyan-500/20"
                  >
                    {isSaving ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : mode === "edit" ? (
                      "Update"
                    ) : (
                      "Publish"
                    )}
                  </Button>
                )}
                {onCancel && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onCancel}
                    className="h-8 border border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
                  >
                    Cancel
                  </Button>
                )}
                {actions}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto flex-1 w-full max-w-[1600px] px-4 py-4 sm:px-6 xl:h-[calc(100vh-4rem)]">
        <div className="grid gap-4 grid-cols-1 xl:grid-cols-[400px_1fr] xl:grid-rows-[minmax(0,1fr)_auto] xl:h-full">
          {sidebar && (
            <div className="min-h-0 h-full xl:overflow-y-auto no-scrollbar">{sidebar}</div>
          )}
          <div className="min-h-0 h-full space-y-4 xl:overflow-y-auto no-scrollbar">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

function formatLastSaved(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds} seconds ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}
